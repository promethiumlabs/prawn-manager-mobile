import React from "react";
import { View, Text, TextInput, StyleSheet } from "react-native";
import { colors } from "../../theme/colors";

interface NumberInputProps {
  label: string;
  value: number | string;
  onChangeValue: (val: number) => void;
  placeholder?: string;
  unit?: string;
  readOnly?: boolean;
}

export function NumberInput({
  label,
  value,
  onChangeValue,
  placeholder = "0.00",
  unit,
  readOnly = false,
}: NumberInputProps) {
  const displayValue = value === 0 && !readOnly ? "" : String(value ?? "");

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.inputWrapper, readOnly && styles.readOnlyWrapper]}>
        <TextInput
          style={[styles.input, readOnly && styles.readOnlyText]}
          value={displayValue}
          placeholder={placeholder}
          placeholderTextColor={colors.textMuted}
          keyboardType="decimal-pad"
          editable={!readOnly}
          onChangeText={(text) => {
            // Parse decimal number cleanly
            const sanitized = text.replace(/[^0-9.]/g, "");
            const num = parseFloat(sanitized);
            onChangeValue(isNaN(num) ? 0 : num);
          }}
        />
        {unit && <Text style={styles.unitText}>{unit}</Text>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 12,
  },
  label: {
    fontSize: 12,
    fontWeight: "500",
    color: colors.text,
    marginBottom: 6,
  },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    height: 46,
  },
  readOnlyWrapper: {
    backgroundColor: colors.secondary,
    borderColor: colors.border,
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: colors.text,
    height: "100%",
  },
  readOnlyText: {
    color: colors.textMuted,
    fontWeight: "600",
  },
  unitText: {
    fontSize: 13,
    color: colors.textMuted,
    marginLeft: 6,
  },
});
