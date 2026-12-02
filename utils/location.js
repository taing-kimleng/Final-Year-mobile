import * as Location from "expo-location";

// Get user's GPS coordinates, or fall back if permission is denied
export async function getCurrentLocationOrDefault(fallback) {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== "granted") {
      return { coords: fallback, granted: false };
    }

    const pos = await Location.getCurrentPositionAsync({});
    return {
      coords: {
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude
      },
      granted: true
    };
  } catch (error) {
    return { coords: fallback, granted: false };
  }
}

// Search places in Cambodia using OpenStreetMap Nominatim
export async function searchPlaces(query, limit = 4) {
  const url =
    "https://nominatim.openstreetmap.org/search?format=json&countrycodes=kh&limit=" +
    limit +
    "&q=" +
    encodeURIComponent(query);

  const response = await fetch(url, {
    headers: { "User-Agent": "KHGuard-Student-App/1.0" }
  });
  return response.json();
}

// Convert coordinates to a short readable street/area name
export async function reverseGeocode(latitude, longitude) {
  try {
    const url =
      "https://nominatim.openstreetmap.org/reverse?format=json&lat=" +
      latitude +
      "&lon=" +
      longitude;

    const response = await fetch(url, {
      headers: { "User-Agent": "KHGuard-Student-App/1.0" }
    });
    const data = await response.json();

    if (data && data.display_name) {
      return data.display_name.split(",").slice(0, 2).join(", ");
    }
  } catch (error) {
    // Fall back to formatted coordinates below
  }

  return latitude.toFixed(4) + ", " + longitude.toFixed(4);
}
