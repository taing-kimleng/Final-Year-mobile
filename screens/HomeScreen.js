import React from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  RefreshControl,
  Keyboard,
  StyleSheet
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import HazardMap from "../components/HazardMap";
import {
  BLUE,
  categoryColors,
  INITIAL_REGION,
  getStatusStyle,
  formatTimeAgo,
  getTheme
} from "../constants/hazards";

export default function HomeScreen({
  reports,
  visibleReports,
  searchQuery,
  setSearchQuery,
  onOpenReport,
  onOpenExplore,
  onOpenMyReports,
  onSelectReport,
  refreshing = false,
  onRefresh,
  theme = getTheme(false)
}) {
  const activeCount = reports.filter(r => r.status !== "Resolved").length;
  const reportedCount = reports.filter(r => r.status === "Reported").length;
  const resolvedCount = reports.filter(r => r.status === "Resolved").length;

  return (
    <ScrollView
      style={{ backgroundColor: theme.bg }}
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
      <View style={styles.padding}>
        <View style={styles.searchRow}>
          <View
            style={[
              styles.inputBox,
              {
                backgroundColor: theme.inputBg,
                borderColor: theme.border
              }
            ]}
          >
            <TextInput
              style={[styles.searchInput, { color: theme.text }]}
              placeholder="Search hazards or streets"
              placeholderTextColor={theme.subText}
              value={searchQuery}
              onChangeText={setSearchQuery}
              returnKeyType="search"
              onSubmitEditing={() => Keyboard.dismiss()}
            />

            {searchQuery.length > 0 && (
              <TouchableOpacity
                style={styles.inlineClear}
                onPress={() => {
                  setSearchQuery("");
                  Keyboard.dismiss();
                }}
              >
                <Ionicons name="close" size={18} color={theme.subText} />
              </TouchableOpacity>
            )}
          </View>

          <TouchableOpacity
            style={styles.searchButton}
            onPress={() => Keyboard.dismiss()}
          >
            <Ionicons name="search" size={18} color="white" />
          </TouchableOpacity>
        </View>

        <View style={styles.actionRow}>
          <TouchableOpacity
            style={styles.primaryAction}
            onPress={onOpenReport}
          >
            <Ionicons name="add-circle-outline" size={17} color="white" />
            <Text style={styles.primaryActionText}>Report Hazard</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.secondaryAction,
              {
                backgroundColor: theme.softBlue,
                borderColor: theme.border
              }
            ]}
            onPress={onOpenExplore}
          >
            <Ionicons name="map-outline" size={17} color={theme.softBlueText} />
            <Text
              style={[
                styles.secondaryActionText,
                { color: theme.softBlueText }
              ]}
            >
              Plan Safe Route
            </Text>
          </TouchableOpacity>
        </View>

        <View
          style={[
            styles.summaryBar,
            {
              backgroundColor: theme.card,
              borderColor: theme.border
            }
          ]}
        >
          <View style={styles.summaryItem}>
            <Text style={styles.summaryNumber}>{activeCount}</Text>
            <Text style={[styles.summaryLabel, { color: theme.subText }]}>
              Active
            </Text>
          </View>

          <View
            style={[styles.summaryDivider, { backgroundColor: theme.border }]}
          />

          <View style={styles.summaryItem}>
            <Text style={styles.summaryNumber}>{reportedCount}</Text>
            <Text style={[styles.summaryLabel, { color: theme.subText }]}>
              Reported
            </Text>
          </View>

          <View
            style={[styles.summaryDivider, { backgroundColor: theme.border }]}
          />

          <View style={styles.summaryItem}>
            <Text style={styles.summaryNumber}>{resolvedCount}</Text>
            <Text style={[styles.summaryLabel, { color: theme.subText }]}>
              Fixed
            </Text>
          </View>
        </View>

        <View style={styles.sectionHeaderRow}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>
            Nearby Hazards
          </Text>
          <TouchableOpacity onPress={onOpenExplore}>
            <Text style={styles.sectionLink}>Open Map →</Text>
          </TouchableOpacity>
        </View>

        <View
          style={[styles.previewMapBox, { borderColor: theme.border }]}
        >
          <HazardMap
            style={styles.previewMap}
            region={INITIAL_REGION}
            reports={visibleReports}
            categoryColors={categoryColors}
            interactive={false}
          />
        </View>

        <View style={styles.sectionHeaderRow}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>
            Recent Issues
          </Text>
          <TouchableOpacity onPress={onOpenMyReports}>
            <Text style={styles.sectionLink}>See all →</Text>
          </TouchableOpacity>
        </View>

        {visibleReports.length === 0 ? (
          <Text style={[styles.emptyText, { color: theme.subText }]}>
            No reports match your search.
          </Text>
        ) : (
          <View
            style={[
              styles.recentCard,
              {
                backgroundColor: theme.card,
                borderColor: theme.border
              }
            ]}
          >
            {visibleReports.slice(0, 3).map((item, index) => {
              const statusStyle = getStatusStyle(item.status);
              const dotColor = categoryColors[item.category] || BLUE;

              return (
                <TouchableOpacity
                  key={item.id}
                  style={[
                    styles.recentRow,
                    index > 0 && {
                      borderTopWidth: 1,
                      borderColor: theme.border
                    }
                  ]}
                  onPress={() => onSelectReport(item)}
                >
                  <View style={styles.recentLeft}>
                    <View
                      style={[
                        styles.dot,
                        {
                          backgroundColor: dotColor
                        }
                      ]}
                    />

                    <View style={styles.recentTextBox}>
                      <Text
                        style={[styles.recentTitle, { color: theme.text }]}
                      >
                        {item.category}
                      </Text>
                      <Text
                        style={[
                          styles.recentLocation,
                          { color: theme.subText }
                        ]}
                      >
                        {item.location} · {formatTimeAgo(item.createdAt)}
                      </Text>
                    </View>
                  </View>

                  <Text
                    style={[
                      styles.statusBadge,
                      {
                        backgroundColor: statusStyle.backgroundColor,
                        color: statusStyle.color
                      }
                    ]}
                  >
                    {item.status}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  padding: {
    padding: 16
  },

  searchRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 12
  },

  inputBox: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12
  },

  searchInput: {
    flex: 1,
    paddingVertical: 11,
    fontSize: 14
  },

  inlineClear: {
    paddingLeft: 6,
    paddingVertical: 4
  },

  searchButton: {
    width: 46,
    backgroundColor: BLUE,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center"
  },

  actionRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 12
  },

  primaryAction: {
    flex: 1,
    flexDirection: "row",
    gap: 6,
    backgroundColor: BLUE,
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center"
  },

  primaryActionText: {
    color: "white",
    fontWeight: "bold",
    fontSize: 13
  },

  secondaryAction: {
    flex: 1,
    flexDirection: "row",
    gap: 6,
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1
  },

  secondaryActionText: {
    fontWeight: "bold",
    fontSize: 13
  },

  summaryBar: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 10,
    marginBottom: 16
  },

  summaryItem: {
    flex: 1,
    alignItems: "center"
  },

  summaryNumber: {
    fontSize: 18,
    fontWeight: "bold",
    color: BLUE
  },

  summaryLabel: {
    fontSize: 11,
    marginTop: 2
  },

  summaryDivider: {
    width: 1,
    height: 26
  },

  sectionHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10
  },

  sectionTitle: {
    fontSize: 16,
    fontWeight: "bold"
  },

  sectionLink: {
    fontSize: 12,
    fontWeight: "600",
    color: BLUE
  },

  previewMapBox: {
    borderRadius: 14,
    overflow: "hidden",
    borderWidth: 1,
    marginBottom: 16
  },

  previewMap: {
    height: 165,
    width: "100%"
  },

  recentCard: {
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14
  },

  recentRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 12
  },

  recentLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    marginRight: 10
  },

  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 10
  },

  recentTextBox: {
    flex: 1
  },

  recentTitle: {
    fontSize: 14,
    fontWeight: "bold"
  },

  recentLocation: {
    fontSize: 12,
    marginTop: 2
  },

  statusBadge: {
    fontSize: 11,
    fontWeight: "600",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    overflow: "hidden"
  },

  emptyText: {
    fontSize: 13
  }
});
