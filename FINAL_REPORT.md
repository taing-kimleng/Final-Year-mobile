# ICT 304 - Final Project Report

**Project Title:** KHGuard - Road Safety & Community Reports  
**Course:** ICT 304 · Mobile App Cross-platform Development II  
**Student Name:** Taing Kimleng  
**Student ID:** 2024038  
**Date:** December 3, 2026  

---

## 1. Problem Statement & Target Users

Residents in Phnom Penh currently lack one central app to report road and infrastructure problems such as potholes, flooding, broken streetlights, blocked drains, overflowing waste, road closures, construction, and accidents. Because these issues are not visible before traveling, commuters often run into unsafe roads, traffic delays, and flooded streets.

**Target Users:**
* Motorbike riders and car drivers
* Pedestrians and university students
* Daily commuters and public bus riders
* Urban residents

---

## 2. Proposed Solution

KHGuard is a cross-platform mobile application built with React Native and Expo. It allows residents to report road hazards with photos and user-confirmed map coordinates, view reported issues on an interactive city map, sign in with commuter or admin roles, and plan Drive or static Bus trips while checking for hazards along each route.

---

## 3. Implemented MVP & Nice-to-Have Features

### Core MVP Features
1. **Issue Reporting (`Report` Tab):**
   * Supports 9 hazard categories, 3 severity levels (`Low`, `Medium`, `High`), quick description chips, and a 500-character counter.
   * Requires confirmed coordinates selected via explicit place search (OpenStreetMap Nominatim), **Use My Current GPS Location**, or tapping directly on the map.
   * Supports attaching a photo from gallery or camera (saved locally on the device).
2. **Interactive Hazard Map (`Home` & `Explore` Tabs):**
   * Shows color-coded markers, category filters, text search, pull-to-refresh, and a **My Location** button.
   * Tapping a marker opens the issue details, timestamp, and **Yes, Still There / No, It's Fixed** community verification buttons (1 active vote per user; status updates to `Resolved` when `Fixed` votes exceed `Still There` votes).
3. **Destination Search & Route Display (`Explore` Tab):**
   * Custom **Start location** (with Search and GPS buttons) and **Destination** search for **Drive** (OSRM), **Walk** (OpenStreetMap `routed-foot` pedestrian routing), and **Bus** modes.
   * **Start Trip** mode tracks live GPS movement, shows turn-by-turn steps, and includes an optional **Open Google Maps** button.
4. **Hazard-Aware Route Planning:**
   * Checks unresolved hazards within 150m of Drive routes (and 250m of final Bus road geometry) so users can compare alternative routes and tap warnings to inspect nearby hazards.

### Nice-to-Have Features
* **Public Bus Routes:** Displays 10 static Phnom Penh City Bus lines (`1A`, `1B`, `2A`, `3`, `4A`, `5`, `6`, `7`, `8`, `11A`) on the map in their line colors, with major stops and estimated OSRM road paths (not live bus GPS).
* **Session Alerts & Nearby Check (`More -> Alerts`):** Checks active hazards within 1.5 km of the user's GPS and logs session-only activity updates.
* **Role-Based Review Dashboard (`More -> Review (Admin)`):** Uses Appwrite user labels (`admin`) so admin accounts see the Review Dashboard to filter and update report statuses.

---

## 4. Application Screenshots

> *Before exporting to PDF, replace each placeholder below with your screenshots:*

1. **Home Screen:** `[Insert Home Screenshot Here]`
2. **Explore Screen (Map & Route Planning):** `[Insert Explore Screenshot Here]`
3. **Report Screen (GPS, Map Pin & Photo):** `[Insert Report Screenshot Here]`
4. **My Reports & More (Verification, Login & Bus Routes):** `[Insert My Reports / More Screenshot Here]`

---

## 5. Technical Overview

* **Framework:** React Native (`0.88.1`) with Expo SDK 58 in JavaScript.
* **Cross-Platform Maps:** Uses `HazardMap.native.js` (`react-native-maps`) on Android/iOS and `HazardMap.web.js` (Leaflet + OpenStreetMap with DOM `textContent` escaping and origin-validated iframe messaging) on Web.
* **Backend & Storage:** Connected to **Appwrite** (`utils/appwrite.js`, `screens/AuthScreen.js`) for Email/Password authentication, `admin` vs. `commuter` role checks, document-level permissions, and paginated cloud CRUD (`reports` table), with `@react-native-async-storage/async-storage` for offline caching and pending-sync drafts.
* **Device & Web APIs:** `expo-location` (GPS and live trip tracking), `expo-image-picker` (local device photos), OpenStreetMap Nominatim (rate-limited explicit place search), and OSRM (driving routes).

---

## 6. Challenges & Solutions

1. **`react-native-maps` Crashing on Web:**
   * *Challenge:* Importing `react-native-maps` on Web caused a `codegenNativeComponent` error.
   * *Solution:* Split the map into `HazardMap.native.js` and `HazardMap.web.js` so each platform loads a compatible map component.
2. **Tracking Fixes Without City Authority Integration:**
   * *Challenge:* Local authorities are not connected to the app to confirm repairs.
   * *Solution:* Added per-user **Yes, Still There / No, It's Fixed** community verification buttons plus an admin-only **Review Dashboard** with Appwrite document permissions.
3. **No Open Live Bus API for Phnom Penh:**
   * *Challenge:* Public Phnom Penh City Bus GTFS feeds were offline or incomplete.
   * *Solution:* Built a 10-line static dataset (`constants/busRoutes.js`) with estimated road paths and clearly labeled it as demonstration data.

---

## 7. Lessons Learned & Future Work

* **Lessons Learned:** Splitting `App.js` into separate `screens/`, `components/`, `constants/`, and `utils/` files made the project easier to maintain and debug. Distinguishing cloud success from offline failures and validating user-confirmed coordinates prevented silent data bugs.
* **Future Work:** Add Appwrite Storage bucket uploads for cross-device photos, a dedicated pedestrian routing provider, and a server-side Appwrite `votes` table.
