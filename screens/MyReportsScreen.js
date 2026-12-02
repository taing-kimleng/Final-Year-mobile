import React from "react";
import { Text, ScrollView, RefreshControl, StyleSheet } from "react-native";
import ReportCard from "../components/ReportCard";
import { BLUE, getTheme } from "../constants/hazards";

export default function MyReportsScreen({
  reports,
  onSelectReport,
  onDeleteReport,
  onUpdateStatus,
  refreshing = false,
  onRefresh,
  theme = getTheme(false)
}) {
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
        {reports.length} reports in the app
      </Text>

      {reports.length === 0 ? (
        <Text style={[styles.emptyText, { color: theme.subText }]}>
          You have no reports yet.
        </Text>
      ) : (
        reports.map(item => (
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
    marginBottom: 14
  },

  emptyText: {
    fontSize: 13
  }
});
