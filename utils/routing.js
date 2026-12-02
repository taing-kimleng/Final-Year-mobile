// Calculate distance in meters between two GPS coordinates
export function getDistanceMeters(lat1, lon1, lat2, lon2) {
  const R = 6371000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// Find unresolved hazards within maxMeters of a route path
export function findHazardsNearRoute(routeCoords, reports, maxMeters = 150) {
  const activeHazards = reports.filter(item => item.status !== "Resolved");

  return activeHazards.filter(hazard => {
    for (let i = 0; i < routeCoords.length; i++) {
      const point = routeCoords[i];
      const distance = getDistanceMeters(
        hazard.latitude,
        hazard.longitude,
        point.latitude,
        point.longitude
      );
      if (distance <= maxMeters) {
        return true;
      }
    }
    return false;
  });
}

// Format an OSRM maneuver step into a short readable instruction
function formatStep(step) {
  const type = step.maneuver ? step.maneuver.type : "continue";
  const modifier = step.maneuver && step.maneuver.modifier ? step.maneuver.modifier : "";
  const street = step.name ? " onto " + step.name : "";
  const dist = step.distance >= 1000
    ? (step.distance / 1000).toFixed(1) + " km"
    : Math.round(step.distance) + " m";

  if (type === "depart") {
    return "Start" + (step.name ? " on " + step.name : "") + " (" + dist + ")";
  }
  if (type === "arrive") {
    return "Arrive at destination";
  }

  const action = modifier ? type + " " + modifier : type;
  const label = action.charAt(0).toUpperCase() + action.slice(1);
  return label + street + " (" + dist + ")";
}

// Fetch driving or walking routes (including alternatives) from OSRM
export async function fetchRoutesFromOSRM(start, end, mode = "drive") {
  const profile = mode === "walk" ? "foot" : "driving";
  const url =
    "https://router.project-osrm.org/route/v1/" +
    profile +
    "/" +
    start.longitude +
    "," +
    start.latitude +
    ";" +
    end.longitude +
    "," +
    end.latitude +
    "?alternatives=true&overview=full&geometries=geojson&steps=true";

  const response = await fetch(url);
  const data = await response.json();

  if (!data || data.code !== "Ok" || !data.routes) {
    return [];
  }

  return data.routes.map((route, index) => {
    const distanceKmNum = route.distance / 1000;
    // Estimate ~5 km/h walking speed if OSRM returns driving-like duration
    const durationMin =
      mode === "walk"
        ? Math.max(1, Math.round((distanceKmNum / 5) * 60))
        : Math.max(1, Math.round(route.duration / 60));

    const rawSteps =
      route.legs && route.legs[0] && route.legs[0].steps
        ? route.legs[0].steps
        : [];

    return {
      id: "route-" + mode + "-" + index,
      mode,
      durationMin,
      distanceKm: distanceKmNum.toFixed(1),
      steps: rawSteps.map(formatStep),
      coordinates: route.geometry.coordinates.map(pair => ({
        latitude: pair[1],
        longitude: pair[0]
      }))
    };
  });
}

// Match start and destination to the closest Phnom Penh bus line
export function findBestBusTrip(start, end, busRoutes, reports) {
  let best = null;

  busRoutes.forEach(bus => {
    let boardIndex = 0;
    let boardDist = Infinity;
    let exitIndex = 0;
    let exitDist = Infinity;

    bus.stops.forEach((stop, index) => {
      const dStart = getDistanceMeters(
        start.latitude,
        start.longitude,
        stop.latitude,
        stop.longitude
      );
      if (dStart < boardDist) {
        boardDist = dStart;
        boardIndex = index;
      }

      const dEnd = getDistanceMeters(
        end.latitude,
        end.longitude,
        stop.latitude,
        stop.longitude
      );
      if (dEnd < exitDist) {
        exitDist = dEnd;
        exitIndex = index;
      }
    });

    if (boardIndex === exitIndex) {
      return;
    }

    const totalWalkMeters = boardDist + exitDist;
    if (totalWalkMeters > 3500) {
      return;
    }

    const fromIdx = Math.min(boardIndex, exitIndex);
    const toIdx = Math.max(boardIndex, exitIndex);
    const stopSegment = bus.stops.slice(fromIdx, toIdx + 1);
    if (boardIndex > exitIndex) {
      stopSegment.reverse();
    }

    const coordinates = [
      { latitude: start.latitude, longitude: start.longitude },
      ...stopSegment.map(s => ({
        latitude: s.latitude,
        longitude: s.longitude
      })),
      { latitude: end.latitude, longitude: end.longitude }
    ];

    const walkToMin = Math.max(1, Math.round(boardDist / 80));
    const walkFromMin = Math.max(1, Math.round(exitDist / 80));
    const busStopsCount = Math.abs(exitIndex - boardIndex);
    const busRideMin = Math.max(3, busStopsCount * 4);
    const hazards = findHazardsNearRoute(coordinates, reports, 250);

    if (!best || totalWalkMeters < best.totalWalkMeters) {
      best = {
        id: "bus-trip-" + bus.id,
        mode: "bus",
        line: bus.line,
        color: bus.color || "#7C3AED",
        busName: bus.name,
        boardStop: bus.stops[boardIndex].name,
        exitStop: bus.stops[exitIndex].name,
        boardCoords: {
          latitude: bus.stops[boardIndex].latitude,
          longitude: bus.stops[boardIndex].longitude
        },
        exitCoords: {
          latitude: bus.stops[exitIndex].latitude,
          longitude: bus.stops[exitIndex].longitude
        },
        walkToMin,
        walkFromMin,
        busRideMin,
        durationMin: walkToMin + busRideMin + walkFromMin,
        distanceKm: (
          getDistanceMeters(
            start.latitude,
            start.longitude,
            end.latitude,
            end.longitude
          ) / 1000
        ).toFixed(1),
        totalWalkMeters,
        steps: [
          "Walk " + walkToMin + " min to " + bus.stops[boardIndex].name + " stop",
          "Take " + bus.line + " (" + busRideMin + " min)",
          "Exit at " + bus.stops[exitIndex].name + " stop",
          "Walk " + walkFromMin + " min to destination"
        ],
        coordinates,
        hazards
      };
    }
  });

  return best;
}

// Fetch road-following coordinates for a matched bus trip via OSRM
export async function fetchBusRoadRoute(busTrip) {
  try {
    const waypoints = busTrip.coordinates
      .map(p => p.longitude + "," + p.latitude)
      .join(";");
    const url =
      "https://router.project-osrm.org/route/v1/driving/" +
      waypoints +
      "?overview=full&geometries=geojson";
    const response = await fetch(url);
    const data = await response.json();

    if (data && data.code === "Ok" && data.routes && data.routes[0]) {
      return {
        ...busTrip,
        coordinates: data.routes[0].geometry.coordinates.map(pair => ({
          latitude: pair[1],
          longitude: pair[0]
        }))
      };
    }
  } catch (error) {
    // Fall back to stop-to-stop coordinates if OSRM fails
  }
  return busTrip;
}
