import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { DatePickerField } from "../common/DatePickerField";
import { TithiBadge } from "./TithiBadge";
import { doc } from "../../services/domain/calculations";
import { colors } from "../../theme/colors";

interface DateDocRowProps {
  date: string;
  stockingDate?: string | null;
  farmLocation?: string | null;
  onChangeDate: (newDate: string) => void;
  dateLabel?: string;
}

export function DateDocRow({
  date,
  stockingDate,
  farmLocation,
  onChangeDate,
  dateLabel = "Entry Date",
}: DateDocRowProps) {
  const calculatedDoc = doc(stockingDate ?? date, date);

  return (
    <View style={styles.wrapper}>
      <View style={styles.row}>
        <View style={styles.dateCol}>
          <DatePickerField label={dateLabel} value={date} onChangeDate={onChangeDate} />
        </View>
        <View style={styles.docCol}>
          <Text style={styles.label}>DOC (Auto)</Text>
          <View style={styles.readOnlyBox}>
            <Text style={styles.readOnlyText}>{calculatedDoc} days</Text>
          </View>
        </View>
      </View>
      <View style={styles.metaRow}>
        {stockingDate ? (
          <Text style={styles.hint}>Stocked: {stockingDate}</Text>
        ) : null}
        <TithiBadge date={date} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: 0,
  },
  row: {
    flexDirection: "row",
    gap: 12,
    alignItems: "flex-start",
  },
  dateCol: {
    flex: 1.4,
  },
  docCol: {
    flex: 1,
  },
  label: {
    fontSize: 12,
    fontWeight: "500",
    color: colors.text,
    marginBottom: 6,
  },
  readOnlyBox: {
    height: 46,
    backgroundColor: colors.secondary,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    justifyContent: "center",
  },
  readOnlyText: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.text,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
    marginTop: -2,
  },
  hint: {
    fontSize: 11,
    color: colors.textMuted,
  },
});
