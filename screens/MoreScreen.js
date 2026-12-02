import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  RefreshControl,
  StyleSheet,
  ActivityIndicator
} from "react-native";
import { BLUE, INITIAL_REGION, getTheme } from "../constants/hazards";
import { busRoutes } from "../constants/busRoutes";
import { getDistanceMeters } from "../utils/routing";
import { getCurrentLocationOrDefault } from "../utils/location";

export default function MoreScreen({
  reports,
  alerts,
  initialSection = "Bus",
  isAdmin = false,
  onSetStatus,
  onSelectReport,
  refreshing = false,
  onRefresh,
  theme = getTheme(false)
}) {
  const [section, setSection] = useState(
    initialSection === "Review" && !isAdmin ? "Bus" : initialSection
  );
  const [expandedBusId, setExpandedBusId] = useState("bus-1");
  const [statusFilter, setStatusFilter] = useState("All");
  const [nearbyHazards, setNearbyHazards] = useState(null);
  const [checkingNearby, setCheckingNearby] = useState(false);

  async function checkNearbyHazards() {
    setCheckingNearby(true);
    try {
      const gpsResult = await getCurrentLocationOrDefault(INITIAL_REGION);
      const current = gpsResult.coords;

      const active = reports.filter(item => item.status !== "Resolved");
      const nearby = active
        .map(item => ({
          ...item,
          distanceMeters: Math.round(
            getDistanceMeters(
              current.latitude,
              current.longitude,
              item.latitude,
              item.longitude
            )
          )
        }))
        .filter(item => item.distanceMeters <= 1500)
        .sort((a, b) => a.distanceMeters - b.distanceMeters);

      setNearbyHazards(nearby);
    } finally {
      setCheckingNearby(false);
    }
  }

  function getBusHazards(bus) {
    const active = reports.filter(item => item.status !== "Resolved");
    return active.filter(hazard =>
      bus.stops.some(
        stop =>
          getDistanceMeters(
            hazard.latitude,
            hazard.longitude,
            stop.latitude,
            stop.longitude
          ) <= 350
      )
    );
  }

  const reviewReports =
    statusFilter === "All"
      ? reports
      : reports.filter(item => item.status === statusFilter);

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.tabRow,
          {
            backgroundColor: theme.card,
            borderColor: theme.border
          }
        ]}
      >
        {[
          { key: "Bus", label: "Bus Routes" },
          { key: "Alerts", label: "Alerts" },
          ...(isAdmin ? [{ key: "Review", label: "Review (Admin)" }] : [])
        ].map(tab => (
          <TouchableOpacity
            key={tab.key}
            style={[
              styles.subTab,
              { backgroundColor: theme.bg },
              section === tab.key && styles.subTabActive
            ]}
            onPress={() => setSection(tab.key)}
          >
            <Text
              style={[
                styles.subTabText,
                { color: theme.subText },
                section === tab.key && styles.subTabTextActive
              ]}
            >
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView
        contentContainerStyle={styles.padding}
        refreshControl={
          onRefresh ? (
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={BLUE}
              colors={[BLUE]}
            />
          ) : undefined
        }
      >
        {section === "Bus" && (
          <View>
            <Text style={[styles.title, { color: theme.text }]}>
              Public Bus Routes
            </Text>
            <Text style={[styles.subtitle, { color: theme.subText }]}>
              Explore bus lines, stops, and nearby road hazards
            </Text>

            {busRoutes.map(bus => {
              const isOpen = expandedBusId === bus.id;
              const busHazards = getBusHazards(bus);

              return (
                <TouchableOpacity
                  key={bus.id}
                  style={[
                    styles.card,
                    {
                      backgroundColor: theme.card,
                      borderColor: theme.border
                    }
                  ]}
                  onPress={() => setExpandedBusId(isOpen ? null : bus.id)}
                >
                  <View style={styles.rowBetween}>
                    <Text
                      style={[
                        styles.busBadge,
                        {
                          backgroundColor: bus.color || BLUE,
                          color: "white"
                        }
                      ]}
                    >
                      {bus.line}
                    </Text>
                    <Text
                      style={
                        busHazards.length > 0
                          ? styles.warnText
                          : styles.clearText
                      }
                    >
                      {busHazards.length > 0
                        ? "⚠️ " + busHazards.length + " hazard(s) near stops"
                        : "✓ Stops clear"}
                    </Text>
                  </View>

                  <Text style={[styles.cardTitle, { color: theme.text }]}>
                    {bus.name}
                  </Text>
                  <Text style={[styles.metaText, { color: theme.subText }]}>
                    {bus.hours} · {bus.interval}
                  </Text>

                  {isOpen && (
                    <View
                      style={[
                        styles.stopsBox,
                        { borderColor: theme.border }
                      ]}
                    >
                      <Text
                        style={[styles.stopsHeading, { color: theme.text }]}
                      >
                        Stops:
                      </Text>
                      {bus.stops.map((stop, idx) => (
                        <Text
                          key={stop.name}
                          style={[styles.stopItem, { color: theme.subText }]}
                        >
                          {idx + 1}. {stop.name}
                        </Text>
                      ))}
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {section === "Alerts" && (
          <View>
            <Text style={[styles.title, { color: theme.text }]}>
              Session Alerts & Nearby Check
            </Text>
            <Text style={[styles.subtitle, { color: theme.subText }]}>
              Check hazards near you (session-only activity log)
            </Text>

            <TouchableOpacity
              style={styles.primaryButton}
              onPress={checkNearbyHazards}
            >
              {checkingNearby ? (
                <ActivityIndicator size="small" color="white" />
              ) : (
                <Text style={styles.primaryText}>
                  Check Nearby Hazards (within 1.5 km)
                </Text>
              )}
            </TouchableOpacity>

            {nearbyHazards !== null && (
              <View style={styles.nearbyBox}>
                <Text style={[styles.sectionHeading, { color: theme.text }]}>
                  Nearby Active Hazards ({nearbyHazards.length})
                </Text>

                {nearbyHazards.length === 0 ? (
                  <Text style={[styles.metaText, { color: theme.subText }]}>
                    No active hazards reported within 1.5 km.
                  </Text>
                ) : (
                  nearbyHazards.map(item => (
                    <TouchableOpacity
                      key={item.id}
                      style={[
                        styles.alertCard,
                        {
                          backgroundColor: theme.card,
                          borderColor: theme.border
                        }
                      ]}
                      onPress={() => onSelectReport(item)}
                    >
                      <Text style={[styles.cardTitle, { color: theme.text }]}>
                        {item.category} · {item.distanceMeters}m away
                      </Text>
                      <Text style={[styles.metaText, { color: theme.subText }]}>
                        {item.location}
                      </Text>
                    </TouchableOpacity>
                  ))
                )}
              </View>
            )}

            <Text style={[styles.sectionHeading, { color: theme.text }]}>
              Recent Activity
            </Text>

            {alerts.length === 0 ? (
              <Text style={[styles.metaText, { color: theme.subText }]}>
                No status alerts yet.
              </Text>
            ) : (
              alerts.map(alert => (
                <View
                  key={alert.id}
                  style={[
                    styles.alertCard,
                    {
                      backgroundColor: theme.card,
                      borderColor: theme.border
                    }
                  ]}
                >
                  <Text style={[styles.alertMessage, { color: theme.text }]}>
                    {alert.message}
                  </Text>
                  <Text style={[styles.metaText, { color: theme.subText }]}>
                    {alert.time}
                  </Text>
                </View>
              ))
            )}
          </View>
        )}

        {section === "Review" && (
          <View>
            <Text style={[styles.title, { color: theme.text }]}>
              Review Dashboard
            </Text>
            <Text style={[styles.subtitle, { color: theme.subText }]}>
              Review incoming reports and update their status
            </Text>

            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {["All", "Reported", "Under Review", "Resolved"].map(status => (
                <TouchableOpacity
                  key={status}
                  style={[
                    styles.filterPill,
                    {
                      backgroundColor: theme.card,
                      borderColor: theme.border
                    },
                    statusFilter === status && styles.filterPillActive
                  ]}
                  onPress={() => setStatusFilter(status)}
                >
                  <Text
                    style={[
                      styles.filterText,
                      { color: theme.subText },
                      statusFilter === status && styles.filterTextActive
                    ]}
                  >
                    {status}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            {reviewReports.map(item => (
              <View
                key={item.id}
                style={[
                  styles.card,
                  {
                    backgroundColor: theme.card,
                    borderColor: theme.border
                  }
                ]}
              >
                <View style={styles.rowBetween}>
                  <Text style={[styles.cardTitle, { color: theme.text }]}>
                    {item.category}
                  </Text>
                  <Text style={styles.statusLabel}>{item.status}</Text>
                </View>

                <Text style={[styles.metaText, { color: theme.subText }]}>
                  📍 {item.location}
                </Text>
                <Text style={[styles.descText, { color: theme.subText }]}>
                  {item.description}
                </Text>

                <View style={styles.reviewActions}>
                  <TouchableOpacity
                    style={styles.reviewButton}
                    onPress={() => onSetStatus(item.id, "Under Review")}
                  >
                    <Text style={styles.reviewButtonText}>Under Review</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.resolveButton}
                    onPress={() => onSetStatus(item.id, "Resolved")}
                  >
                    <Text style={styles.resolveButtonText}>
                      Mark Resolved
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1
  },

  tabRow: {
    flexDirection: "row",
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
    borderBottomWidth: 1
  },

  subTab: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    alignItems: "center"
  },

  subTabActive: {
    backgroundColor: BLUE
  },

  subTabText: {
    fontSize: 12,
    fontWeight: "600"
  },

  subTabTextActive: {
    color: "white"
  },

  padding: {
    padding: 16
  },

  title: {
    fontSize: 22,
    fontWeight: "bold"
  },

  subtitle: {
    marginTop: 4,
    marginBottom: 16
  },

  card: {
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1
  },

  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center"
  },

  busBadge: {
    backgroundColor: "#EFF6FF",
    color: BLUE,
    fontWeight: "bold",
    fontSize: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    overflow: "hidden"
  },

  warnText: {
    fontSize: 11,
    color: "#B45309",
    fontWeight: "600"
  },

  clearText: {
    fontSize: 11,
    color: "#15803D",
    fontWeight: "600"
  },

  cardTitle: {
    fontSize: 15,
    fontWeight: "bold",
    marginTop: 8
  },

  metaText: {
    fontSize: 12,
    marginTop: 4
  },

  descText: {
    fontSize: 13,
    marginTop: 8
  },

  stopsBox: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1
  },

  stopsHeading: {
    fontSize: 12,
    fontWeight: "bold",
    marginBottom: 4
  },

  stopItem: {
    fontSize: 12,
    marginTop: 2
  },

  primaryButton: {
    backgroundColor: BLUE,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    marginBottom: 16
  },

  primaryText: {
    color: "white",
    fontWeight: "bold",
    fontSize: 13
  },

  nearbyBox: {
    marginBottom: 16
  },

  sectionHeading: {
    fontSize: 15,
    fontWeight: "bold",
    marginBottom: 10
  },

  alertCard: {
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1
  },

  alertMessage: {
    fontSize: 13,
    fontWeight: "500"
  },

  filterPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    marginRight: 8,
    marginBottom: 14
  },

  filterPillActive: {
    backgroundColor: BLUE,
    borderColor: BLUE
  },

  filterText: {
    fontSize: 12
  },

  filterTextActive: {
    color: "white"
  },

  statusLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: BLUE
  },

  reviewActions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 12
  },

  reviewButton: {
    flex: 1,
    backgroundColor: "#EFF6FF",
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: "center"
  },

  reviewButtonText: {
    color: BLUE,
    fontSize: 12,
    fontWeight: "600"
  },

  resolveButton: {
    flex: 1,
    backgroundColor: "#DCFCE7",
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: "center"
  },

  resolveButtonText: {
    color: "#15803D",
    fontSize: 12,
    fontWeight: "600"
  }
});
