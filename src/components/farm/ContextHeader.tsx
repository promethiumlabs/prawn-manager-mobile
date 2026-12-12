import React from "react";
import { View, Text, TouchableOpacity, StyleSheet, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LogOut } from "lucide-react-native";
import { useFarmContext } from "../../context/FarmContext";
import { FarmPondPicker } from "./FarmPondPicker";
import { doc } from "../../services/domain/calculations";
import { colors } from "../../theme/colors";

export function ContextHeader() {
  const { farmer, activeFarm, activePond, activeDate, logout } = useFarmContext();

  if (!farmer || !activeFarm || !activePond) return null;

  const firstName = farmer.name.split(" ")[0] ?? farmer.name;
  const currentDoc = doc(activePond.stockingDate, activeDate);

  const handleLogout = () => {
    Alert.alert("Sign Out", "Are you sure you want to sign out?", [
      { text: "Cancel", style: "cancel" },
      { text: "Sign Out", style: "destructive", onPress: () => logout() },
    ]);
  };

  return (
    <View style={styles.headerBackground}>
      <SafeAreaView edges={["top"]} style={styles.safeArea}>
        <View style={styles.topRow}>
          <View>
            <Text style={styles.brandSubtitle}>PRAWN MANAGEMENT</Text>
            <Text style={styles.greeting}>Hello, {firstName}</Text>
          </View>
          <TouchableOpacity
            style={styles.logoutButton}
            onPress={handleLogout}
            accessibilityLabel="Sign out"
          >
            <LogOut size={20} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        <FarmPondPicker />

        <View style={styles.contextMeta}>
          <Text style={styles.metaText}>
            {activeFarm.name} · {activePond.number}
          </Text>
          <View style={styles.docBadge}>
            <Text style={styles.docText}>DOC {currentDoc}</Text>
          </View>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  headerBackground: {
    backgroundColor: colors.primary,
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  safeArea: {
    paddingTop: 8,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  brandSubtitle: {
    fontSize: 10,
    color: "#94A3B8",
    fontWeight: "700",
    letterSpacing: 1,
  },
  greeting: {
    fontSize: 20,
    fontWeight: "600",
    color: "#FFFFFF",
    marginTop: 2,
  },
  logoutButton: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
  },
  contextMeta: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "rgba(255, 255, 255, 0.1)",
  },
  metaText: {
    fontSize: 12,
    color: "#CBD5E1",
  },
  docBadge: {
    backgroundColor: "#2A526C",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
  },
  docText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#FFFFFF",
  },
});
