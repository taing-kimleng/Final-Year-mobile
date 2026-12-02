import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Alert,
  Image,
  Platform,
  StatusBar
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";
import {
  BLUE,
  INITIAL_REGION,
  initialReports,
  getStatusStyle,
  getSeverityStyle,
  formatTimeAgo,
  getTheme
} from "./constants/hazards";
import { showAlert } from "./utils/alert";
import {
  getCurrentUser,
  signOut,
  isAdminUser,
  fetchAppwriteReports,
  createAppwriteReport,
  updateAppwriteReport,
  deleteAppwriteReport
} from "./utils/appwrite";
import HomeScreen from "./screens/HomeScreen";
import ExploreScreen from "./screens/ExploreScreen";
import ReportScreen from "./screens/ReportScreen";
import MyReportsScreen from "./screens/MyReportsScreen";
import MoreScreen from "./screens/MoreScreen";
import AuthScreen from "./screens/AuthScreen";

const STORAGE_KEY = "khguard_reports_v1";

export default function App() {
  const [screen, setScreen] = useState("Home");
  const [moreSection, setMoreSection] = useState("Bus");
  const [darkMode, setDarkMode] = useState(false);
  const [reports, setReports] = useState(initialReports);
  const [isLoaded, setIsLoaded] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [selected, setSelected] = useState(null);
  const [user, setUser] = useState(null);
  const [showAuth, setShowAuth] = useState(false);
  const [alerts, setAlerts] = useState([
    {
      id: "a1",
      message: "Flood reported on Street 271 is Under Review.",
      time: "Today"
    }
  ]);

  const [category, setCategory] = useState("Pothole");
  const [severity, setSeverity] = useState("Medium");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [reportCoords, setReportCoords] = useState({
    latitude: INITIAL_REGION.latitude,
    longitude: INITIAL_REGION.longitude
  });
  const [photoUri, setPhotoUri] = useState(null);

  const [filter, setFilter] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");

  const theme = getTheme(darkMode);
  const isAdmin = isAdminUser(user);

  async function loadReports() {
    try {
      const currentUser = await getCurrentUser();
      setUser(currentUser);

      try {
        const cloudReports = await fetchAppwriteReports();
        if (cloudReports && cloudReports.length > 0) {
          setReports(cloudReports);
          return;
        }
      } catch (cloudErr) {
        // Fall back to AsyncStorage if Appwrite is unreachable
      }

      const saved = await AsyncStorage.getItem(STORAGE_KEY);
      if (saved) {
        setReports(JSON.parse(saved));
      } else {
        setReports(prev => [...prev]);
      }
    } catch (error) {
      // Keep current state
    } finally {
      setIsLoaded(true);
    }
  }

  useEffect(() => {
    loadReports();
  }, []);

  async function handleRefresh() {
    setRefreshing(true);
    await loadReports();
    setRefreshing(false);
  }

  useEffect(() => {
    if (!isLoaded) {
      return;
    }

    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(reports)).catch(() => {});
  }, [reports, isLoaded]);

  function pushAlert(message) {
    setAlerts(prev => [
      {
        id: Date.now().toString(),
        message,
        time: new Date().toLocaleTimeString()
      },
      ...prev
    ]);
  }

  async function handleAccountPress() {
    if (!user) {
      setShowAuth(true);
      return;
    }

    const roleLabel = isAdmin ? "Admin" : "Commuter";
    if (Platform.OS === "web") {
      if (window.confirm("Signed in as " + (user.name || user.email) + " (" + roleLabel + "). Sign out?")) {
        await signOut();
        setUser(null);
      }
      return;
    }

    Alert.alert(
      user.name || user.email,
      "Role: " + roleLabel,
      [
        { text: "Cancel" },
        {
          text: "Sign Out",
          style: "destructive",
          onPress: async () => {
            await signOut();
            setUser(null);
          }
        }
      ]
    );
  }

  async function addReport() {
    if (!description.trim() || !location.trim()) {
      showAlert(
        "Missing information",
        "Please fill in the description and location."
      );
      return;
    }

    const draftReport = {
      id: Date.now().toString(),
      category,
      severity,
      description: description.trim(),
      location: location.trim(),
      latitude: reportCoords.latitude,
      longitude: reportCoords.longitude,
      photoUri,
      status: "Reported",
      stillThereCount: 0,
      fixedCount: 0,
      userId: user ? user.$id : "guest",
      createdAt: Date.now()
    };

    let savedReport = draftReport;
    if (user) {
      try {
        const cloudDoc = await createAppwriteReport(draftReport);
        savedReport = { ...cloudDoc, photoUri };
      } catch (error) {
        // Keep local draft if cloud save fails
      }
    }

    setReports([savedReport, ...reports]);
    pushAlert("New " + category + " reported at " + location.trim() + ".");
    setDescription("");
    setLocation("");
    setCategory("Pothole");
    setSeverity("Medium");
    setPhotoUri(null);
    setReportCoords({
      latitude: INITIAL_REGION.latitude,
      longitude: INITIAL_REGION.longitude
    });
    setScreen("My Reports");

    showAlert(
      "Success",
      user
        ? "Report saved to Appwrite!"
        : "Report saved locally. Sign in to sync with Appwrite."
    );
  }

  function deleteReport(id) {
    const target = reports.find(item => item.id === id);

    function performDelete() {
      setReports(reports.filter(item => item.id !== id));
      if (user && target && target.fromCloud) {
        deleteAppwriteReport(id).catch(() => {});
      }
    }

    if (Platform.OS === "web") {
      performDelete();
      return;
    }

    Alert.alert(
      "Delete report?",
      "Are you sure you want to delete this report?",
      [
        { text: "Cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: performDelete
        }
      ]
    );
  }

  function setReportStatus(id, nextStatus) {
    const target = reports.find(item => item.id === id);
    setReports(
      reports.map(item =>
        item.id === id ? { ...item, status: nextStatus } : item
      )
    );
    if (user && target && target.fromCloud) {
      updateAppwriteReport(id, { status: nextStatus }).catch(() => {});
    }
    if (target) {
      pushAlert(
        target.category + " at " + target.location + " marked " + nextStatus + "."
      );
    }
  }

  function updateStatus(id) {
    const target = reports.find(item => item.id === id);
    if (!target) {
      return;
    }
    const nextStatus =
      target.status === "Reported" ? "Under Review" : "Resolved";
    setReportStatus(id, nextStatus);
  }

  function verifyReport(id, type) {
    const updatedList = reports.map(item => {
      if (item.id !== id) {
        return item;
      }

      const nextStill =
        type === "stillThere"
          ? (item.stillThereCount || 0) + 1
          : item.stillThereCount || 0;
      const nextFixed =
        type === "fixed"
          ? (item.fixedCount || 0) + 1
          : item.fixedCount || 0;

      const nextStatus = nextFixed > nextStill ? "Resolved" : "Reported";

      if (nextStatus !== item.status) {
        pushAlert(
          item.category +
            " at " +
            item.location +
            " updated to " +
            nextStatus +
            " by community."
        );
      }

      if (user && item.fromCloud) {
        updateAppwriteReport(id, {
          stillThereCount: nextStill,
          fixedCount: nextFixed,
          status: nextStatus
        }).catch(() => {});
      }

      return {
        ...item,
        stillThereCount: nextStill,
        fixedCount: nextFixed,
        status: nextStatus
      };
    });

    setReports(updatedList);
    const updatedSelected = updatedList.find(item => item.id === id);
    if (updatedSelected) {
      setSelected(updatedSelected);
    }
  }

  const visibleReports = reports.filter(item => {
    const matchesCategory = filter === "All" || item.category === filter;
    const query = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !query ||
      item.category.toLowerCase().includes(query) ||
      item.location.toLowerCase().includes(query) ||
      item.description.toLowerCase().includes(query);

    return matchesCategory && matchesSearch;
  });

  const navItems = [
    { key: "Home", icon: "home-outline", activeIcon: "home" },
    { key: "Explore", icon: "map-outline", activeIcon: "map" },
    { key: "Report", icon: "add-circle-outline", activeIcon: "add-circle" },
    {
      key: "My Reports",
      icon: "document-text-outline",
      activeIcon: "document-text"
    },
    { key: "More", icon: "grid-outline", activeIcon: "grid" }
  ];

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]}>
      <View
        style={[
          styles.header,
          {
            backgroundColor: theme.card,
            borderColor: theme.border
          }
        ]}
      >
        <View>
          <Text style={[styles.logo, { color: theme.text }]}>
            KH<Text style={styles.logoAccent}>Guard</Text>
          </Text>

          <Text style={[styles.headerSub, { color: theme.subText }]}>
            Road safety & community reports
          </Text>
        </View>

        <View style={styles.headerActions}>
          <TouchableOpacity
            style={[
              styles.rolePill,
              {
                backgroundColor: user ? theme.softBlue : theme.bg,
                borderColor: theme.border
              }
            ]}
            onPress={handleAccountPress}
          >
            <Ionicons
              name={user ? "person" : "person-outline"}
              size={14}
              color={user ? theme.softBlueText : theme.subText}
            />
            <Text
              style={[
                styles.rolePillText,
                { color: user ? theme.softBlueText : theme.text }
              ]}
            >
              {user ? (isAdmin ? "Admin" : "Commuter") : "Sign In"}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.themeButton,
              {
                backgroundColor: theme.bg,
                borderColor: theme.border
              }
            ]}
            onPress={() => setDarkMode(!darkMode)}
          >
            <Ionicons
              name={darkMode ? "sunny" : "moon"}
              size={18}
              color={darkMode ? "#FACC15" : "#475569"}
            />
          </TouchableOpacity>
        </View>
      </View>

      {screen === "Home" && (
        <HomeScreen
          reports={reports}
          visibleReports={visibleReports}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          onOpenReport={() => setScreen("Report")}
          onOpenExplore={() => setScreen("Explore")}
          onOpenMyReports={() => setScreen("My Reports")}
          onSelectReport={setSelected}
          refreshing={refreshing}
          onRefresh={handleRefresh}
          theme={theme}
        />
      )}

      {screen === "Explore" && (
        <ExploreScreen
          allReports={reports}
          visibleReports={visibleReports}
          filter={filter}
          setFilter={setFilter}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          onSelectReport={setSelected}
          onOpenReport={() => setScreen("Report")}
          theme={theme}
        />
      )}

      {screen === "Report" && (
        <ReportScreen
          category={category}
          setCategory={setCategory}
          severity={severity}
          setSeverity={setSeverity}
          location={location}
          setLocation={setLocation}
          description={description}
          setDescription={setDescription}
          coords={reportCoords}
          setCoords={setReportCoords}
          photoUri={photoUri}
          setPhotoUri={setPhotoUri}
          onSubmit={addReport}
          theme={theme}
        />
      )}

      {screen === "My Reports" && (
        <MyReportsScreen
          reports={reports}
          onSelectReport={setSelected}
          onDeleteReport={deleteReport}
          onUpdateStatus={updateStatus}
          refreshing={refreshing}
          onRefresh={handleRefresh}
          theme={theme}
        />
      )}

      {screen === "More" && (
        <MoreScreen
          key={moreSection + "-" + isAdmin}
          reports={reports}
          alerts={alerts}
          initialSection={moreSection}
          isAdmin={isAdmin}
          onSetStatus={setReportStatus}
          onSelectReport={setSelected}
          refreshing={refreshing}
          onRefresh={handleRefresh}
          theme={theme}
        />
      )}

      {selected && (
        <View style={styles.overlay}>
          <View style={[styles.modal, { backgroundColor: theme.card }]}>
            <Text style={[styles.modalTitle, { color: theme.text }]}>
              {selected.category}
            </Text>

            <View style={styles.modalBadgesRow}>
              <Text
                style={[
                  styles.modalBadge,
                  {
                    backgroundColor: getSeverityStyle(
                      selected.severity || "Medium"
                    ).backgroundColor,
                    color: getSeverityStyle(selected.severity || "Medium").color
                  }
                ]}
              >
                {selected.severity || "Medium"} Severity
              </Text>

              <Text
                style={[
                  styles.modalBadge,
                  {
                    backgroundColor: getStatusStyle(selected.status)
                      .backgroundColor,
                    color: getStatusStyle(selected.status).color
                  }
                ]}
              >
                {selected.status}
              </Text>
            </View>

            {selected.photoUri ? (
              <Image
                source={{ uri: selected.photoUri }}
                style={styles.modalImage}
              />
            ) : null}

            <Text style={[styles.detailText, { color: theme.subText }]}>
              {selected.description}
            </Text>

            <Text style={[styles.detailText, { color: theme.subText }]}>
              📍 {selected.location} · {formatTimeAgo(selected.createdAt)}
            </Text>

            <Text style={[styles.verifyHeading, { color: theme.text }]}>
              Is this issue still on the road?
            </Text>

            <View style={styles.verifyRow}>
              <TouchableOpacity
                style={styles.verifyButton}
                onPress={() => verifyReport(selected.id, "stillThere")}
              >
                <Text style={styles.verifyText}>
                  Yes, Still There ({selected.stillThereCount || 0})
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.fixedButton}
                onPress={() => verifyReport(selected.id, "fixed")}
              >
                <Text style={styles.fixedText}>
                  No, It's Fixed ({selected.fixedCount || 0})
                </Text>
              </TouchableOpacity>
            </View>

            <Text style={[styles.verifyHint, { color: theme.subText }]}>
              Status updates automatically based on whichever has more votes.
            </Text>

            <TouchableOpacity
              style={styles.primaryButton}
              onPress={() => setSelected(null)}
            >
              <Text style={styles.primaryText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {showAuth && (
        <AuthScreen
          theme={theme}
          onClose={() => setShowAuth(false)}
          onAuthSuccess={loggedInUser => {
            setUser(loggedInUser);
            setShowAuth(false);
            loadReports();
          }}
        />
      )}

      <View
        style={[
          styles.nav,
          {
            backgroundColor: theme.card,
            borderColor: theme.border
          }
        ]}
      >
        {navItems.map(item => {
          const isActive = screen === item.key;
          return (
            <TouchableOpacity
              key={item.key}
              style={styles.navItem}
              onPress={() => {
                setSelected(null);
                setScreen(item.key);
              }}
            >
              <Ionicons
                name={isActive ? item.activeIcon : item.icon}
                size={21}
                color={isActive ? BLUE : theme.subText}
              />

              <Text
                style={[
                  styles.navLabel,
                  { color: theme.subText },
                  isActive && styles.navActive
                ]}
              >
                {item.key}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: Platform.OS === "android" ? StatusBar.currentHeight || 0 : 0
  },

  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
    borderBottomWidth: 1
  },

  logo: {
    fontSize: 25,
    fontWeight: "bold"
  },

  logoAccent: {
    color: BLUE
  },

  headerSub: {
    fontSize: 12,
    marginTop: 2
  },

  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8
  },

  rolePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 18,
    borderWidth: 1
  },

  rolePillText: {
    fontSize: 12,
    fontWeight: "600"
  },

  themeButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center"
  },

  overlay: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "#0008",
    justifyContent: "center",
    padding: 20
  },

  modal: {
    padding: 20,
    borderRadius: 18
  },

  modalTitle: {
    fontSize: 23,
    fontWeight: "bold"
  },

  modalBadgesRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 8
  },

  modalBadge: {
    fontSize: 12,
    fontWeight: "600",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    overflow: "hidden"
  },

  modalImage: {
    width: "100%",
    height: 170,
    borderRadius: 12,
    marginTop: 14
  },

  detailText: {
    marginTop: 15
  },

  verifyHeading: {
    fontSize: 12,
    fontWeight: "bold",
    marginTop: 18,
    marginBottom: 8
  },

  verifyHint: {
    fontSize: 11,
    marginTop: 8
  },

  verifyRow: {
    flexDirection: "row",
    gap: 10
  },

  verifyButton: {
    flex: 1,
    backgroundColor: "#FEF3C7",
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: "center"
  },

  verifyText: {
    color: "#B45309",
    fontSize: 12,
    fontWeight: "600"
  },

  fixedButton: {
    flex: 1,
    backgroundColor: "#DCFCE7",
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: "center"
  },

  fixedText: {
    color: "#15803D",
    fontSize: 12,
    fontWeight: "600"
  },

  primaryButton: {
    backgroundColor: BLUE,
    padding: 16,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 20
  },

  primaryText: {
    color: "white",
    fontWeight: "bold"
  },

  nav: {
    flexDirection: "row",
    borderTopWidth: 1,
    paddingVertical: 8
  },

  navItem: {
    flex: 1,
    alignItems: "center"
  },

  navLabel: {
    fontSize: 11,
    marginTop: 3
  },

  navActive: {
    color: BLUE,
    fontWeight: "bold"
  }
});
