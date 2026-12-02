import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Image,
  Platform,
  ActivityIndicator
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import HazardMap from "../components/HazardMap";
import {
  BLUE,
  categories,
  severities,
  quickDescriptions,
  INITIAL_REGION,
  getTheme,
  getSeverityStyle
} from "../constants/hazards";
import {
  getCurrentLocationOrDefault,
  searchPlaces,
  reverseGeocode
} from "../utils/location";
import { showAlert } from "../utils/alert";

export default function ReportScreen({
  category,
  setCategory,
  severity,
  setSeverity,
  location,
  setLocation,
  description,
  setDescription,
  coords,
  setCoords,
  photoUri,
  setPhotoUri,
  onSubmit,
  theme = getTheme(false)
}) {
  const [suggestions, setSuggestions] = useState([]);
  const [loadingLocation, setLoadingLocation] = useState(false);
  const skipNextSearch = useRef(false);

  useEffect(() => {
    if (skipNextSearch.current) {
      skipNextSearch.current = false;
      return;
    }

    const query = location.trim();
    if (query.length < 2) {
      setSuggestions([]);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        const data = await searchPlaces(query, 5);
        setSuggestions(Array.isArray(data) ? data : []);
      } catch (error) {
        setSuggestions([]);
      }
    }, 450);

    return () => clearTimeout(timer);
  }, [location]);

  async function findLocationByName() {
    const query = location.trim();
    if (!query) {
      showAlert("Enter a place", "Type a street or area name first.");
      return;
    }

    setLoadingLocation(true);
    try {
      const data = await searchPlaces(query, 4);
      if (data.length === 0) {
        showAlert(
          "No match found",
          "Try another street name or tap directly on the map below."
        );
        setSuggestions([]);
      } else if (data.length === 1) {
        selectSuggestion(data[0]);
      } else {
        setSuggestions(data);
      }
    } catch (error) {
      showAlert("Search failed", "Check your internet connection.");
    } finally {
      setLoadingLocation(false);
    }
  }

  function selectSuggestion(place) {
    skipNextSearch.current = true;
    const shortName = place.display_name.split(",").slice(0, 2).join(", ");
    setLocation(shortName);
    setCoords({
      latitude: parseFloat(place.lat),
      longitude: parseFloat(place.lon)
    });
    setSuggestions([]);
  }

  async function handleMapPick(pickedCoords) {
    skipNextSearch.current = true;
    setCoords(pickedCoords);
    setSuggestions([]);
    const name = await reverseGeocode(
      pickedCoords.latitude,
      pickedCoords.longitude
    );
    skipNextSearch.current = true;
    setLocation(name);
  }

  async function useCurrentGps() {
    setLoadingLocation(true);
    try {
      const result = await getCurrentLocationOrDefault(INITIAL_REGION);
      if (!result.granted) {
        showAlert(
          "Permission needed",
          "Please allow location access to use your GPS position."
        );
        return;
      }
      await handleMapPick(result.coords);
    } finally {
      setLoadingLocation(false);
    }
  }

  async function pickFromGallery() {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      showAlert("Permission needed", "Please allow photo library access.");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      quality: 0.7
    });

    if (!result.canceled && result.assets && result.assets.length > 0) {
      setPhotoUri(result.assets[0].uri);
    }
  }

  async function takePhoto() {
    if (Platform.OS === "web") {
      pickFromGallery();
      return;
    }

    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== "granted") {
      showAlert("Permission needed", "Please allow camera access.");
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      quality: 0.7
    });

    if (!result.canceled && result.assets && result.assets.length > 0) {
      setPhotoUri(result.assets[0].uri);
    }
  }

  const mapRegion = {
    latitude: coords.latitude,
    longitude: coords.longitude,
    latitudeDelta: 0.015,
    longitudeDelta: 0.015
  };

  const quickChips = quickDescriptions[category] || [];

  return (
    <ScrollView contentContainerStyle={styles.padding}>
      <Text style={[styles.title, { color: theme.text }]}>Report an Issue</Text>

      <Text style={[styles.subtitle, { color: theme.subText }]}>
        Help make the city safer
      </Text>

      <Text style={[styles.label, { color: theme.text }]}>Issue Category</Text>

      <View style={styles.categoryGrid}>
        {categories.map(item => (
          <TouchableOpacity
            key={item}
            style={[
              styles.categoryButton,
              {
                backgroundColor: theme.card,
                borderColor: theme.border
              },
              category === item && styles.categorySelected
            ]}
            onPress={() => setCategory(item)}
          >
            <Text
              style={[
                styles.categoryText,
                { color: theme.subText },
                category === item && styles.categoryTextSelected
              ]}
            >
              {item}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={[styles.label, { color: theme.text }]}>Severity Level</Text>

      <View style={styles.severityRow}>
        {severities.map(level => {
          const active = severity === level;
          const levelStyle = getSeverityStyle(level);
          return (
            <TouchableOpacity
              key={level}
              style={[
                styles.severityButton,
                {
                  backgroundColor: active
                    ? levelStyle.backgroundColor
                    : theme.card,
                  borderColor: active ? levelStyle.color : theme.border
                }
              ]}
              onPress={() => setSeverity(level)}
            >
              <Text
                style={[
                  styles.severityText,
                  { color: active ? levelStyle.color : theme.subText }
                ]}
              >
                {level}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <Text style={[styles.label, { color: theme.text }]}>
        Location (Type to match or tap map)
      </Text>

      <View style={styles.locationRow}>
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
            placeholder="Enter street or place"
            placeholderTextColor={theme.subText}
            value={location}
            onChangeText={setLocation}
          />

          {location.length > 0 && (
            <TouchableOpacity
              style={styles.inlineClear}
              onPress={() => {
                setLocation("");
                setSuggestions([]);
              }}
            >
              <Ionicons name="close" size={18} color={theme.subText} />
            </TouchableOpacity>
          )}
        </View>

        <TouchableOpacity
          style={styles.findButton}
          onPress={findLocationByName}
        >
          <Text style={styles.findButtonText}>Find</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity
        style={[
          styles.gpsButton,
          {
            backgroundColor: theme.softBlue,
            borderColor: theme.border
          }
        ]}
        onPress={useCurrentGps}
      >
        {loadingLocation ? (
          <ActivityIndicator size="small" color={BLUE} />
        ) : (
          <View style={styles.gpsInner}>
            <Ionicons name="locate" size={16} color={theme.softBlueText} />
            <Text
              style={[styles.gpsButtonText, { color: theme.softBlueText }]}
            >
              Use My Current GPS Location
            </Text>
          </View>
        )}
      </TouchableOpacity>

      {suggestions.length > 0 && (
        <View
          style={[
            styles.suggestionsBox,
            {
              backgroundColor: theme.card,
              borderColor: theme.border
            }
          ]}
        >
          {suggestions.map(place => (
            <TouchableOpacity
              key={place.place_id}
              style={[styles.suggestionItem, { borderColor: theme.border }]}
              onPress={() => selectSuggestion(place)}
            >
              <Text style={[styles.suggestionText, { color: theme.text }]}>
                {place.display_name}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      <View style={[styles.miniMapBox, { borderColor: theme.border }]}>
        <HazardMap
          style={styles.miniMap}
          region={mapRegion}
          selectedPin={coords}
          onPickLocation={handleMapPick}
        />
      </View>

      <Text style={[styles.coordHint, { color: theme.subText }]}>
        Pinned: {coords.latitude.toFixed(5)}, {coords.longitude.toFixed(5)}{" "}
        (tap map to move pin)
      </Text>

      <Text style={[styles.label, { color: theme.text }]}>Description</Text>

      {quickChips.length > 0 && (
        <View style={styles.chipsRow}>
          {quickChips.map(text => (
            <TouchableOpacity
              key={text}
              style={[
                styles.quickChip,
                {
                  backgroundColor: theme.softBlue,
                  borderColor: theme.border
                }
              ]}
              onPress={() => setDescription(text)}
            >
              <Text
                style={[styles.quickChipText, { color: theme.softBlueText }]}
              >
                + {text}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      <TextInput
        style={[
          styles.input,
          styles.descriptionInput,
          {
            backgroundColor: theme.inputBg,
            borderColor: theme.border,
            color: theme.text
          }
        ]}
        placeholder="Describe the issue"
        placeholderTextColor={theme.subText}
        multiline
        value={description}
        onChangeText={setDescription}
      />

      <Text style={[styles.label, { color: theme.text }]}>
        Photo (Optional)
      </Text>

      {photoUri ? (
        <View
          style={[
            styles.photoPreviewBox,
            {
              backgroundColor: theme.card,
              borderColor: theme.border
            }
          ]}
        >
          <Image source={{ uri: photoUri }} style={styles.photoPreview} />

          <TouchableOpacity
            style={styles.removePhotoButton}
            onPress={() => setPhotoUri(null)}
          >
            <Text style={styles.removePhotoText}>Remove Photo</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.photoButtonsRow}>
          <TouchableOpacity
            style={[
              styles.photoOptionButton,
              {
                backgroundColor: theme.card,
                borderColor: theme.border
              }
            ]}
            onPress={pickFromGallery}
          >
            <Ionicons name="images-outline" size={18} color={theme.subText} />
            <Text style={[styles.photoOptionText, { color: theme.subText }]}>
              Choose Photo
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.photoOptionButton,
              {
                backgroundColor: theme.card,
                borderColor: theme.border
              }
            ]}
            onPress={takePhoto}
          >
            <Ionicons name="camera-outline" size={18} color={theme.subText} />
            <Text style={[styles.photoOptionText, { color: theme.subText }]}>
              Take Photo
            </Text>
          </TouchableOpacity>
        </View>
      )}

      <TouchableOpacity style={styles.primaryButton} onPress={onSubmit}>
        <Text style={styles.primaryText}>Submit Report</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  padding: {
    padding: 16
  },

  title: {
    fontSize: 23,
    fontWeight: "bold"
  },

  subtitle: {
    marginTop: 5,
    marginBottom: 14
  },

  label: {
    fontWeight: "600",
    marginTop: 18,
    marginBottom: 8
  },

  categoryGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8
  },

  categoryButton: {
    padding: 10,
    borderWidth: 1,
    borderRadius: 10
  },

  categorySelected: {
    backgroundColor: BLUE,
    borderColor: BLUE
  },

  categoryText: {
    fontSize: 12
  },

  categoryTextSelected: {
    color: "white"
  },

  severityRow: {
    flexDirection: "row",
    gap: 8
  },

  severityButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "center"
  },

  severityText: {
    fontSize: 12,
    fontWeight: "bold"
  },

  locationRow: {
    flexDirection: "row",
    gap: 8
  },

  input: {
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    fontSize: 14
  },

  locationInput: {
    flex: 1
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
    paddingVertical: 13,
    fontSize: 14
  },

  inlineClear: {
    paddingLeft: 6,
    paddingVertical: 4
  },

  findButton: {
    backgroundColor: BLUE,
    paddingHorizontal: 18,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center"
  },

  findButtonText: {
    color: "white",
    fontWeight: "bold",
    fontSize: 13
  },

  gpsButton: {
    marginTop: 8,
    borderWidth: 1,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: "center"
  },

  gpsInner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6
  },

  gpsButtonText: {
    fontWeight: "600",
    fontSize: 13
  },

  suggestionsBox: {
    borderWidth: 1,
    borderRadius: 10,
    marginTop: 8
  },

  suggestionItem: {
    padding: 12,
    borderBottomWidth: 1
  },

  suggestionText: {
    fontSize: 12
  },

  miniMapBox: {
    marginTop: 10,
    borderRadius: 12,
    overflow: "hidden",
    borderWidth: 1
  },

  miniMap: {
    height: 200,
    width: "100%"
  },

  coordHint: {
    fontSize: 11,
    marginTop: 6
  },

  chipsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 8
  },

  quickChip: {
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16
  },

  quickChipText: {
    fontSize: 11,
    fontWeight: "600"
  },

  descriptionInput: {
    height: 110,
    textAlignVertical: "top"
  },

  photoButtonsRow: {
    flexDirection: "row",
    gap: 10
  },

  photoOptionButton: {
    flex: 1,
    flexDirection: "row",
    gap: 6,
    borderWidth: 1,
    borderStyle: "dashed",
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
    justifyContent: "center"
  },

  photoOptionText: {
    fontSize: 13,
    fontWeight: "600"
  },

  photoPreviewBox: {
    borderRadius: 12,
    padding: 10,
    borderWidth: 1
  },

  photoPreview: {
    width: "100%",
    height: 180,
    borderRadius: 8
  },

  removePhotoButton: {
    marginTop: 10,
    backgroundColor: "#FEF2F2",
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: "center"
  },

  removePhotoText: {
    color: "#DC2626",
    fontSize: 12,
    fontWeight: "600"
  },

  primaryButton: {
    backgroundColor: BLUE,
    padding: 16,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 24,
    marginBottom: 20
  },

  primaryText: {
    color: "white",
    fontWeight: "bold"
  }
});
