import React, { useState } from "react";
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
  locationConfirmed,
  setLocationConfirmed,
  locationSource,
  setLocationSource,
  isSubmitting = false,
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

  function isValidCoordinate(lat, lng) {
    return (
      typeof lat === "number" &&
      typeof lng === "number" &&
      isFinite(lat) &&
      isFinite(lng) &&
      lat >= -90 &&
      lat <= 90 &&
      lng >= -180 &&
      lng <= 180
    );
  }

  function selectSuggestion(place) {
    const lat = parseFloat(place.lat);
    const lon = parseFloat(place.lon);
    if (!isValidCoordinate(lat, lon)) {
      showAlert("Invalid location", "Selected place has invalid coordinates.");
      return;
    }

    const shortName = place.display_name.split(",").slice(0, 2).join(", ");
    setLocation(shortName);
    setCoords({
      latitude: lat,
      longitude: lon
    });
    setLocationConfirmed(true);
    setLocationSource("search");
    setSuggestions([]);
  }

  async function handleMapPick(pickedCoords, source = "map") {
    if (!isValidCoordinate(pickedCoords.latitude, pickedCoords.longitude)) {
      showAlert("Invalid location", "Could not read valid map coordinates.");
      return;
    }

    setCoords(pickedCoords);
    setLocationConfirmed(true);
    setLocationSource(source);
    setSuggestions([]);
    const name = await reverseGeocode(
      pickedCoords.latitude,
      pickedCoords.longitude
    );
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
      await handleMapPick(result.coords, "gps");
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

      <Text style={[styles.label, { color: theme.text }]}>
        Issue Category *
      </Text>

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
        Location * (Search or tap map)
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
            returnKeyType="search"
            onSubmitEditing={findLocationByName}
            onChangeText={text => {
              setLocation(text);
              setLocationConfirmed(false);
              setLocationSource(null);
            }}
          />

          {location.length > 0 && (
            <TouchableOpacity
              style={styles.inlineClear}
              onPress={() => {
                setLocation("");
                setSuggestions([]);
                setLocationConfirmed(false);
                setLocationSource(null);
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
          <Text style={[styles.attributionText, { color: theme.subText }]}>
            Search powered by OpenStreetMap Nominatim
          </Text>
        </View>
      )}

      <View style={[styles.miniMapBox, { borderColor: theme.border }]}>
        <HazardMap
          style={styles.miniMap}
          region={mapRegion}
          selectedPin={locationConfirmed ? coords : null}
          onPickLocation={picked => handleMapPick(picked, "map")}
        />
      </View>

      <Text
        style={[
          styles.coordHint,
          { color: locationConfirmed ? "#16A34A" : "#D97706" }
        ]}
      >
        {locationConfirmed
          ? "✓ Location confirmed (" +
            locationSource +
            "): " +
            coords.latitude.toFixed(5) +
            ", " +
            coords.longitude.toFixed(5)
          : "Tap Find, Use GPS, or tap the map to confirm exact coordinates."}
      </Text>

      <Text style={[styles.label, { color: theme.text }]}>Description *</Text>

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
        maxLength={500}
        value={description}
        onChangeText={setDescription}
      />

      <Text style={[styles.charCount, { color: theme.subText }]}>
        {description.length}/500 characters
      </Text>

      <Text style={[styles.label, { color: theme.text }]}>
        Photo (Optional · Saved on this device)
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

      <TouchableOpacity
        style={[
          styles.primaryButton,
          isSubmitting && styles.primaryButtonDisabled
        ]}
        onPress={onSubmit}
        disabled={isSubmitting}
      >
        {isSubmitting ? (
          <ActivityIndicator size="small" color="white" />
        ) : (
          <Text style={styles.primaryText}>Submit Report</Text>
        )}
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

  attributionText: {
    fontSize: 10,
    paddingHorizontal: 12,
    paddingVertical: 6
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

  charCount: {
    fontSize: 11,
    textAlign: "right",
    marginTop: 4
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

  primaryButtonDisabled: {
    opacity: 0.65
  },

  primaryText: {
    color: "white",
    fontWeight: "bold"
  }
});
