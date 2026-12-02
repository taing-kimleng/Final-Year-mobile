import React from "react";
import { View, Text, TouchableOpacity, Image, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import {
  BLUE,
  categoryColors,
  getStatusStyle,
  getSeverityStyle,
  formatTimeAgo,
  getTheme
} from "../constants/hazards";

export default function ReportCard({
  report,
  theme = getTheme(false),
  onPress,
  onDelete,
  onStatus
}) {
  const statusStyle = getStatusStyle(report.status);
  const severityStyle = getSeverityStyle(report.severity || "Medium");
  const dotColor = categoryColors[report.category] || BLUE;

  return (
    <TouchableOpacity
      style={[
        styles.card,
        {
          backgroundColor: theme.card,
          borderColor: theme.border
        }
      ]}
      accessibilityRole="button"
      accessibilityLabel={report.category + " at " + report.location}
      onPress={onPress}
    >
      <View style={styles.cardTop}>
        <View style={styles.categoryRow}>
          <View
            style={[
              styles.categoryDot,
              {
                backgroundColor: dotColor
              }
            ]}
          />
          <Text style={[styles.cardCategory, { color: theme.text }]}>
            {report.category}
          </Text>
        </View>

        <View style={styles.badgesRow}>
          <Text
            style={[
              styles.badge,
              {
                backgroundColor: severityStyle.backgroundColor,
                color: severityStyle.color
              }
            ]}
          >
            {report.severity || "Medium"}
          </Text>

          <Text
            style={[
              styles.badge,
              {
                backgroundColor: statusStyle.backgroundColor,
                color: statusStyle.color
              }
            ]}
          >
            {report.status}
          </Text>
        </View>
      </View>

      {report.photoUri ? (
        <Image source={{ uri: report.photoUri }} style={styles.cardImage} />
      ) : null}

      <Text style={[styles.cardDescription, { color: theme.subText }]}>
        {report.description}
      </Text>

      <View style={styles.metaRow}>
        <Ionicons name="location-outline" size={13} color={theme.subText} />
        <Text style={[styles.cardLocation, { color: theme.subText }]}>
          {report.location} · {formatTimeAgo(report.createdAt)}
        </Text>
      </View>

      <Text style={[styles.verifySummary, { color: theme.subText }]}>
        {report.stillThereCount || 0} still there · {report.fixedCount || 0}{" "}
        fixed
        {report.syncStatus === "pending"
          ? " · Pending Sync"
          : report.syncStatus === "local_only"
          ? " · Local Only"
          : ""}
      </Text>

      {onDelete && (
        <View style={styles.cardActions}>
          <TouchableOpacity onPress={onStatus} style={styles.smallButton}>
            <Text style={styles.smallButtonText}>Update Status</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={onDelete} style={styles.deleteButton}>
            <Text style={styles.deleteText}>Delete</Text>
          </TouchableOpacity>
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 14,
    padding: 15,
    marginBottom: 12,
    borderWidth: 1
  },

  cardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center"
  },

  categoryRow: {
    flexDirection: "row",
    alignItems: "center",
    flexShrink: 1
  },

  categoryDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 8
  },

  cardCategory: {
    fontWeight: "bold",
    fontSize: 15
  },

  badgesRow: {
    flexDirection: "row",
    gap: 6
  },

  badge: {
    fontSize: 11,
    fontWeight: "600",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    overflow: "hidden"
  },

  cardImage: {
    width: "100%",
    height: 140,
    borderRadius: 10,
    marginTop: 10
  },

  cardDescription: {
    marginTop: 10
  },

  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 10
  },

  cardLocation: {
    fontSize: 12
  },

  verifySummary: {
    fontSize: 11,
    marginTop: 6
  },

  cardActions: {
    flexDirection: "row",
    marginTop: 14,
    gap: 10
  },

  smallButton: {
    backgroundColor: "#EFF6FF",
    padding: 10,
    borderRadius: 8
  },

  smallButtonText: {
    color: BLUE,
    fontSize: 12,
    fontWeight: "600"
  },

  deleteButton: {
    backgroundColor: "#FEF2F2",
    padding: 10,
    borderRadius: 8
  },

  deleteText: {
    color: "#DC2626",
    fontSize: 12,
    fontWeight: "600"
  }
});
