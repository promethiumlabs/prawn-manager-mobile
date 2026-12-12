import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { colors } from "../../theme/colors";

interface StatusBadgeProps {
  label: string;
  variant?: "success" | "warning" | "neutral" | "primary" | "info" | "default";
}

export function StatusBadge({ label, variant = "success" }: StatusBadgeProps) {
  const getColors = () => {
    switch (variant) {
      case "warning":
        return { bg: colors.warningSoft, text: colors.warning, dot: colors.warning };
      case "primary":
        return { bg: colors.primaryLight, text: colors.primary, dot: colors.primary };
      case "info":
        return { bg: colors.infoSoft, text: colors.info, dot: colors.info };
      case "neutral":
      case "default":
        return { bg: colors.secondary, text: colors.textMuted, dot: colors.textMuted };
      case "success":
      default:
        return { bg: colors.successSoft, text: colors.success, dot: colors.success };
    }
  };

  const c = getColors();

  return (
    <View style={[styles.badge, { backgroundColor: c.bg }]}>
      <Text style={[styles.dot, { color: c.dot }]}>●</Text>
      <Text style={[styles.text, { color: c.text }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    alignSelf: "flex-start",
    gap: 4,
  },
  dot: {
    fontSize: 9,
  },
  text: {
    fontSize: 11,
    fontWeight: "600",
  },
});
