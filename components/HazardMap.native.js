import React, { useEffect, useRef } from "react";
import { View, Text, StyleSheet } from "react-native";
import MapView, { Marker, Polyline } from "react-native-maps";

export default function HazardMap({
  style,
  region,
  reports = [],
  categoryColors = {},
  onSelectReport,
  selectedPin,
  onPickLocation,
  routes = [],
  selectedRouteIndex = 0,
  destination = null,
  userLocation = null,
  tripActive = false,
  travelMode = "drive",
  busTrip = null,
  busLines = [],
  interactive = true
}) {
  const mapRef = useRef(null);

  useEffect(() => {
    if (mapRef.current && region) {
      mapRef.current.animateToRegion(region, 350);
    }
  }, [region.latitude, region.longitude]);

  const activeRoute = routes[selectedRouteIndex];
  const activeMode = (activeRoute && activeRoute.mode) || travelMode;

  return (
    <MapView
      ref={mapRef}
      style={style}
      initialRegion={region}
      showsUserLocation={true}
      scrollEnabled={interactive}
      zoomEnabled={interactive}
      onPress={
        onPickLocation
          ? event => onPickLocation(event.nativeEvent.coordinate)
          : undefined
      }
    >
      {busLines.map(bus => (
        <Polyline
          key={bus.id}
          coordinates={bus.stops.map(s => ({
            latitude: s.latitude,
            longitude: s.longitude
          }))}
          strokeColor={bus.color || "#7C3AED"}
          strokeWidth={3}
        />
      ))}

      {routes.map((route, index) => {
        const isSelected = index === selectedRouteIndex;
        const routeMode = route.mode || travelMode;
        const strokeColor = !isSelected
          ? "#94A3B8"
          : routeMode === "walk"
          ? "#0D9488"
          : routeMode === "bus"
          ? (busTrip && busTrip.color) || "#7C3AED"
          : "#2563EB";

        return (
          <Polyline
            key={route.id}
            coordinates={route.coordinates}
            strokeColor={strokeColor}
            strokeWidth={isSelected ? 5 : 3}
            lineDashPattern={
              isSelected && routeMode === "walk" ? [8, 8] : undefined
            }
          />
        );
      })}

      {activeRoute &&
        activeRoute.coordinates.length > 0 &&
        activeMode !== "bus" && (
          <Marker
            coordinate={
              tripActive && userLocation
                ? userLocation
                : activeRoute.coordinates[0]
            }
          >
            <View
              style={[
                styles.modeBadge,
                activeMode === "walk" && styles.walkBadge
              ]}
            >
              <Text style={styles.modeBadgeText}>
                {activeMode === "walk" ? "🚶 Walk" : "🚗 Drive"}
              </Text>
            </View>
          </Marker>
        )}

      {busTrip && (
        <>
          <Marker
            coordinate={
              tripActive && userLocation
                ? userLocation
                : busTrip.boardCoords || busTrip.coordinates[1]
            }
            title={"Board " + busTrip.line}
            description={busTrip.boardStop}
          >
            <View
              style={[
                styles.modeBadge,
                styles.busBadge,
                { backgroundColor: busTrip.color || "#7C3AED" }
              ]}
            >
              <Text style={styles.busBadgeText}>🚌 {busTrip.line}</Text>
            </View>
          </Marker>

          <Marker
            coordinate={
              busTrip.exitCoords ||
              busTrip.coordinates[busTrip.coordinates.length - 2]
            }
            pinColor={busTrip.color || "#7C3AED"}
            title="Exit Bus Stop"
            description={busTrip.exitStop}
          />
        </>
      )}

      {reports.map(item => (
        <Marker
          key={item.id}
          coordinate={{
            latitude: item.latitude,
            longitude: item.longitude
          }}
          pinColor={categoryColors[item.category] || "#2563EB"}
          title={item.category}
          description={item.location}
          onPress={onSelectReport ? () => onSelectReport(item) : undefined}
        />
      ))}

      {userLocation && (
        <Marker
          coordinate={userLocation}
          pinColor="#2563EB"
          title="You are here"
        />
      )}

      {destination && (
        <Marker
          coordinate={{
            latitude: destination.latitude,
            longitude: destination.longitude
          }}
          pinColor="#16A34A"
          title={destination.name || "Destination"}
        />
      )}

      {selectedPin && (
        <Marker
          coordinate={{
            latitude: selectedPin.latitude,
            longitude: selectedPin.longitude
          }}
          pinColor="#2563EB"
          title="Selected Location"
        />
      )}
    </MapView>
  );
}

const styles = StyleSheet.create({
  modeBadge: {
    backgroundColor: "white",
    borderWidth: 2,
    borderColor: "#2563EB",
    borderRadius: 14,
    paddingHorizontal: 8,
    paddingVertical: 3
  },

  walkBadge: {
    borderColor: "#0D9488"
  },

  modeBadgeText: {
    fontSize: 12,
    fontWeight: "bold",
    color: "#172033"
  },

  busBadge: {
    backgroundColor: "#7C3AED",
    borderColor: "white"
  },

  busBadgeText: {
    fontSize: 12,
    fontWeight: "bold",
    color: "white"
  }
});
