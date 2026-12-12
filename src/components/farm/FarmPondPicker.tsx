import React, { useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet, Modal, FlatList } from "react-native";
import { ChevronDown, Waves, MapPin, Check } from "lucide-react-native";
import { useFarmContext } from "../../context/FarmContext";
import { colors } from "../../theme/colors";

export function FarmPondPicker() {
  const { farmer, activeFarm, activePond, selectFarm, selectPond } = useFarmContext();
  const [farmModalVisible, setFarmModalVisible] = useState(false);
  const [pondModalVisible, setPondModalVisible] = useState(false);

  if (!farmer || !activeFarm || !activePond) return null;

  const hasMultipleFarms = farmer.farms.length > 1;
  const hasMultiplePonds = activeFarm.ponds.length > 1;

  return (
    <View style={styles.container}>
      {/* Farm Selector */}
      {hasMultipleFarms ? (
        <TouchableOpacity
          activeOpacity={0.7}
          style={styles.selector}
          onPress={() => setFarmModalVisible(true)}
        >
          <MapPin size={14} color="#CBD5E1" />
          <Text style={styles.selectorText} numberOfLines={1}>
            {activeFarm.name}
          </Text>
          <ChevronDown size={14} color="#CBD5E1" />
        </TouchableOpacity>
      ) : (
        <View style={styles.lockedBadge}>
          <MapPin size={13} color="#94A3B8" />
          <Text style={styles.lockedText} numberOfLines={1}>
            {activeFarm.name}
          </Text>
        </View>
      )}

      {/* Pond Selector */}
      {hasMultiplePonds ? (
        <TouchableOpacity
          activeOpacity={0.7}
          style={styles.selector}
          onPress={() => setPondModalVisible(true)}
        >
          <Waves size={14} color="#CBD5E1" />
          <Text style={styles.selectorText} numberOfLines={1}>
            {activePond.number}
          </Text>
          <ChevronDown size={14} color="#CBD5E1" />
        </TouchableOpacity>
      ) : (
        <View style={styles.lockedBadge}>
          <Waves size={13} color="#94A3B8" />
          <Text style={styles.lockedText} numberOfLines={1}>
            {activePond.number}
          </Text>
        </View>
      )}

      {/* Farm Selection Modal */}
      <Modal visible={farmModalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Select Farm</Text>
            <FlatList
              data={farmer.farms}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => {
                const isSelected = item.id === activeFarm.id;
                return (
                  <TouchableOpacity
                    style={[styles.modalItem, isSelected && styles.modalItemSelected]}
                    onPress={() => {
                      selectFarm(item.id);
                      setFarmModalVisible(false);
                    }}
                  >
                    <View>
                      <Text style={[styles.modalItemText, isSelected && styles.modalItemTextSelected]}>
                        {item.name}
                      </Text>
                      <Text style={styles.modalItemSubtext}>{item.location}</Text>
                    </View>
                    {isSelected && <Check size={18} color={colors.primary} />}
                  </TouchableOpacity>
                );
              }}
            />
            <TouchableOpacity style={styles.cancelButton} onPress={() => setFarmModalVisible(false)}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Pond Selection Modal */}
      <Modal visible={pondModalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Select Pond ({activeFarm.name})</Text>
            <FlatList
              data={activeFarm.ponds}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => {
                const isSelected = item.id === activePond.id;
                return (
                  <TouchableOpacity
                    style={[styles.modalItem, isSelected && styles.modalItemSelected]}
                    onPress={() => {
                      selectPond(item.id);
                      setPondModalVisible(false);
                    }}
                  >
                    <View>
                      <Text style={[styles.modalItemText, isSelected && styles.modalItemTextSelected]}>
                        {item.number}
                      </Text>
                      <Text style={styles.modalItemSubtext}>
                        {item.wsa} Ha
                      </Text>
                    </View>
                    {isSelected && <Check size={18} color={colors.primary} />}
                  </TouchableOpacity>
                );
              }}
            />
            <TouchableOpacity style={styles.cancelButton} onPress={() => setPondModalVisible(false)}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    gap: 8,
    marginTop: 10,
  },
  selector: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.15)",
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 6,
    gap: 6,
  },
  selectorText: {
    fontSize: 13,
    color: "#FFFFFF",
    fontWeight: "500",
    maxWidth: 140,
  },
  lockedBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 6,
    gap: 6,
  },
  lockedText: {
    fontSize: 13,
    color: "#CBD5E1",
    fontWeight: "500",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    padding: 24,
  },
  modalContent: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 20,
    maxHeight: "70%",
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
    marginBottom: 14,
  },
  modalItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  modalItemSelected: {
    backgroundColor: colors.secondary,
    paddingHorizontal: 8,
    borderRadius: 6,
  },
  modalItemText: {
    fontSize: 14,
    fontWeight: "500",
    color: colors.text,
  },
  modalItemTextSelected: {
    color: colors.primary,
    fontWeight: "600",
  },
  modalItemSubtext: {
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 2,
  },
  cancelButton: {
    marginTop: 14,
    alignItems: "center",
    paddingVertical: 10,
  },
  cancelText: {
    fontSize: 14,
    color: colors.textMuted,
    fontWeight: "600",
  },
});
