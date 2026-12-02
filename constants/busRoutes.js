// Based on Phnom Penh City Bus Official App lines and major stops
export const busRoutes = [
  {
    id: "bus-1a",
    line: "Line 1A",
    color: "#16A34A",
    name: "Win-Win Blvd ↔ Veal Sbov",
    hours: "05:30 AM – 08:30 PM",
    interval: "Every 10–15 min",
    stops: [
      { name: "Prek Pnov Bridge (Win-Win Blvd)", latitude: 11.656, longitude: 104.888 },
      { name: "AUPP (American University)", latitude: 11.616, longitude: 104.901 },
      { name: "Russey Keo", latitude: 11.602, longitude: 104.912 },
      { name: "Wat Phnom", latitude: 11.576, longitude: 104.923 },
      { name: "Wing Bank HQ", latitude: 11.556, longitude: 104.922 },
      { name: "Chbar Ampov Market", latitude: 11.531, longitude: 104.939 },
      { name: "Veal Sbov Station", latitude: 11.522, longitude: 104.956 }
    ]
  },
  {
    id: "bus-1b",
    line: "Line 1B",
    color: "#22C55E",
    name: "Veal Sbov ↔ Prince Entertainment Center",
    hours: "05:30 AM – 08:30 PM",
    interval: "Every 15 min",
    stops: [
      { name: "Veal Sbov Station", latitude: 11.522, longitude: 104.956 },
      { name: "Chbar Ampov Market", latitude: 11.531, longitude: 104.939 },
      { name: "Monivong Bridge", latitude: 11.536, longitude: 104.933 },
      { name: "AEON Mall Phnom Penh", latitude: 11.547, longitude: 104.933 },
      { name: "Prince Entertainment Center (Koh Pich)", latitude: 11.553, longitude: 104.941 }
    ]
  },
  {
    id: "bus-2a",
    line: "Line 2A",
    color: "#DC2626",
    name: "Kouch Kanong Roundabout ↔ Prek Samrong",
    hours: "05:30 AM – 08:30 PM",
    interval: "Every 15 min",
    stops: [
      { name: "Kouch Kanong Roundabout", latitude: 11.588, longitude: 104.918 },
      { name: "Night Market", latitude: 11.572, longitude: 104.929 },
      { name: "Independence Monument", latitude: 11.556, longitude: 104.928 },
      { name: "Chak Angre Leu", latitude: 11.519, longitude: 104.932 },
      { name: "Prek Samrong Bridge", latitude: 11.472, longitude: 104.946 }
    ]
  },
  {
    id: "bus-3",
    line: "Line 3",
    color: "#2563EB",
    name: "Russey Keo Garden ↔ Borey Santepheap 2",
    hours: "05:30 AM – 08:30 PM",
    interval: "Every 12–15 min",
    stops: [
      { name: "Russey Keo Garden", latitude: 11.594, longitude: 104.916 },
      { name: "Central Market", latitude: 11.569, longitude: 104.921 },
      { name: "Russian Boulevard", latitude: 11.565, longitude: 104.901 },
      { name: "RUPP (Royal University)", latitude: 11.568, longitude: 104.89 },
      { name: "Phnom Penh Airport", latitude: 11.551, longitude: 104.847 },
      { name: "Borey Santepheap 2", latitude: 11.524, longitude: 104.821 }
    ]
  },
  {
    id: "bus-4a",
    line: "Line 4A",
    color: "#EC4899",
    name: "Russey Keo Garden ↔ Borey Santepheap 2 (South)",
    hours: "05:30 AM – 08:30 PM",
    interval: "Every 15 min",
    stops: [
      { name: "Russey Keo Garden", latitude: 11.594, longitude: 104.916 },
      { name: "Wat Phnom", latitude: 11.576, longitude: 104.923 },
      { name: "Olympic Stadium", latitude: 11.558, longitude: 104.912 },
      { name: "Steung Meanchey", latitude: 11.542, longitude: 104.896 },
      { name: "Chom Chao", latitude: 11.528, longitude: 104.848 },
      { name: "Borey Santepheap 2", latitude: 11.524, longitude: 104.821 }
    ]
  },
  {
    id: "bus-5",
    line: "Line 5",
    color: "#0EA5E9",
    name: "Russey Keo Garden Loop",
    hours: "05:30 AM – 08:30 PM",
    interval: "Every 15–20 min",
    stops: [
      { name: "Russey Keo Garden", latitude: 11.594, longitude: 104.916 },
      { name: "Aeon Mall Sen Sok", latitude: 11.599, longitude: 104.885 },
      { name: "Camko City", latitude: 11.588, longitude: 104.893 },
      { name: "Toul Kork Antenna", latitude: 11.579, longitude: 104.896 },
      { name: "Central Market", latitude: 11.569, longitude: 104.921 }
    ]
  },
  {
    id: "bus-6",
    line: "Line 6",
    color: "#7F1D1D",
    name: "Win-Win Blvd ↔ Kouch Kanong Roundabout",
    hours: "06:00 AM – 08:00 PM",
    interval: "Every 15–20 min",
    stops: [
      { name: "Win-Win Boulevard", latitude: 11.656, longitude: 104.888 },
      { name: "Prek Leap", latitude: 11.635, longitude: 104.921 },
      { name: "Chroy Changvar", latitude: 11.585, longitude: 104.931 },
      { name: "Kouch Kanong Roundabout", latitude: 11.588, longitude: 104.918 }
    ]
  },
  {
    id: "bus-7",
    line: "Line 7",
    color: "#7C3AED",
    name: "Win-Win Blvd ↔ Veal Sbov (Outer Ring)",
    hours: "05:30 AM – 08:00 PM",
    interval: "Every 20 min",
    stops: [
      { name: "Win-Win Boulevard", latitude: 11.656, longitude: 104.888 },
      { name: "Kilometer 6", latitude: 11.612, longitude: 104.909 },
      { name: "Street 271", latitude: 11.548, longitude: 104.921 },
      { name: "Russian Market", latitude: 11.541, longitude: 104.914 },
      { name: "Veal Sbov Station", latitude: 11.522, longitude: 104.956 }
    ]
  },
  {
    id: "bus-8",
    line: "Line 8",
    color: "#EAB308",
    name: "Street 2004 ↔ Russey Keo Garden",
    hours: "05:30 AM – 08:30 PM",
    interval: "Every 15 min",
    stops: [
      { name: "Street 2004 Station", latitude: 11.551, longitude: 104.876 },
      { name: "Teuk Thla", latitude: 11.561, longitude: 104.885 },
      { name: "RUPP (Royal University)", latitude: 11.568, longitude: 104.89 },
      { name: "Toul Kork", latitude: 11.576, longitude: 104.899 },
      { name: "Russey Keo Garden", latitude: 11.594, longitude: 104.916 }
    ]
  },
  {
    id: "bus-11a",
    line: "Line 11A",
    color: "#F97316",
    name: "Pong Teuk ↔ Olympic National Stadium",
    hours: "05:30 AM – 08:30 PM",
    interval: "Every 15–20 min",
    stops: [
      { name: "Pong Teuk Station", latitude: 11.486, longitude: 104.835 },
      { name: "Prey Sar", latitude: 11.503, longitude: 104.862 },
      { name: "Steung Meanchey", latitude: 11.542, longitude: 104.896 },
      { name: "Olympic National Stadium", latitude: 11.558, longitude: 104.912 }
    ]
  }
];
