import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  StyleSheet
} from "react-native";
import ReportCard from "../components/ReportCard";
import { BLUE, getTheme } from "../constants/hazards";

export default function MyReportsScreen({
  reports,
  isGuest = false,
  hasMore = false,
  onLoadMore,
  onOpenReport,
  onSelectReport,
  onDeleteReport,
  onUpdateStatus,
  refreshing = false,
  onRefresh,
  theme = getTheme(false)
}) {
  const [statusFilter, setStatusFilter] = useState("All");

  const filteredReports =
    statusFilter === "All"
      ? reports
      : reports.filter(item => item.status === statusFilter);

  return (
    <ScrollView
      style={{ backgroundColor: theme.bg }}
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
      <Text style={[styles.title, { color: theme.text }]}>My Reports</Text>

      <Text style={[styles.subtitle, { color: theme.subText }]}>
        {filteredReports.length}{" "}
        {filteredReports.length === 1 ? "report" : "reports"}{" "}
        {isGuest ? "saved on this device (Guest)" : "submitted by your account"}
      </Text>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterRow}
      >
        {["All", "Reported", "Under Review", "Resolved"].map(status => {
          const active = statusFilter === status;
          return (
            <TouchableOpacity
              key={status}
              style={[
                styles.filterPill,
                {
                  backgroundColor: theme.card,
                  borderColor: theme.border
                },
                active && styles.filterPillActive
              ]}
              onPress={() => setStatusFilter(status)}
            >
              <Text
                style={[
                  styles.filterText,
                  { color: theme.subText },
                  active && styles.filterTextActive
                ]}
              >
                {status}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {filteredReports.length === 0 ? (
        <View style={styles.emptyBox}>
          <Text style={[styles.emptyText, { color: theme.subText }]}>
            {reports.length === 0
              ? "You have not submitted any reports yet."
              : "No reports with status '" + statusFilter + "'."}
          </Text>

          {reports.length === 0 && onOpenReport && (
            <TouchableOpacity
              style={styles.emptyActionButton}
              onPress={onOpenReport}
            >
              <Text style={styles.emptyActionText}>+ Report an Issue</Text>
            </TouchableOpacity>
          )}
        </View>
      ) : (
        filteredReports.map(item => (
          <ReportCard
            key={item.id}
            report={item}
            theme={theme}
            onPress={() => onSelectReport(item)}
            onDelete={() => onDeleteReport(item.id)}
            onStatus={() => onUpdateStatus(item.id)}
          />
        ))
      )}

      {hasMore && onLoadMore && (
        <TouchableOpacity style={styles.loadMoreButton} onPress={onLoadMore}>
          <Text style={styles.loadMoreText}>Load More Reports</Text>
        </TouchableOpacity>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  padding: {
    padding: 16
  },

  title: {
    fontSize: 23,
    fontWeight: "bold"
  },

  subtitle: {
    marginTop: 5,
    marginBottom: 12
  },

  filterRow: {
    marginBottom: 14
  },

  filterPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 18,
    borderWidth: 1,
    marginRight: 8
  },

  filterPillActive: {
    backgroundColor: BLUE,
    borderColor: BLUE
  },

  filterText: {
    fontSize: 12,
    fontWeight: "600"
  },

  filterTextActive: {
    color: "white"
  },

  emptyBox: {
    paddingVertical: 20,
    alignItems: "flex-start"
  },

  emptyText: {
    fontSize: 13
  },

  emptyActionButton: {
    marginTop: 12,
    backgroundColor: BLUE,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10
  },

  emptyActionText: {
    color: "white",
    fontWeight: "bold",
    fontSize: 13
  },

  loadMoreButton: {
    marginTop: 8,
    marginBottom: 16,
    backgroundColor: "#EFF6FF",
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center"
  },

  loadMoreText: {
    color: BLUE,
    fontWeight: "600",
    fontSize: 13
  }
});
