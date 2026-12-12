import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet } from "react-native";
import {
  getCachedPanchangForDate,
  getPanchangForDate,
  type MobilePanchangResult,
} from "../../services/domain/tithi";
import { colors } from "../../theme/colors";

interface TithiBadgeProps {
  date: string;
}

/**
 * Compact Tamil Panchang badge shown beside the date only when the Chennai
 * sunrise Tithi is அஷ்டமி (Ashtami), நவமி (Navami), அமாவாசை (Amavasai), or பௌர்ணமி (Pournami).
 */
export function TithiBadge({ date }: TithiBadgeProps) {
  const [result, setResult] = useState<MobilePanchangResult | null>(() =>
    getCachedPanchangForDate(date),
  );

  useEffect(() => {
    let cancelled = false;
    const cached = getCachedPanchangForDate(date);
    setResult(cached);
    if (cached) return;

    getPanchangForDate(date).then((res) => {
      if (!cancelled) {
        setResult(res);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [date]);

  if (!result || !result.available || !result.showBadge || !result.badgeLabel) {
    return null;
  }

  return (
    <View
      style={styles.badge}
      accessibilityLabel={`Panchang tithi: ${result.englishLabel ?? result.badgeLabel}`}
    >
      <Text style={styles.text} numberOfLines={1}>
        {result.badgeLabel}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    backgroundColor: colors.warningSoft,
    borderWidth: 1,
    borderColor: "#FDE68A",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    alignSelf: "flex-start",
  },
  text: {
    fontSize: 11,
    fontWeight: "600",
    color: colors.warning,
  },
});
