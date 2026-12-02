import * as Location from "expo-location";

const NOMINATIM_HEADERS = {
  "User-Agent": "KHGuard-Student-App/1.0"
};

const searchCache = {};
let lastNominatimCall = 0;

async function fetchJsonWithTimeout(url, options = {}, timeoutMs = 8000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal
    });
    if (!response.ok) {
      throw new Error("HTTP " + response.status);
    }
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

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

// Explicit user-triggered place search (cached & rate-limited for Nominatim policy)
export async function searchPlaces(query, limit = 4) {
  const cleanQuery = query.trim();
  if (!cleanQuery) {
    return [];
  }

  const cacheKey = cleanQuery.toLowerCase() + "_" + limit;
  if (searchCache[cacheKey]) {
    return searchCache[cacheKey];
  }

  const now = Date.now();
  const elapsed = now - lastNominatimCall;
  if (elapsed < 1000) {
    await new Promise(resolve => setTimeout(resolve, 1000 - elapsed));
  }
  lastNominatimCall = Date.now();

  const url =
    "https://nominatim.openstreetmap.org/search?format=json&countrycodes=kh&limit=" +
    limit +
    "&q=" +
    encodeURIComponent(cleanQuery);

  const data = await fetchJsonWithTimeout(url, { headers: NOMINATIM_HEADERS });
  if (!Array.isArray(data)) {
    throw new Error("Invalid search response");
  }

  searchCache[cacheKey] = data;
  return data;
}

// Convert coordinates to a short readable street/area name
export async function reverseGeocode(latitude, longitude) {
  try {
    const url =
      "https://nominatim.openstreetmap.org/reverse?format=json&lat=" +
      latitude +
      "&lon=" +
      longitude;

    const data = await fetchJsonWithTimeout(url, { headers: NOMINATIM_HEADERS });
    if (data && typeof data.display_name === "string") {
      return data.display_name.split(",").slice(0, 2).join(", ");
    }
  } catch (error) {
    // Fall back to formatted coordinates below
  }

  return latitude.toFixed(4) + ", " + longitude.toFixed(4);
}
