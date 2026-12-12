import React from "react";
import { View, Text, StyleSheet } from "react-native";
import type { Configuration } from "../../services/domain/types";
import { NumberInput } from "../common/NumberInput";
import { colors } from "../../theme/colors";
import { formatTimingLabel } from "../../shared";

interface TimingInputGridProps {
  timings: Configuration[];
  quantities: Record<string, number>;
  onChangeQuantity: (timingId: string, val: number) => void;
  unit?: string;
}

export function TimingInputGrid({
  timings,
  quantities,
  onChangeQuantity,
  unit = "kg",
}: TimingInputGridProps) {
  if (!timings.length) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyText}>No feeding schedules assigned to this pond.</Text>
      </View>
    );
  }

  return (
    <View style={styles.grid}>
      {timings.map((t) => {
        const timeLabel = formatTimingLabel(t.name, t.time);
        const currentVal = quantities[t.id] ?? 0;

        return (
          <View key={t.id} style={styles.gridItem}>
            <NumberInput
              label={timeLabel}
              value={currentVal}
              unit={unit}
              placeholder="0.00"
              onChangeValue={(val) => onChangeQuantity(t.id, val)}
            />
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    gap: 2,
    marginBottom: 8,
  },
  gridItem: {
    width: "100%",
  },
  emptyContainer: {
    padding: 18,
    backgroundColor: colors.secondary,
    borderRadius: 8,
    alignItems: "center",
    marginVertical: 12,
  },
  emptyText: {
    fontSize: 13,
    color: colors.textMuted,
  },
});
