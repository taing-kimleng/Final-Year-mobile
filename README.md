# KHGuard - Road Safety & Community Reports

**Course:** ICT 304 - Mobile App Cross-platform Development II  
**Student:** Taing Kimleng (ID: 2024038)  
**Project Type:** Individual Final Project  

## Project Overview

KHGuard is a React Native (Expo) mobile app for reporting road and infrastructure problems in Phnom Penh. It lets residents report hazards with confirmed map locations, view them on a city map, sign in with user or admin roles, and check driving or static bus routes with nearby hazard warnings.

### Target Users
* Motorbike riders and car drivers
* Pedestrians and university students
* Daily commuters and bus riders
* Urban residents

## Implemented Features

### Core MVP Features
1. **Issue Reporting (`Report` Tab):**
   * 9 categories (`Pothole`, `Flood`, `Accident`, `Road Closure`, `Construction`, `Broken Streetlight`, `Blocked Drainage`, `Overflowing Waste`, `Other`), 3 severity levels (`Low`, `Medium`, `High`), quick description chips, and a 500-character counter.
   * Requires user-confirmed coordinates via explicit place search (OpenStreetMap Nominatim), current GPS (`expo-location`), or tapping on the map.
   * Optional photo attachment from gallery or camera (`expo-image-picker`, stored locally on the device).
2. **Interactive Hazard Map (`Explore` & `Home` Tabs):**
   * Color-coded markers on Android/iOS (`react-native-maps`) and Web (`Leaflet` + OpenStreetMap with escaped text tooltips and validated iframe messages).
   * Search bar, category filter pills, color legend, and a **My Location** button.
   * Tapping any marker opens the issue details, local photo, timestamp, and **Yes, Still There / No, It's Fixed** community verification buttons (1 active vote per user per report).
3. **Destination Search & Route Display (`Explore` Tab):**
   * Custom **Start location** (with explicit Search and GPS buttons) and **Destination** search powered by OpenStreetMap Nominatim.
   * **Drive** (OSRM) and **Walk** (OpenStreetMap `routed-foot` pedestrian routing) with alternative route comparison and turn-by-turn steps.
   * **Start Trip** mode with live GPS tracking, expandable steps list, and an optional **Open Google Maps** button.
4. **Hazard-Aware Route Planning:**
   * Checks unresolved hazards within 150m of Drive routes (and 250m of final Bus road geometry) and lets users tap warnings to inspect the hazard.

### Nice-to-Have Features & Extras
* **Public Bus Routes (`Explore` Bus Mode & `More -> Bus Routes`):** Displays 10 static Phnom Penh City Bus lines (`1A`, `1B`, `2A`, `3`, `4A`, `5`, `6`, `7`, `8`, `11A`) on the map in their line colors, with major stops and estimated OSRM road paths.
* **Session Alerts & Nearby Check (`More -> Alerts`):** Checks active hazards within 1.5 km of the user's GPS and shows session-only activity updates.
* **Backend Sync, Auth & Roles (Appwrite + AsyncStorage):** Sign in or register via Appwrite (`utils/appwrite.js`, `screens/AuthScreen.js`) with document-level owner/admin permissions, offline pending-sync queue, pagination, and `AsyncStorage` caching.
* **Usability Extras:** Ownership-filtered **My Reports** with status filters, pull-down-to-refresh (`RefreshControl`), inline `×` clear buttons, and a Light/Dark mode toggle.

## Known Limitations
* **Public Bus Data:** Uses static demonstration lines, stops, and estimated times (not live bus GPS or official timetables).
* **Photos:** Stored as local device URIs (`photoUri`), not uploaded to cloud storage across devices.
* **Alerts:** Session-only activity feed (no background push notifications).

## Technology Stack

* React Native (`0.88.1`) & Expo (`~58.0.26`), JavaScript
* `react-native-maps` (`1.29.11`) on Android/iOS, Leaflet on Web
* `appwrite` (Auth & TablesDB database), `@react-native-async-storage/async-storage`
* `expo-location`, `expo-image-picker`, `@expo/vector-icons`
* OpenStreetMap Nominatim & OSRM

## Appwrite Setup Notes
1. Configure Endpoint (`https://sgp.cloud.appwrite.io/v1`), Project ID, Database ID, and `reports` Table ID in `utils/appwrite.js`.
2. Enable **Document Security** on the `reports` table (`Any: Read`, `Users: Create`) so per-document owner/admin permissions are enforced.
3. Add the `admin` label to an admin user in Appwrite Auth to unlock **More -> Review (Admin)**.

## Setup & Run (Windows)

1. Install dependencies:
   ```bat
   npm install
   ```
2. Start Expo:
   ```bat
   npx expo start -c
   ```
3. Open on Android/iOS with **Expo Go** (scan the QR code), or press `w` for **Web**.
