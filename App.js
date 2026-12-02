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
  deleteAppwriteReport,
  recordAppwriteVote
} from "./utils/appwrite";
import HomeScreen from "./screens/HomeScreen";
import ExploreScreen from "./screens/ExploreScreen";
import ReportScreen from "./screens/ReportScreen";
import MyReportsScreen from "./screens/MyReportsScreen";
import MoreScreen from "./screens/MoreScreen";
import AuthScreen from "./screens/AuthScreen";

const STORAGE_KEY = "khguard_reports_v1";
const VOTES_STORAGE_KEY = "khguard_votes_v1";
const PAGE_SIZE = 25;

export default function App() {
  const [screen, setScreen] = useState("Home");
  const [moreSection, setMoreSection] = useState("Bus");
  const [darkMode, setDarkMode] = useState(false);
  const [reports, setReports] = useState(initialReports);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isOffline, setIsOffline] = useState(false);
  const [totalCloudReports, setTotalCloudReports] = useState(0);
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
  const [locationConfirmed, setLocationConfirmed] = useState(false);
  const [locationSource, setLocationSource] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [userVotes, setUserVotes] = useState({});
  const [reportCoords, setReportCoords] = useState({
    latitude: INITIAL_REGION.latitude,
    longitude: INITIAL_REGION.longitude
  });
  const [photoUri, setPhotoUri] = useState(null);

  const [filter, setFilter] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");

  const theme = getTheme(darkMode);
  const isAdmin = isAdminUser(user);

  async function syncPendingList(list, activeUser) {
    if (!activeUser) {
      return list;
    }

    const updated = [];
    for (let i = 0; i < list.length; i++) {
      const item = list[i];
      if (item.syncStatus === "pending" && item.userId === activeUser.$id) {
        try {
          const cloudDoc = await createAppwriteReport(item);
          updated.push({
            ...cloudDoc,
            photoUri: item.photoUri,
            syncStatus: "synced"
          });
        } catch (err) {
          updated.push(item);
        }
      } else {
        updated.push(item);
      }
    }
    return updated;
  }

  async function loadReports() {
    try {
      const currentUser = await getCurrentUser();
      setUser(currentUser);

      const savedVotes = await AsyncStorage.getItem(VOTES_STORAGE_KEY);
      if (savedVotes) {
        setUserVotes(JSON.parse(savedVotes));
      }

      const savedRaw = await AsyncStorage.getItem(STORAGE_KEY);
      const localList = savedRaw ? JSON.parse(savedRaw) : [];

      try {
        const syncedLocal = await syncPendingList(localList, currentUser);
        const { documents: cloudReports, total } = await fetchAppwriteReports(
          0,
          PAGE_SIZE
        );
        setIsOffline(false);
        setTotalCloudReports(total);

        const cloudIds = new Set(cloudReports.map(r => r.id));
        const localOnlyOrPending = syncedLocal.filter(
          item =>
            (item.syncStatus === "pending" ||
              item.syncStatus === "local_only") &&
            !cloudIds.has(item.id)
        );
        setReports([...localOnlyOrPending, ...cloudReports]);
        return;
      } catch (cloudErr) {
        setIsOffline(true);
      }

      if (savedRaw) {
        setReports(localList);
      } else {
        setReports(initialReports);
      }
    } catch (error) {
      setIsOffline(true);
    } finally {
      setIsLoaded(true);
    }
  }

  async function loadMoreReports() {
    const cloudCount = reports.filter(r => r.fromCloud).length;
    if (cloudCount >= totalCloudReports) {
      return;
    }

    try {
      const { documents: nextDocs, total } = await fetchAppwriteReports(
        cloudCount,
        PAGE_SIZE
      );
      setTotalCloudReports(total);
      setReports(prev => {
        const existingIds = new Set(prev.map(r => r.id));
        const uniqueNext = nextDocs.filter(d => !existingIds.has(d.id));
        return [...prev, ...uniqueNext];
      });
    } catch (error) {
      showAlert("Load failed", "Could not load more reports right now.");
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

  function canModifyReport(target) {
    if (!target) {
      return false;
    }
    if (isAdmin) {
      return true;
    }
    if (user) {
      return target.userId === user.$id;
    }
    return target.userId === "guest" && !target.fromCloud;
  }

  async function addReport() {
    if (isSubmitting) {
      return { outcome: "busy" };
    }

    if (!description.trim() || !location.trim()) {
      showAlert(
        "Missing information",
        "Please fill in the description and location."
      );
      return { outcome: "invalid" };
    }

    if (
      !locationConfirmed ||
      !isFinite(reportCoords.latitude) ||
      !isFinite(reportCoords.longitude)
    ) {
      showAlert(
        "Confirm location",
        "Please select a search result, use GPS, or tap the map to confirm exact coordinates."
      );
      return { outcome: "invalid" };
    }

    setIsSubmitting(true);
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
      createdAt: Date.now(),
      syncStatus: user ? "pending" : "local_only"
    };

    let savedReport = draftReport;
    let outcome = user ? "local_pending" : "local_only";
    let cloudErrorMessage = "";

    if (user) {
      try {
        const cloudDoc = await createAppwriteReport(draftReport);
        savedReport = { ...cloudDoc, photoUri, syncStatus: "synced" };
        outcome = "cloud_saved";
      } catch (error) {
        cloudErrorMessage =
          error && error.message ? error.message : "Cloud service unreachable.";
      }
    }

    const nextReports = [savedReport, ...reports];
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(nextReports));
    } catch (storageError) {
      setIsSubmitting(false);
      showAlert(
        "Save failed",
        "Could not save your report to device storage or cloud. Your form text was kept."
      );
      return { outcome: "failed" };
    }

    setReports(nextReports);
    pushAlert("New " + category + " reported at " + location.trim() + ".");
    setDescription("");
    setLocation("");
    setLocationConfirmed(false);
    setLocationSource(null);
    setCategory("Pothole");
    setSeverity("Medium");
    setPhotoUri(null);
    setReportCoords({
      latitude: INITIAL_REGION.latitude,
      longitude: INITIAL_REGION.longitude
    });
    setIsSubmitting(false);
    setScreen("My Reports");

    if (outcome === "local_pending") {
      showAlert(
        "Saved locally (Pending Sync)",
        "Could not reach server (" +
          cloudErrorMessage +
          "). Saved on your device for now."
      );
    } else if (outcome === "local_only") {
      showAlert(
        "Saved locally",
        "Report saved on this device as Guest. Sign in to submit reports."
      );
    }

    return { outcome };
  }

  function deleteReport(id) {
    const target = reports.find(item => item.id === id);
    if (!canModifyReport(target)) {
      showAlert("Permission denied", "You can only delete your own reports.");
      return;
    }

    async function performDelete() {
      const previousReports = reports;
      setReports(reports.filter(item => item.id !== id));

      if (user && target && target.fromCloud) {
        try {
          await deleteAppwriteReport(id);
        } catch (error) {
          setReports(previousReports);
          showAlert(
            "Delete failed",
            error && error.message
              ? error.message
              : "Could not delete report from Appwrite."
          );
        }
      }
    }

    if (Platform.OS === "web") {
      if (window.confirm("Are you sure you want to delete this report?")) {
        performDelete();
      }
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

  async function setReportStatus(id, nextStatus) {
    const target = reports.find(item => item.id === id);
    if (!canModifyReport(target)) {
      showAlert(
        "Permission denied",
        "Only the report owner or an Admin can update this status."
      );
      return;
    }

    const previousReports = reports;
    setReports(
      reports.map(item =>
        item.id === id ? { ...item, status: nextStatus } : item
      )
    );

    if (user && target && target.fromCloud) {
      try {
        await updateAppwriteReport(id, { status: nextStatus });
      } catch (error) {
        setReports(previousReports);
        showAlert(
          "Update failed",
          error && error.message
            ? error.message
            : "Could not update status in Appwrite."
        );
        return;
      }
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

  async function verifyReport(id, type) {
    const target = reports.find(item => item.id === id);
    if (!target) {
      return;
    }

    const voterKey = user ? user.$id : "guest";
    const voteRecordKey = id + "_" + voterKey;
    const prevVote = userVotes[voteRecordKey];

    if (prevVote === type) {
      showAlert(
        "Already voted",
        "You already voted '" +
          (type === "stillThere" ? "Still There" : "Fixed") +
          "' on this report."
      );
      return;
    }

    let nextStill = target.stillThereCount || 0;
    let nextFixed = target.fixedCount || 0;

    if (prevVote === "stillThere") {
      nextStill = Math.max(0, nextStill - 1);
    } else if (prevVote === "fixed") {
      nextFixed = Math.max(0, nextFixed - 1);
    }

    if (type === "stillThere") {
      nextStill += 1;
    } else {
      nextFixed += 1;
    }

    const nextStatus = nextFixed > nextStill ? "Resolved" : "Reported";
    const previousReports = reports;
    const previousVotes = userVotes;

    const updatedList = reports.map(item =>
      item.id === id
        ? {
            ...item,
            stillThereCount: nextStill,
            fixedCount: nextFixed,
            status: nextStatus
          }
        : item
    );
    const nextVotes = { ...userVotes, [voteRecordKey]: type };

    setReports(updatedList);
    setUserVotes(nextVotes);
    setSelected(updatedList.find(item => item.id === id) || null);
    AsyncStorage.setItem(VOTES_STORAGE_KEY, JSON.stringify(nextVotes)).catch(
      () => {}
    );

    if (user && target.fromCloud) {
      try {
        try {
          await recordAppwriteVote(id, user.$id, type);
        } catch (voteTableErr) {
          // Votes table is optional if not yet created in Appwrite console
        }
        await updateAppwriteReport(id, {
          stillThereCount: nextStill,
          fixedCount: nextFixed,
          status: nextStatus
        });
      } catch (error) {
        setReports(previousReports);
        setUserVotes(previousVotes);
        setSelected(target);
        AsyncStorage.setItem(
          VOTES_STORAGE_KEY,
          JSON.stringify(previousVotes)
        ).catch(() => {});
        showAlert(
          "Vote failed",
          error && error.message
            ? error.message
            : "Could not save your vote to Appwrite."
        );
        return;
      }
    }

    if (nextStatus !== target.status) {
      pushAlert(
        target.category +
          " at " +
          target.location +
          " updated to " +
          nextStatus +
          " by community."
      );
    }
  }

  const myReports = reports.filter(item =>
    user ? item.userId === user.$id : item.userId === "guest"
  );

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
            {isOffline
              ? "Offline mode · showing cached data"
              : "Road safety & community reports"}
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
          locationConfirmed={locationConfirmed}
          setLocationConfirmed={setLocationConfirmed}
          locationSource={locationSource}
          setLocationSource={setLocationSource}
          isSubmitting={isSubmitting}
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
          reports={myReports}
          isGuest={!user}
          hasMore={reports.filter(r => r.fromCloud).length < totalCloudReports}
          onLoadMore={loadMoreReports}
          onOpenReport={() => setScreen("Report")}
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
