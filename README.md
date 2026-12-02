# KHGuard - Road Safety & Community Reports

**Course:** ICT 304 - Mobile App Cross-platform Development II  
**Student:** Taing Kimleng (ID: 2024038)  
**Project Type:** Individual Final Project  

## Project Overview

KHGuard is a React Native (Expo) mobile app for reporting road and infrastructure problems in Phnom Penh. It lets residents report hazards, view them on a city map, sign in with user or admin roles, and check Drive, Walk, or Bus routes with nearby hazard warnings.

### Target Users
* Motorbike riders and car drivers
* Pedestrians and university students
* Daily commuters and bus riders
* Urban residents

## Implemented Features

### Core MVP Features
1. **Issue Reporting (`Report` Tab):**
   * 9 categories (`Pothole`, `Flood`, `Accident`, `Road Closure`, `Construction`, `Broken Streetlight`, `Blocked Drainage`, `Overflowing Waste`, `Other`) and 3 severity levels (`Low`, `Medium`, `High`).
   * Quick description chips for faster input.
   * Three ways to pick a location: live address dropdown (OpenStreetMap Nominatim), current GPS (`expo-location`), or tapping on the map.
   * Optional photo upload from gallery or camera (`expo-image-picker`).
2. **Interactive Hazard Map (`Explore` & `Home` Tabs):**
   * Color-coded markers on Android/iOS (`react-native-maps`) and Web (`Leaflet` + OpenStreetMap).
   * Search bar, category filter pills, color legend, and a **My Location** button.
   * Tapping any marker opens the issue details, photo, timestamp, and **Still There / Fixed** community verification buttons (status updates automatically based on whichever has more votes).
3. **Destination Search & Route Display (`Explore` Tab):**
   * Custom **Start location** (with GPS button) and **Destination** inputs with live dropdown suggestions.
   * **Drive** and **Walk** routes with alternative route comparison and turn-by-turn steps via OSRM.
   * **Start Trip** mode with live GPS tracking, expandable steps list, and an optional **Open Google Maps** button.
4. **Hazard-Aware Route Planning:**
   * Checks unresolved hazards within 150m of Drive/Walk routes (and 250m of Bus routes) and lets users tap warnings to inspect the hazard.

### Nice-to-Have Features & Extras
* **Public Bus Routes (`Explore` Bus Mode & `More -> Bus Routes`):** Displays 10 Phnom Penh City Bus lines (`1A`, `1B`, `2A`, `3`, `4A`, `5`, `6`, `7`, `8`, `11A`) on the map in their line colors, with major stops and OSRM road paths (static demo data, not live bus GPS).
* **Nearby Hazard & Status Alerts (`More -> Alerts`):** Checks active hazards within 1.5 km of the user's GPS and shows recent status updates.
* **Backend Sync, Auth & Roles (Appwrite + AsyncStorage):** Sign in or register via Appwrite (`utils/appwrite.js`, `screens/AuthScreen.js`) to sync reports with the cloud database; users with the `admin` label unlock **More -> Review (Admin)** to manage report statuses, while `AsyncStorage` acts as an offline fallback.
* **Usability Extras:** Pull-down-to-refresh (`RefreshControl`), inline `×` clear buttons, and a Light/Dark mode toggle.

## Technology Stack

* React Native (`0.88.1`) & Expo (`~58.0.26`), JavaScript
* `react-native-maps` (`1.29.11`) on Android/iOS, Leaflet on Web
* `appwrite` (Auth & TablesDB database), `@react-native-async-storage/async-storage`
* `expo-location`, `expo-image-picker`, `@expo/vector-icons`
* OpenStreetMap Nominatim & OSRM

## Project Structure

```text
KHGuard/
├── App.js
├── components/
│   ├── HazardMap.native.js
│   ├── HazardMap.web.js
│   └── ReportCard.js
├── constants/
│   ├── busRoutes.js
│   └── hazards.js
├── screens/
│   ├── AuthScreen.js
│   ├── ExploreScreen.js
│   ├── HomeScreen.js
│   ├── MoreScreen.js
│   ├── MyReportsScreen.js
│   └── ReportScreen.js
└── utils/
    ├── alert.js
    ├── appwrite.js
    ├── location.js
    └── routing.js
```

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
