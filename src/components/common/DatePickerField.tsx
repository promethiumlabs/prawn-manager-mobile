import React, { useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet, Platform } from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { Calendar } from "lucide-react-native";
import { colors } from "../../theme/colors";

export interface DatePickerFieldProps {
  label: string;
  dateString?: string;
  value?: string;
  onChangeDate: (newDate: string) => void;
}

function parseLocalDate(dateStr?: string): Date {
  if (!dateStr) return new Date();
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(dateStr);
  if (match) {
    return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  }
  const d = new Date(dateStr);
  return isNaN(d.getTime()) ? new Date() : d;
}

function formatLocalDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function DatePickerField({
  label,
  dateString,
  value,
  onChangeDate,
}: DatePickerFieldProps) {
  const [show, setShow] = useState(false);
  const activeDateString = dateString ?? value ?? "";
  const currentDate = parseLocalDate(activeDateString);

  const handleDateChange = (_event: unknown, selectedDate: Date) => {
    if (Platform.OS === "android") {
      setShow(false);
    }
    if (selectedDate) {
      onChangeDate(formatLocalDate(selectedDate));
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <TouchableOpacity
        activeOpacity={0.7}
        style={styles.field}
        onPress={() => setShow(true)}
      >
        <Calendar size={18} color={colors.primary} />
        <Text style={styles.dateText}>{activeDateString || "Select date"}</Text>
      </TouchableOpacity>

      {show && (
        <DateTimePicker
          value={isNaN(currentDate.getTime()) ? new Date() : currentDate}
          mode="date"
          display={Platform.OS === "ios" ? "inline" : "default"}
          onValueChange={handleDateChange}
          onDismiss={() => setShow(false)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 8,
  },
  label: {
    fontSize: 12,
    fontWeight: "500",
    color: colors.text,
    marginBottom: 6,
  },
  field: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    height: 46,
    gap: 8,
  },
  dateText: {
    fontSize: 14,
    color: colors.text,
    fontWeight: "500",
  },
});
