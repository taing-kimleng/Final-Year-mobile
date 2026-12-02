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

KHGuard is a cross-platform mobile application built with React Native and Expo. It allows residents to report road hazards with photos and exact map locations, view reported issues on an interactive city map, sign in with user or admin roles, and plan Drive, Walk, or Bus trips while checking for hazards along each route.

---

## 3. Implemented MVP & Nice-to-Have Features

### Core MVP Features
1. **Issue Reporting (`Report` Tab):**
   * Supports 9 hazard categories, 3 severity levels (`Low`, `Medium`, `High`), and quick description chips.
   * Users can set the location by typing (with a live dropdown menu), tapping **Use My Current GPS Location**, or tapping directly on the map.
   * Users can attach a photo from their gallery or camera.
2. **Interactive Hazard Map (`Home` & `Explore` Tabs):**
   * Shows color-coded markers, category filters, text search, pull-to-refresh, and a **My Location** button.
   * Tapping a marker opens the issue details, photo, timestamp, and **Yes, Still There / No, It's Fixed** community verification buttons (status updates automatically to `Resolved` when `Fixed` votes exceed `Still There` votes, or stays `Reported` otherwise).
3. **Destination Search & Route Display (`Explore` Tab):**
   * Custom **Start location** (with GPS button) and **Destination** dropdown searches for **Drive**, **Walk**, and **Bus** modes.
   * **Start Trip** mode tracks live GPS movement, shows turn-by-turn steps, and includes an optional **Open Google Maps** button.
4. **Hazard-Aware Route Planning:**
   * Checks unresolved hazards within 150m of Drive/Walk routes (250m for Bus) so users can compare alternative routes and tap warnings to inspect nearby hazards.

### Nice-to-Have Features
* **Public Bus Routes:** Displays 10 Phnom Penh City Bus lines (`1A`, `1B`, `2A`, `3`, `4A`, `5`, `6`, `7`, `8`, `11A`) on the map in their line colors, with major stops and road-following paths (static demo data, not live bus GPS).
* **Nearby Hazard & Status Alerts (`More -> Alerts`):** Checks active hazards within 1.5 km of the user's GPS and records status updates.
* **Role-Based Review Dashboard (`More -> Review (Admin)`):** Uses Appwrite user labels (`admin`) so only admin accounts see the Review Dashboard to filter and update report statuses.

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
* **Cross-Platform Maps:** Uses `HazardMap.native.js` (`react-native-maps`) on Android/iOS and `HazardMap.web.js` (Leaflet + OpenStreetMap) on Web.
* **Backend & Storage:** Connected to **Appwrite** (`utils/appwrite.js`, `screens/AuthScreen.js`) for Email/Password authentication, `admin` vs. `commuter` role checks, and cloud database CRUD (`reports` table), with `@react-native-async-storage/async-storage` as an offline local fallback.
* **Device & Web APIs:** `expo-location` (GPS and live trip tracking), `expo-image-picker` (photos), OpenStreetMap Nominatim (place search), and OSRM (routing).

---

## 6. Challenges & Solutions

1. **`react-native-maps` Crashing on Web:**
   * *Challenge:* Importing `react-native-maps` on Web caused a `codegenNativeComponent` error.
   * *Solution:* Split the map into `HazardMap.native.js` and `HazardMap.web.js` so each platform loads a compatible map component.
2. **Tracking Fixes Without City Authority Integration:**
   * *Challenge:* Local authorities are not connected to the app to confirm repairs.
   * *Solution:* Added **Yes, Still There / No, It's Fixed** community verification buttons (resolving an issue when `Fixed` votes exceed `Still There` votes) plus an admin-only **Review Dashboard** using Appwrite user labels.
3. **No Open Live Bus API for Phnom Penh:**
   * *Challenge:* Public Phnom Penh City Bus GTFS feeds were offline or incomplete.
   * *Solution:* Built a 10-line dataset (`constants/busRoutes.js`) from City Bus line information and used OSRM to draw road-following paths between stops.

---

## 7. Lessons Learned & Future Work

* **Lessons Learned:** Splitting `App.js` into separate `screens/`, `components/`, `constants/`, and `utils/` files made the project easier to maintain and debug. Moving shared GPS, geocoding, Appwrite, and alert logic into `utils/` also prevented duplicate code and Web-specific bugs.
* **Future Work:** Add Appwrite Storage bucket uploads so attached photos sync across all devices in the cloud alongside report details.
