import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Linking
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Location from "expo-location";
import HazardMap from "../components/HazardMap";
import {
  BLUE,
  categories,
  categoryColors,
  INITIAL_REGION,
  getTheme
} from "../constants/hazards";
import { busRoutes } from "../constants/busRoutes";
import {
  fetchRoutesFromOSRM,
  findHazardsNearRoute,
  findBestBusTrip,
  fetchBusRoadRoute
} from "../utils/routing";
import { getCurrentLocationOrDefault, searchPlaces, reverseGeocode } from "../utils/location";
import { showAlert } from "../utils/alert";

export default function ExploreScreen({
  allReports,
  visibleReports,
  filter,
  setFilter,
  searchQuery,
  setSearchQuery,
  onSelectReport,
  onOpenReport,
  theme = getTheme(false)
}) {
  const [travelMode, setTravelMode] = useState("drive");
  const [startText, setStartText] = useState("");
  const [customStart, setCustomStart] = useState(null);
  const [startSuggestions, setStartSuggestions] = useState([]);
  const skipStartSearch = useRef(false);

  const [destinationText, setDestinationText] = useState("");
  const [destination, setDestination] = useState(null);
  const [destSuggestions, setDestSuggestions] = useState([]);
  const skipNextSearch = useRef(false);

  const [mapRegion, setMapRegion] = useState(INITIAL_REGION);
  const [userLocation, setUserLocation] = useState(null);
  const [routes, setRoutes] = useState([]);
  const [selectedRouteIndex, setSelectedRouteIndex] = useState(0);
  const [busTrip, setBusTrip] = useState(null);
  const [loadingRoute, setLoadingRoute] = useState(false);
  const [tripActive, setTripActive] = useState(false);
  const [showSteps, setShowSteps] = useState(false);

  // Autocomplete for Start location
  useEffect(() => {
    if (skipStartSearch.current) {
      skipStartSearch.current = false;
      return;
    }

    const query = startText.trim();
    if (query.length < 2) {
      setStartSuggestions([]);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        const data = await searchPlaces(query, 4);
        setStartSuggestions(Array.isArray(data) ? data : []);
      } catch (error) {
        setStartSuggestions([]);
      }
    }, 450);

    return () => clearTimeout(timer);
  }, [startText]);

  // Autocomplete for Destination
  useEffect(() => {
    if (skipNextSearch.current) {
      skipNextSearch.current = false;
      return;
    }

    const query = destinationText.trim();
    if (query.length < 2) {
      setDestSuggestions([]);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        const data = await searchPlaces(query, 5);
        setDestSuggestions(Array.isArray(data) ? data : []);
      } catch (error) {
        setDestSuggestions([]);
      }
    }, 450);

    return () => clearTimeout(timer);
  }, [destinationText]);

  // Watch live GPS movement while an active trip is running
  useEffect(() => {
    if (!tripActive) {
      return;
    }

    let subscription = null;
    let cancelled = false;

    async function startWatching() {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== "granted" || cancelled) {
          return;
        }

        subscription = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.Balanced,
            timeInterval: 3000,
            distanceInterval: 5
          },
          pos => {
            setUserLocation({
              latitude: pos.coords.latitude,
              longitude: pos.coords.longitude
            });
          }
        );
      } catch (error) {
        // Ignore watch errors on unsupported environments
      }
    }

    startWatching();

    return () => {
      cancelled = true;
      if (subscription) {
        subscription.remove();
      }
    };
  }, [tripActive]);

  async function centerOnMe() {
    const result = await getCurrentLocationOrDefault(INITIAL_REGION);
    setUserLocation(result.coords);
    setMapRegion({
      latitude: result.coords.latitude,
      longitude: result.coords.longitude,
      latitudeDelta: 0.02,
      longitudeDelta: 0.02
    });
    if (!result.granted) {
      showAlert(
        "Location fallback",
        "GPS permission was not granted; centered on Phnom Penh."
      );
    }
  }

  async function useMyStartLocation() {
    const result = await getCurrentLocationOrDefault(INITIAL_REGION);
    setUserLocation(result.coords);
    setCustomStart(result.coords);
    skipStartSearch.current = true;
    const placeName = await reverseGeocode(
      result.coords.latitude,
      result.coords.longitude
    );
    setStartText(placeName);
    setStartSuggestions([]);
    if (!result.granted) {
      showAlert(
        "GPS Permission",
        "Location permission was not granted; using Phnom Penh center."
      );
    }
  }

  async function resolveStartPoint() {
    if (customStart) {
      return customStart;
    }
    if (startText.trim()) {
      const geoData = await searchPlaces(startText.trim(), 1);
      if (geoData && geoData.length > 0) {
        const found = {
          latitude: parseFloat(geoData[0].lat),
          longitude: parseFloat(geoData[0].lon)
        };
        setCustomStart(found);
        return found;
      }
    }
    const gpsResult = await getCurrentLocationOrDefault(INITIAL_REGION);
    if (gpsResult.granted) {
      setUserLocation(gpsResult.coords);
    }
    return gpsResult.coords;
  }

  async function calculateRouteTo(dest, mode) {
    setLoadingRoute(true);
    setTripActive(false);
    setShowSteps(false);
    try {
      const start = await resolveStartPoint();
      setDestination(dest);

      if (mode === "bus") {
        const matchedBus = findBestBusTrip(start, dest, busRoutes, allReports);
        if (matchedBus) {
          const roadBus = await fetchBusRoadRoute(matchedBus);
          setBusTrip(roadBus);
          setRoutes([roadBus]);
          setSelectedRouteIndex(0);
        } else {
          setBusTrip(null);
          const walkRoutes = await fetchRoutesFromOSRM(start, dest, "walk");
          const walkWithHazards = walkRoutes.map(r => ({
            ...r,
            hazards: findHazardsNearRoute(r.coordinates, allReports, 150)
          }));
          setRoutes(walkWithHazards);
          setSelectedRouteIndex(0);
          showAlert(
            "No nearby bus stop",
            "No direct bus stop was found near both points. Showing walking route instead."
          );
        }
        return;
      }

      setBusTrip(null);
      const rawRoutes = await fetchRoutesFromOSRM(start, dest, mode);
      if (rawRoutes.length === 0) {
        showAlert("No route found", "Could not calculate a route.");
        return;
      }

      const routesWithHazards = rawRoutes.map(route => ({
        ...route,
        hazards: findHazardsNearRoute(route.coordinates, allReports, 150)
      }));

      setRoutes(routesWithHazards);
      setSelectedRouteIndex(0);
    } catch (error) {
      showAlert("Routing error", "Please check your internet connection.");
    } finally {
      setLoadingRoute(false);
    }
  }

  async function planRoute(requestedMode) {
    const mode = requestedMode || travelMode;
    const query = destinationText.trim();
    if (!query) {
      showAlert("Enter destination", "Type a place or street to route to.");
      return;
    }

    setDestSuggestions([]);
    setStartSuggestions([]);
    setLoadingRoute(true);
    try {
      const geoData = await searchPlaces(query, 1);
      if (!geoData || geoData.length === 0) {
        showAlert(
          "Destination not found",
          "Try another landmark or street name in Cambodia."
        );
        setLoadingRoute(false);
        return;
      }

      const dest = {
        latitude: parseFloat(geoData[0].lat),
        longitude: parseFloat(geoData[0].lon),
        name: geoData[0].display_name.split(",")[0]
      };
      await calculateRouteTo(dest, mode);
    } catch (error) {
      showAlert("Routing error", "Please check your internet connection.");
      setLoadingRoute(false);
    }
  }

  function selectStartPlace(place) {
    skipStartSearch.current = true;
    const shortName = place.display_name.split(",").slice(0, 2).join(", ");
    setStartText(shortName);
    setCustomStart({
      latitude: parseFloat(place.lat),
      longitude: parseFloat(place.lon)
    });
    setStartSuggestions([]);
  }

  function selectDestination(place) {
    skipNextSearch.current = true;
    const shortName = place.display_name.split(",").slice(0, 2).join(", ");
    setDestinationText(shortName);
    setDestSuggestions([]);
    calculateRouteTo(
      {
        latitude: parseFloat(place.lat),
        longitude: parseFloat(place.lon),
        name: shortName
      },
      travelMode
    );
  }

  function handleModeChange(nextMode) {
    setTravelMode(nextMode);
    if (destinationText.trim() && destination) {
      calculateRouteTo(destination, nextMode);
    }
  }

  function clearRoute() {
    setStartText("");
    setCustomStart(null);
    setStartSuggestions([]);
    setDestinationText("");
    setDestination(null);
    setDestSuggestions([]);
    setRoutes([]);
    setBusTrip(null);
    setTripActive(false);
    setShowSteps(false);
    setSelectedRouteIndex(0);
  }

  function openInGoogleMaps() {
    if (!destination) {
      return;
    }
    const modeParam =
      travelMode === "walk"
        ? "walking"
        : travelMode === "bus"
        ? "transit"
        : "driving";
    const url =
      "https://www.google.com/maps/dir/?api=1&destination=" +
      destination.latitude +
      "," +
      destination.longitude +
      "&travelmode=" +
      modeParam;
    Linking.openURL(url);
  }

  function formatHazardList(hazards) {
    return hazards
      .slice(0, 2)
      .map(h => h.category + " (" + h.location + ")")
      .join(", ");
  }

  const showAllBusLines = travelMode === "bus" && routes.length === 0;

  return (
    <View style={[styles.exploreContainer, { backgroundColor: theme.bg }]}>
      <View style={[styles.exploreTop, { backgroundColor: theme.bg }]}>
        <View style={styles.modeRow}>
          {[
            { key: "drive", label: "Drive", icon: "car-outline" },
            { key: "walk", label: "Walk", icon: "walk-outline" },
            { key: "bus", label: "Bus", icon: "bus-outline" }
          ].map(item => {
            const active = travelMode === item.key;
            return (
              <TouchableOpacity
                key={item.key}
                style={[
                  styles.modePill,
                  { backgroundColor: theme.card, borderColor: theme.border },
                  active && styles.modePillActive
                ]}
                onPress={() => handleModeChange(item.key)}
              >
                <Ionicons
                  name={item.icon}
                  size={15}
                  color={active ? "white" : theme.text}
                />
                <Text
                  style={[
                    styles.modePillText,
                    { color: theme.text },
                    active && styles.modePillTextActive
                  ]}
                >
                  {item.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.routeRow}>
          <View
            style={[
              styles.inputBox,
              {
                backgroundColor: theme.inputBg,
                borderColor: theme.border
              }
            ]}
          >
            <TextInput
              style={[styles.innerInput, { color: theme.text }]}
              placeholder="Start location"
              placeholderTextColor={theme.subText}
              value={startText}
              onChangeText={text => {
                setStartText(text);
                setCustomStart(null);
              }}
            />

            {startText.length > 0 && (
              <TouchableOpacity
                style={styles.inlineClear}
                onPress={() => {
                  setStartText("");
                  setCustomStart(null);
                  setStartSuggestions([]);
                }}
              >
                <Ionicons name="close" size={18} color={theme.subText} />
              </TouchableOpacity>
            )}
          </View>

          <TouchableOpacity
            style={[
              styles.gpsIconButton,
              {
                backgroundColor: theme.softBlue,
                borderColor: theme.border
              }
            ]}
            onPress={useMyStartLocation}
          >
            <Ionicons name="locate" size={18} color={theme.softBlueText} />
          </TouchableOpacity>
        </View>

        {startSuggestions.length > 0 && (
          <View
            style={[
              styles.suggestionsBox,
              {
                backgroundColor: theme.card,
                borderColor: theme.border
              }
            ]}
          >
            {startSuggestions.map(place => (
              <TouchableOpacity
                key={place.place_id}
                style={[styles.suggestionItem, { borderColor: theme.border }]}
                onPress={() => selectStartPlace(place)}
              >
                <Text style={[styles.suggestionText, { color: theme.text }]}>
                  {place.display_name}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        <View style={styles.routeRow}>
          <View
            style={[
              styles.inputBox,
              {
                backgroundColor: theme.inputBg,
                borderColor: theme.border
              }
            ]}
          >
            <TextInput
              style={[styles.innerInput, { color: theme.text }]}
              placeholder="Destination"
              placeholderTextColor={theme.subText}
              value={destinationText}
              onChangeText={setDestinationText}
            />

            {destinationText.length > 0 && (
              <TouchableOpacity
                style={styles.inlineClear}
                onPress={() => {
                  setDestinationText("");
                  setDestSuggestions([]);
                }}
              >
                <Ionicons name="close" size={18} color={theme.subText} />
              </TouchableOpacity>
            )}
          </View>

          <TouchableOpacity
            style={styles.routeButton}
            onPress={() => planRoute(travelMode)}
          >
            {loadingRoute ? (
              <ActivityIndicator size="small" color="white" />
            ) : (
              <Text style={styles.routeButtonText}>Go</Text>
            )}
          </TouchableOpacity>

          {routes.length > 0 && (
            <TouchableOpacity style={styles.clearButton} onPress={clearRoute}>
              <Text style={styles.clearButtonText}>Clear</Text>
            </TouchableOpacity>
          )}
        </View>

        {destSuggestions.length > 0 && (
          <View
            style={[
              styles.suggestionsBox,
              {
                backgroundColor: theme.card,
                borderColor: theme.border
              }
            ]}
          >
            {destSuggestions.map(place => (
              <TouchableOpacity
                key={place.place_id}
                style={[styles.suggestionItem, { borderColor: theme.border }]}
                onPress={() => selectDestination(place)}
              >
                <Text style={[styles.suggestionText, { color: theme.text }]}>
                  {place.display_name}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {["All", ...categories].map(item => (
            <TouchableOpacity
              key={item}
              style={[
                styles.filter,
                { backgroundColor: theme.card, borderColor: theme.border },
                filter === item && styles.filterActive
              ]}
              onPress={() => setFilter(item)}
            >
              <Text
                style={[
                  styles.filterText,
                  { color: theme.subText },
                  filter === item && styles.filterTextActive
                ]}
              >
                {item}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <View style={styles.fullMapWrapper}>
        <HazardMap
          style={styles.fullMap}
          region={mapRegion}
          reports={visibleReports}
          categoryColors={categoryColors}
          onSelectReport={onSelectReport}
          routes={routes}
          selectedRouteIndex={selectedRouteIndex}
          destination={destination}
          userLocation={userLocation}
          tripActive={tripActive}
          travelMode={travelMode}
          busTrip={busTrip}
          busLines={showAllBusLines ? busRoutes : []}
        />

        <TouchableOpacity
          style={[
            styles.locateButton,
            {
              backgroundColor: theme.card,
              borderColor: theme.border
            }
          ]}
          onPress={centerOnMe}
        >
          <Ionicons name="locate" size={20} color={BLUE} />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.floatingButton}
          onPress={onOpenReport}
        >
          <Ionicons name="add" size={18} color="white" />
          <Text style={styles.floatingButtonText}>Report</Text>
        </TouchableOpacity>
      </View>

      {showAllBusLines && (
        <View
          style={[
            styles.busPreviewBar,
            {
              backgroundColor: theme.card,
              borderColor: theme.border
            }
          ]}
        >
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {busRoutes.map(bus => (
              <View
                key={bus.id}
                style={[
                  styles.busLineChip,
                  { borderColor: bus.color || BLUE }
                ]}
              >
                <View
                  style={[
                    styles.legendDot,
                    { backgroundColor: bus.color || BLUE }
                  ]}
                />
                <Text style={[styles.busLineChipText, { color: theme.text }]}>
                  {bus.line}
                </Text>
              </View>
            ))}
          </ScrollView>
        </View>
      )}

      {tripActive && (busTrip || routes[selectedRouteIndex]) ? (
        <View
          style={[
            styles.activeTripBox,
            {
              backgroundColor: theme.card,
              borderColor: theme.border
            }
          ]}
        >
          <View style={styles.activeTripHeader}>
            <View style={styles.activeTripInfo}>
              <Text style={[styles.activeTripTitle, { color: theme.text }]}>
                Navigating to {destination ? destination.name : "Destination"}
              </Text>
              <Text style={styles.activeTripSub}>
                {(busTrip || routes[selectedRouteIndex]).durationMin} min ·{" "}
                {(busTrip || routes[selectedRouteIndex]).distanceKm} km
              </Text>
            </View>

            <TouchableOpacity
              style={styles.endTripButton}
              onPress={() => {
                setTripActive(false);
                setShowSteps(false);
              }}
            >
              <Text style={styles.endTripText}>End Trip</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.tripButtonsRow}>
            <TouchableOpacity
              style={[
                styles.stepsToggleButton,
                { backgroundColor: theme.softBlue }
              ]}
              onPress={() => setShowSteps(!showSteps)}
            >
              <Text
                style={[styles.stepsToggleText, { color: theme.softBlueText }]}
              >
                {showSteps
                  ? "Hide Steps"
                  : "View Steps (" +
                    ((busTrip || routes[selectedRouteIndex]).steps || [])
                      .length +
                    ")"}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.mapsButton}
              onPress={openInGoogleMaps}
            >
              <Text style={styles.mapsButtonText}>Open Google Maps</Text>
            </TouchableOpacity>
          </View>

          {showSteps && (
            <ScrollView
              style={[styles.stepsList, { borderColor: theme.border }]}
            >
              {((busTrip || routes[selectedRouteIndex]).steps || []).map(
                (stepText, idx) => (
                  <Text
                    key={idx}
                    style={[styles.stepItem, { color: theme.subText }]}
                  >
                    {idx + 1}. {stepText}
                  </Text>
                )
              )}
            </ScrollView>
          )}
        </View>
      ) : busTrip ? (
        <View
          style={[
            styles.busTripBox,
            {
              backgroundColor: theme.softBlue,
              borderColor: theme.border
            }
          ]}
        >
          <View style={styles.busTripRow}>
            <View style={styles.busTripInfo}>
              <Text style={[styles.busTripTitle, { color: theme.text }]}>
                {busTrip.line} ({busTrip.busName}) · ~{busTrip.durationMin} min
              </Text>
              <Text style={[styles.busTripSteps, { color: theme.subText }]}>
                Walk {busTrip.walkToMin} min to {busTrip.boardStop} → Ride{" "}
                {busTrip.line} ({busTrip.busRideMin} min) → Exit at{" "}
                {busTrip.exitStop} → Walk {busTrip.walkFromMin} min
              </Text>
              <TouchableOpacity
                disabled={busTrip.hazards.length === 0}
                onPress={() => onSelectReport(busTrip.hazards[0])}
              >
                <Text
                  style={
                    busTrip.hazards.length > 0
                      ? styles.routeHazardWarn
                      : styles.routeHazardClear
                  }
                >
                  {busTrip.hazards.length > 0
                    ? "⚠️ Tap to view: " + formatHazardList(busTrip.hazards)
                    : "✓ 0 reported hazards near bus stops"}
                </Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={styles.startTripButton}
              onPress={() => setTripActive(true)}
            >
              <Text style={styles.startTripText}>Start Trip</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        routes.length > 0 && (
          <View
            style={[
              styles.routesBar,
              {
                backgroundColor: theme.bg,
                borderColor: theme.border
              }
            ]}
          >
            <View style={styles.routesRowWrap}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {routes.map((route, index) => {
                  const isSelected = index === selectedRouteIndex;
                  const hazardCount = route.hazards.length;
                  const modeLabel = route.mode === "walk" ? "Walk" : "Route";

                  return (
                    <TouchableOpacity
                      key={route.id}
                      style={[
                        styles.routeCard,
                        {
                          backgroundColor: theme.card,
                          borderColor: theme.border
                        },
                        isSelected && {
                          borderColor: BLUE,
                          backgroundColor: theme.softBlue
                        }
                      ]}
                      onPress={() => setSelectedRouteIndex(index)}
                    >
                      <Text
                        style={[styles.routeCardTitle, { color: theme.text }]}
                      >
                        {modeLabel} {index + 1} · {route.durationMin} min (
                        {route.distanceKm} km)
                      </Text>

                      <TouchableOpacity
                        disabled={hazardCount === 0}
                        onPress={() => onSelectReport(route.hazards[0])}
                      >
                        <Text
                          style={
                            hazardCount > 0
                              ? styles.routeHazardWarn
                              : styles.routeHazardClear
                          }
                        >
                          {hazardCount > 0
                            ? "⚠️ " +
                              hazardCount +
                              " nearby (tap): " +
                              formatHazardList(route.hazards)
                            : "✓ 0 reported hazards nearby"}
                        </Text>
                      </TouchableOpacity>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              <TouchableOpacity
                style={styles.startTripButton}
                onPress={() => setTripActive(true)}
              >
                <Text style={styles.startTripText}>Start Trip</Text>
              </TouchableOpacity>
            </View>
          </View>
        )
      )}

      <View
        style={[
          styles.legendBar,
          {
            backgroundColor: theme.card,
            borderColor: theme.border
          }
        ]}
      >
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {categories.map(item => (
            <View key={item} style={styles.legendItem}>
              <View
                style={[
                  styles.legendDot,
                  {
                    backgroundColor: categoryColors[item] || BLUE
                  }
                ]}
              />
              <Text style={[styles.legendText, { color: theme.subText }]}>
                {item}
              </Text>
            </View>
          ))}
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  exploreContainer: {
    flex: 1
  },

  exploreTop: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 2
  },

  modeRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 8
  },

  modePill: {
    flex: 1,
    flexDirection: "row",
    gap: 5,
    justifyContent: "center",
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "center"
  },

  modePillActive: {
    backgroundColor: BLUE,
    borderColor: BLUE
  },

  modePillText: {
    fontSize: 12,
    fontWeight: "600"
  },

  modePillTextActive: {
    color: "white"
  },

  routeRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 8
  },

  routeInput: {
    flex: 1,
    marginBottom: 0
  },

  inputBox: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12
  },

  innerInput: {
    flex: 1,
    paddingVertical: 10,
    fontSize: 13
  },

  inlineClear: {
    paddingLeft: 6,
    paddingVertical: 4
  },

  gpsIconButton: {
    width: 44,
    borderRadius: 12,
    borderWidth: 1,
    justifyContent: "center",
    alignItems: "center"
  },

  suggestionsBox: {
    borderWidth: 1,
    borderRadius: 10,
    marginBottom: 8
  },

  suggestionItem: {
    padding: 10,
    borderBottomWidth: 1
  },

  suggestionText: {
    fontSize: 12
  },

  routeButton: {
    backgroundColor: BLUE,
    paddingHorizontal: 16,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center"
  },

  routeButtonText: {
    color: "white",
    fontWeight: "bold",
    fontSize: 13
  },

  clearButton: {
    backgroundColor: "#E2E8F0",
    paddingHorizontal: 12,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center"
  },

  clearButtonText: {
    color: "#334155",
    fontWeight: "600",
    fontSize: 12
  },

  searchInput: {
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    fontSize: 13,
    marginBottom: 8
  },

  filter: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    marginRight: 8,
    marginBottom: 8
  },

  filterActive: {
    backgroundColor: BLUE,
    borderColor: BLUE
  },

  filterText: {
    fontSize: 12
  },

  filterTextActive: {
    color: "white"
  },

  fullMapWrapper: {
    flex: 1,
    position: "relative"
  },

  fullMap: {
    flex: 1,
    width: "100%"
  },

  locateButton: {
    position: "absolute",
    right: 16,
    bottom: 68,
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    elevation: 4
  },

  floatingButton: {
    position: "absolute",
    right: 16,
    bottom: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: BLUE,
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 24,
    elevation: 4
  },

  floatingButtonText: {
    color: "white",
    fontWeight: "bold",
    fontSize: 14
  },

  busPreviewBar: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderTopWidth: 1
  },

  busLineChip: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginRight: 8
  },

  busLineChipText: {
    fontSize: 11,
    fontWeight: "bold"
  },

  busTripBox: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderTopWidth: 1
  },

  busTripRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10
  },

  busTripInfo: {
    flex: 1
  },

  routesRowWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10
  },

  startTripButton: {
    backgroundColor: "#16A34A",
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center"
  },

  startTripText: {
    color: "white",
    fontWeight: "bold",
    fontSize: 13
  },

  activeTripBox: {
    padding: 12,
    borderTopWidth: 1
  },

  activeTripHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center"
  },

  activeTripInfo: {
    flex: 1,
    marginRight: 10
  },

  activeTripTitle: {
    fontSize: 14,
    fontWeight: "bold"
  },

  activeTripSub: {
    fontSize: 12,
    color: BLUE,
    fontWeight: "600",
    marginTop: 2
  },

  endTripButton: {
    backgroundColor: "#FEF2F2",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8
  },

  endTripText: {
    color: "#DC2626",
    fontSize: 12,
    fontWeight: "bold"
  },

  tripButtonsRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 10
  },

  stepsToggleButton: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 8,
    alignItems: "center"
  },

  stepsToggleText: {
    fontSize: 12,
    fontWeight: "600"
  },

  mapsButton: {
    flex: 1,
    backgroundColor: BLUE,
    paddingVertical: 9,
    borderRadius: 8,
    alignItems: "center"
  },

  mapsButtonText: {
    color: "white",
    fontSize: 12,
    fontWeight: "bold"
  },

  stepsList: {
    maxHeight: 130,
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1
  },

  stepItem: {
    fontSize: 12,
    marginBottom: 6
  },

  busTripTitle: {
    fontSize: 13,
    fontWeight: "bold"
  },

  busTripSteps: {
    fontSize: 12,
    marginTop: 4
  },

  routesBar: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderTopWidth: 1
  },

  routeCard: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    marginRight: 10
  },

  routeCardTitle: {
    fontSize: 13,
    fontWeight: "bold"
  },

  routeHazardWarn: {
    fontSize: 11,
    color: "#D97706",
    marginTop: 4,
    fontWeight: "600"
  },

  routeHazardClear: {
    fontSize: 11,
    color: "#16A34A",
    marginTop: 4,
    fontWeight: "600"
  },

  legendBar: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderTopWidth: 1
  },

  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    marginRight: 14
  },

  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 6
  },

  legendText: {
    fontSize: 12
  }
});
