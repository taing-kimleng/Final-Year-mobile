import React, { useEffect } from "react";
import { View, StyleSheet } from "react-native";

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
  useEffect(() => {
    function handleMessage(event) {
      if (
        event.origin !== "null" &&
        event.origin !== window.location.origin
      ) {
        return;
      }

      const msg = event.data;
      if (!msg || typeof msg !== "object" || typeof msg.type !== "string") {
        return;
      }

      if (msg.type === "selectReport" && onSelectReport) {
        if (typeof msg.id !== "string") {
          return;
        }
        const found = reports.find(item => item.id === msg.id);
        if (found) {
          onSelectReport(found);
        }
      }

      if (msg.type === "pickLocation" && onPickLocation) {
        if (
          typeof msg.lat !== "number" ||
          typeof msg.lng !== "number" ||
          !isFinite(msg.lat) ||
          !isFinite(msg.lng) ||
          msg.lat < -90 ||
          msg.lat > 90 ||
          msg.lng < -180 ||
          msg.lng > 180
        ) {
          return;
        }
        onPickLocation({
          latitude: msg.lat,
          longitude: msg.lng
        });
      }
    }

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [reports, onSelectReport, onPickLocation]);

  const markersData = JSON.stringify(
    reports.map(item => ({
      id: String(item.id),
      category: String(item.category || ""),
      location: String(item.location || ""),
      lat: item.latitude,
      lng: item.longitude,
      color: categoryColors[item.category] || "#2563EB"
    }))
  ).replace(/</g, "\\u003c");

  const routesData = JSON.stringify(
    routes.map((route, index) => ({
      selected: index === selectedRouteIndex,
      mode: route.mode || travelMode,
      points: route.coordinates.map(p => [p.latitude, p.longitude])
    }))
  ).replace(/</g, "\\u003c");

  const busLinesData = JSON.stringify(
    busLines.map(bus => ({
      line: String(bus.line || ""),
      name: String(bus.name || ""),
      color: bus.color || "#7C3AED",
      points: bus.stops.map(s => [s.latitude, s.longitude])
    }))
  ).replace(/</g, "\\u003c");

  const busData = busTrip
    ? JSON.stringify({
        line: String(busTrip.line || ""),
        color: busTrip.color || "#7C3AED",
        boardStop: String(busTrip.boardStop || ""),
        exitStop: String(busTrip.exitStop || ""),
        boardPoint: busTrip.boardCoords || busTrip.coordinates[1],
        exitPoint:
          busTrip.exitCoords ||
          busTrip.coordinates[busTrip.coordinates.length - 2]
      }).replace(/</g, "\\u003c")
    : "null";

  const destData = destination
    ? JSON.stringify({
        lat: destination.latitude,
        lng: destination.longitude,
        name: String(destination.name || "Destination")
      }).replace(/</g, "\\u003c")
    : "null";

  const userData = userLocation
    ? JSON.stringify({
        lat: userLocation.latitude,
        lng: userLocation.longitude
      })
    : "null";

  const pinData = selectedPin
    ? JSON.stringify({
        lat: selectedPin.latitude,
        lng: selectedPin.longitude
      })
    : "null";

  const zoomLevel = selectedPin || userLocation ? 15 : 13;

  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <link
          rel="stylesheet"
          href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"
        />
        <style>
          html, body, #map {
            margin: 0;
            padding: 0;
            width: 100%;
            height: 100%;
            font-family: sans-serif;
          }
          .mode-badge {
            background: white;
            border: 2px solid #2563EB;
            border-radius: 16px;
            padding: 3px 8px;
            font-size: 13px;
            font-weight: bold;
            color: #172033;
            white-space: nowrap;
            box-shadow: 0 2px 6px rgba(0,0,0,0.25);
          }
          .bus-badge {
            background: #7C3AED;
            border: 2px solid white;
            color: white;
          }
        </style>
      </head>
      <body>
        <div id="map"></div>
        <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
        <script>
          function toTextNode(str) {
            var span = document.createElement("span");
            span.textContent = String(str || "");
            return span;
          }

          var map = L.map("map", {
            zoomControl: ${interactive ? "true" : "false"},
            dragging: ${interactive ? "true" : "false"},
            scrollWheelZoom: ${interactive ? "true" : "false"}
          }).setView([${region.latitude}, ${region.longitude}], ${zoomLevel});

          L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
            attribution: "&copy; OpenStreetMap"
          }).addTo(map);

          var busLines = ${busLinesData};
          busLines.forEach(function (bus) {
            var poly = L.polyline(bus.points, {
              color: bus.color,
              weight: 4,
              opacity: 0.75
            }).addTo(map);
            poly.bindTooltip(toTextNode(bus.line + ": " + bus.name));
          });

          var routes = ${routesData};
          var activeLayer = null;
          var activeRoute = null;

          routes.forEach(function (route) {
            if (!route.selected) {
              L.polyline(route.points, {
                color: "#94A3B8",
                weight: 4,
                opacity: 0.7
              }).addTo(map);
            } else {
              activeRoute = route;
            }
          });

          var userLoc = ${userData};
          var isTripActive = ${tripActive ? "true" : "false"};

          if (activeRoute) {
            var busColor = ${
              busTrip && busTrip.color
                ? JSON.stringify(String(busTrip.color)).replace(/</g, "\\u003c")
                : '"#7C3AED"'
            };
            var lineColor = activeRoute.mode === "walk"
              ? "#0D9488"
              : activeRoute.mode === "bus"
              ? busColor
              : "#2563EB";

            var lineOptions = {
              color: lineColor,
              weight: 6,
              opacity: 0.9
            };
            if (activeRoute.mode === "walk") {
              lineOptions.dashArray = "8, 8";
            }

            activeLayer = L.polyline(activeRoute.points, lineOptions).addTo(map);
            map.fitBounds(activeLayer.getBounds(), { padding: [36, 36] });

            if (activeRoute.points.length > 0 && activeRoute.mode !== "bus") {
              var startPt = (isTripActive && userLoc)
                ? [userLoc.lat, userLoc.lng]
                : activeRoute.points[0];

              var badgeEl = document.createElement("div");
              badgeEl.className = activeRoute.mode === "walk"
                ? "mode-badge walk-badge"
                : "mode-badge";
              badgeEl.textContent = activeRoute.mode === "walk" ? "🚶 Walk" : "🚗 Drive";

              L.marker(startPt, {
                icon: L.divIcon({
                  className: "",
                  html: badgeEl.outerHTML,
                  iconSize: [70, 26],
                  iconAnchor: [35, 13]
                })
              }).addTo(map);
            }
          }

          var busInfo = ${busData};
          if (busInfo) {
            var bPt = (isTripActive && userLoc)
              ? [userLoc.lat, userLoc.lng]
              : [busInfo.boardPoint.latitude, busInfo.boardPoint.longitude];
            var ePt = [busInfo.exitPoint.latitude, busInfo.exitPoint.longitude];

            var busEl = document.createElement("div");
            busEl.className = "mode-badge bus-badge";
            busEl.style.background = busInfo.color;
            busEl.textContent = "🚌 " + busInfo.line;

            L.marker(bPt, {
              icon: L.divIcon({
                className: "",
                html: busEl.outerHTML,
                iconSize: [96, 28],
                iconAnchor: [48, 14]
              })
            }).addTo(map).bindTooltip(toTextNode("Board at " + busInfo.boardStop));

            L.circleMarker(ePt, {
              radius: 8,
              fillColor: busInfo.color,
              color: "#ffffff",
              weight: 2,
              opacity: 1,
              fillOpacity: 1
            }).addTo(map).bindTooltip(toTextNode("Exit at " + busInfo.exitStop));
          }

          var markers = ${markersData};
          markers.forEach(function (item) {
            var circle = L.circleMarker([item.lat, item.lng], {
              radius: 9,
              fillColor: item.color,
              color: "#ffffff",
              weight: 2,
              opacity: 1,
              fillOpacity: 0.9
            }).addTo(map);

            circle.bindTooltip(toTextNode(item.category + " - " + item.location));
            circle.on("click", function () {
              window.parent.postMessage(
                { type: "selectReport", id: item.id },
                "*"
              );
            });
          });

          if (userLoc) {
            L.circleMarker([userLoc.lat, userLoc.lng], {
              radius: 8,
              fillColor: "#2563EB",
              color: "#ffffff",
              weight: 3,
              opacity: 1,
              fillOpacity: 1
            }).addTo(map).bindTooltip(toTextNode("You are here"));
          }

          var dest = ${destData};
          if (dest) {
            L.circleMarker([dest.lat, dest.lng], {
              radius: 10,
              fillColor: "#16A34A",
              color: "#ffffff",
              weight: 3,
              opacity: 1,
              fillOpacity: 1
            }).addTo(map).bindTooltip(toTextNode("Destination: " + dest.name));
          }

          var selectedPin = ${pinData};
          if (selectedPin) {
            L.marker([selectedPin.lat, selectedPin.lng])
              .addTo(map)
              .bindTooltip(toTextNode("Selected Location"));
          }

          if (${onPickLocation ? "true" : "false"}) {
            map.on("click", function (e) {
              window.parent.postMessage(
                {
                  type: "pickLocation",
                  lat: e.latlng.lat,
                  lng: e.latlng.lng
                },
                "*"
              );
            });
          }
        </script>
      </body>
    </html>
  `;

  return (
    <View style={[styles.container, style]}>
      <iframe
        title="KHGuard Map"
        srcDoc={html}
        style={{
          width: "100%",
          height: "100%",
          border: "none"
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: "hidden",
    backgroundColor: "#E2E8F0"
  }
});
