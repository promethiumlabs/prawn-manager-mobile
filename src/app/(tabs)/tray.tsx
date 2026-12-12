import React, { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import Toast from "react-native-toast-message";
import { ClipboardList, Save } from "lucide-react-native";
import { useFarmContext } from "../../context/FarmContext";
import { ContextHeader } from "../../components/farm/ContextHeader";
import { DateDocRow } from "../../components/farm/DateDocRow";
import { TimingInputGrid } from "../../components/farm/TimingInputGrid";
import { Card } from "../../components/common/Card";
import { Button } from "../../components/common/Button";
import { StatusBadge } from "../../components/common/StatusBadge";
import { mobileFarmApi } from "../../services/api/farm-api";
import { sumFeed } from "../../services/domain/calculations";
import type { Configuration, DailyRecord } from "../../services/domain/types";
import { colors } from "../../theme/colors";

export default function TrayScreen() {
  const { farmer, activeFarm, activePond, activeDate, selectDate } = useFarmContext();

  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [timings, setTimings] = useState<Configuration[]>([]);
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [existingRecord, setExistingRecord] = useState<DailyRecord | null>(null);

  const loadData = useCallback(async () => {
    if (!farmer || !activePond) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const [allTimings, record] = await Promise.all([
        mobileFarmApi.config.getFeedingTimings(farmer.id, activePond.id),
        mobileFarmApi.tray.getRecord(activePond.id, activeDate),
      ]);

      setTimings(allTimings);
      setExistingRecord(record);

      if (record) {
        setQuantities(record.quantities ?? {});
      } else {
        setQuantities({});
      }
    } catch (e) {
      console.error("Failed to load tray data", e);
      Toast.show({
        type: "error",
        text1: "Error loading data",
        text2: e instanceof Error ? e.message : "Unknown error",
      });
    } finally {
      setLoading(false);
    }
  }, [farmer, activePond, activeDate]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleTimingChange = (timingId: string, val: number) => {
    setQuantities((prev) => ({
      ...prev,
      [timingId]: val,
    }));
  };

  const handleSave = async () => {
    if (!farmer || !activePond) return;

    try {
      setSaving(true);
      const saved = await mobileFarmApi.tray.saveRecord({
        id: existingRecord?.id,
        farmerId: farmer.id,
        pondId: activePond.id,
        date: activeDate,
        quantities,
      });

      setExistingRecord(saved);

      Toast.show({
        type: "success",
        text1: existingRecord ? "Tray record updated" : "Tray record saved",
        text2: `Total Leftover: ${sumFeed(quantities).toFixed(2)}`,
      });
    } catch (e) {
      Toast.show({
        type: "error",
        text1: "Failed to save record",
        text2: e instanceof Error ? e.message : "Unknown error",
      });
    } finally {
      setSaving(false);
    }
  };

  const totalLeftover = sumFeed(quantities);

  return (
    <View style={styles.safeArea}>
      <ContextHeader />

      <KeyboardAvoidingView
        style={styles.keyboardContainer}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          style={styles.container}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          {/* Header Banner */}
          <View style={styles.titleRow}>
            <View style={styles.titleInfo}>
              <View style={styles.iconBadge}>
                <ClipboardList color={colors.primary} size={20} />
              </View>
              <View>
                <Text style={styles.screenTitle}>Tray Left Over</Text>
                <Text style={styles.screenSubtitle}>
                  {activePond ? `${activePond.number} · Check Tray Leftovers` : "Select a pond"}
                </Text>
              </View>
            </View>
            {existingRecord ? (
              <StatusBadge label="Saved" variant="success" />
            ) : (
              <StatusBadge label="New Entry" variant="warning" />
            )}
          </View>

          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator color={colors.primary} size="large" />
              <Text style={styles.loadingText}>Loading tray records...</Text>
            </View>
          ) : !activePond ? (
            <Card style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>No Pond Selected</Text>
              <Text style={styles.emptySubtitle}>
                Please choose a pond from the context header above.
              </Text>
            </Card>
          ) : (
            <>
              {/* Date & DOC Selector */}
              <Card style={styles.sectionCard}>
                <DateDocRow
                  date={activeDate}
                  stockingDate={activePond.stockingDate}
                  farmLocation={activeFarm?.location}
                  onChangeDate={selectDate}
                />
              </Card>

              {/* Summary Card */}
              <Card style={styles.summaryCard}>
                <View style={styles.summaryContent}>
                  <Text style={styles.summaryLabel}>Total Leftover Across Trays</Text>
                  <Text style={styles.summaryValue}>{totalLeftover.toFixed(2)}</Text>
                </View>
              </Card>

              {/* Timing Quantities Input */}
              <Card style={styles.sectionCard}>
                <Text style={styles.sectionTitle}>Tray Leftover Quantities</Text>
                <TimingInputGrid
                  timings={timings}
                  quantities={quantities}
                  onChangeQuantity={handleTimingChange}
                  unit="qty"
                />
              </Card>

              {/* Save / Update Button */}
              <Button
                title={existingRecord ? "Update Tray Record" : "Save Tray Record"}
                onPress={handleSave}
                loading={saving}
                disabled={timings.length === 0}
                icon={<Save color="#ffffff" size={18} />}
                style={styles.saveButton}
              />

              {existingRecord && (
                <Text style={styles.auditText}>
                  Last updated by {existingRecord.editor} ·{" "}
                  {new Date(existingRecord.edited).toLocaleString()}
                </Text>
              )}
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  keyboardContainer: {
    flex: 1,
  },
  container: {
    flex: 1,
  },
  content: {
    padding: 16,
    paddingBottom: 40,
    gap: 14,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  titleInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  iconBadge: {
    width: 38,
    height: 38,
    borderRadius: 8,
    backgroundColor: colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  screenTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: colors.text,
  },
  screenSubtitle: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
  },
  loadingContainer: {
    padding: 40,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  loadingText: {
    fontSize: 14,
    color: colors.textMuted,
  },
  emptyCard: {
    padding: 30,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: 13,
    color: colors.textMuted,
    textAlign: "center",
  },
  summaryCard: {
    padding: 16,
    borderLeftWidth: 4,
    borderLeftColor: colors.primary,
  },
  summaryContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  summaryLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.text,
  },
  summaryValue: {
    fontSize: 22,
    fontWeight: "700",
    color: colors.primary,
  },
  summaryHint: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 4,
  },
  sectionCard: {
    padding: 14,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.text,
  },
  sectionDescription: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
    marginBottom: 12,
  },
  saveButton: {
    marginTop: 4,
  },
  auditText: {
    fontSize: 11,
    color: colors.textMuted,
    textAlign: "center",
    marginTop: 6,
  },
});
