export const BLUE = "#2563EB";

export const categories = [
  "Pothole",
  "Flood",
  "Accident",
  "Road Closure",
  "Construction",
  "Broken Streetlight",
  "Blocked Drainage",
  "Overflowing Waste",
  "Other"
];

export const severities = ["Low", "Medium", "High"];

export const categoryColors = {
  Pothole: "#EA580C",
  Flood: "#0284C7",
  Accident: "#DC2626",
  "Road Closure": "#9333EA",
  Construction: "#CA8A04",
  "Broken Streetlight": "#475569",
  "Blocked Drainage": "#0D9488",
  "Overflowing Waste": "#16A34A",
  Other: "#64748B"
};

export const quickDescriptions = {
  Pothole: ["Deep pothole in lane", "Multiple potholes on road"],
  Flood: ["Flooded — hard for motorbikes", "Deep standing water"],
  Accident: ["Traffic blocked by accident", "Minor collision, drive slow"],
  "Road Closure": ["Road fully closed", "One lane blocked"],
  Construction: ["Road work ahead", "Uneven gravel surface"],
  "Broken Streetlight": ["Very dark at night", "Streetlights out on block"],
  "Blocked Drainage": ["Drain overflowing onto road", "Trash blocking drain"],
  "Overflowing Waste": ["Garbage blocking sidewalk", "Overflowing bin"],
  Other: ["Road hazard ahead", "Drive with caution"]
};

export function getTheme(darkMode) {
  if (darkMode) {
    return {
      dark: true,
      bg: "#0F172A",
      card: "#1E293B",
      border: "#334155",
      text: "#F8FAFC",
      subText: "#94A3B8",
      inputBg: "#1E293B",
      softBlue: "#1E3A8A",
      softBlueText: "#93C5FD"
    };
  }
  return {
    dark: false,
    bg: "#F8FAFC",
    card: "#FFFFFF",
    border: "#E2E8F0",
    text: "#172033",
    subText: "#64748B",
    inputBg: "#FFFFFF",
    softBlue: "#EFF6FF",
    softBlueText: BLUE
  };
}

export function getStatusStyle(status) {
  if (status === "Resolved") {
    return { backgroundColor: "#DCFCE7", color: "#15803D" };
  }
  if (status === "Under Review") {
    return { backgroundColor: "#DBEAFE", color: "#1D4ED8" };
  }
  return { backgroundColor: "#FEF3C7", color: "#B45309" };
}

export function getSeverityStyle(severity) {
  if (severity === "High") {
    return { backgroundColor: "#FEE2E2", color: "#DC2626" };
  }
  if (severity === "Low") {
    return { backgroundColor: "#F1F5F9", color: "#475569" };
  }
  return { backgroundColor: "#FFEDD5", color: "#C2410C" };
}

export function formatTimeAgo(timestamp) {
  if (!timestamp) {
    return "Earlier";
  }
  const diffMin = Math.floor((Date.now() - timestamp) / 60000);
  if (diffMin < 1) {
    return "Just now";
  }
  if (diffMin < 60) {
    return diffMin + "m ago";
  }
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) {
    return diffHr + "h ago";
  }
  return Math.floor(diffHr / 24) + "d ago";
}

export const INITIAL_REGION = {
  latitude: 11.5564,
  longitude: 104.9282,
  latitudeDelta: 0.045,
  longitudeDelta: 0.045
};

const now = Date.now();

export const initialReports = [
  {
    id: "1",
    category: "Pothole",
    severity: "Medium",
    description: "Large pothole on the road.",
    location: "Russian Boulevard",
    latitude: 11.562,
    longitude: 104.916,
    status: "Reported",
    stillThereCount: 2,
    fixedCount: 0,
    createdAt: now - 45 * 60000
  },
  {
    id: "2",
    category: "Flood",
    severity: "High",
    description: "Water covering part of the road.",
    location: "Street 271",
    latitude: 11.548,
    longitude: 104.921,
    status: "Under Review",
    stillThereCount: 1,
    fixedCount: 0,
    createdAt: now - 3 * 3600000
  },
  {
    id: "3",
    category: "Broken Streetlight",
    severity: "Low",
    description: "Streetlight is not working.",
    location: "Street 310",
    latitude: 11.555,
    longitude: 104.934,
    status: "Resolved",
    stillThereCount: 0,
    fixedCount: 3,
    createdAt: now - 26 * 3600000
  },
  {
    id: "4",
    category: "Road Closure",
    severity: "High",
    description: "Road closed due to construction.",
    location: "Monivong Boulevard",
    latitude: 11.568,
    longitude: 104.928,
    status: "Reported",
    stillThereCount: 1,
    fixedCount: 0,
    createdAt: now - 15 * 60000
  }
];
