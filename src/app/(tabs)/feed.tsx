import React, { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Modal,
  FlatList,
} from "react-native";
import Toast from "react-native-toast-message";
import { Wheat, Save, ChevronDown, Check } from "lucide-react-native";
import { useFarmContext } from "../../context/FarmContext";
import { ContextHeader } from "../../components/farm/ContextHeader";
import { DateDocRow } from "../../components/farm/DateDocRow";
import { TimingInputGrid } from "../../components/farm/TimingInputGrid";
import { Card } from "../../components/common/Card";
import { Button } from "../../components/common/Button";
import { StatusBadge } from "../../components/common/StatusBadge";
import { mobileFarmApi } from "../../services/api/farm-api";
import { sumFeed, doc } from "../../services/domain/calculations";
import type { Configuration, DailyRecord } from "../../services/domain/types";
import { colors } from "../../theme/colors";

export default function FeedScreen() {
  const { farmer, activeFarm, activePond, activeDate, selectDate } = useFarmContext();

  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [timings, setTimings] = useState<Configuration[]>([]);
  const [feedCodes, setFeedCodes] = useState<Configuration[]>([]);
  const [applicationsList, setApplicationsList] = useState<Configuration[]>([]);
  const [selectedFeedCode, setSelectedFeedCode] = useState<string>("");
  const [selectedApplications, setSelectedApplications] = useState<string[]>([]);
  const [feedCodeModalOpen, setFeedCodeModalOpen] = useState<boolean>(false);
  const [appModalOpen, setAppModalOpen] = useState<boolean>(false);
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [existingRecord, setExistingRecord] = useState<DailyRecord | null>(null);
  const [baseCumulative, setBaseCumulative] = useState<number>(0);

  const loadData = useCallback(async () => {
    if (!farmer || !activePond) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const [allTimings, allCodes, allApps, record, cumulativeTotal] = await Promise.all([
        mobileFarmApi.config.getFeedingTimings(farmer.id, activePond.id),
        mobileFarmApi.config.getFeedCodes(farmer.id, activePond.id),
        mobileFarmApi.config.getApplications(farmer.id, activePond.id),
        mobileFarmApi.feed.getRecord(activePond.id, activeDate),
        mobileFarmApi.feed.getCumulativeTotal(activePond.id, activeDate),
      ]);

      setTimings(allTimings);
      setFeedCodes(allCodes);
      setApplicationsList(allApps);
      setExistingRecord(record);
      setBaseCumulative(cumulativeTotal);

      if (record) {
        setQuantities(record.quantities ?? {});
        setSelectedFeedCode(record.feedCode ?? (allCodes[0]?.id ?? ""));
        setSelectedApplications(record.applications ?? []);
      } else {
        setQuantities({});
        setSelectedFeedCode(allCodes[0]?.id ?? "");
        setSelectedApplications([]);
      }
    } catch (e) {
      console.error("Failed to load feed data", e);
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
      const saved = await mobileFarmApi.feed.saveRecord({
        id: existingRecord?.id,
        farmerId: farmer.id,
        pondId: activePond.id,
        date: activeDate,
        quantities,
        feedCode: selectedFeedCode,
        applications: selectedApplications,
      });

      setExistingRecord(saved);
      // Refresh cumulative base total
      const newCumulative = await mobileFarmApi.feed.getCumulativeTotal(
        activePond.id,
        activeDate,
      );
      setBaseCumulative(newCumulative);

      Toast.show({
        type: "success",
        text1: existingRecord ? "Feed record updated" : "Feed record saved",
        text2: `Total Feed: ${sumFeed(quantities).toFixed(2)} kg`,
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

  // Calculations
  const docDays = activePond ? doc(activePond.stockingDate, activeDate) : 0;
  const currentTotal = sumFeed(quantities);
  const existingSavedTotal = existingRecord ? sumFeed(existingRecord.quantities) : 0;
  const liveCumulative = baseCumulative - existingSavedTotal + currentTotal;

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
                <Wheat color={colors.primary} size={20} />
              </View>
              <View>
                <Text style={styles.screenTitle}>Daily Feed Entry</Text>
                <Text style={styles.screenSubtitle}>
                  {activePond ? `${activePond.number} · DOC ${docDays}` : "Select a pond"}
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
              <Text style={styles.loadingText}>Loading feed records...</Text>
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

              {/* Summary Metrics */}
              <View style={styles.metricsRow}>
                <Card style={styles.metricCard}>
                  <Text style={styles.metricLabel}>DOC</Text>
                  <Text style={styles.metricValue}>{docDays}</Text>
                </Card>
                <Card style={styles.metricCard}>
                  <Text style={styles.metricLabel}>Total Feed</Text>
                  <Text style={styles.metricValue}>{currentTotal.toFixed(2)}</Text>
                  <Text style={styles.metricUnit}>Kilograms</Text>
                </Card>
                <Card style={styles.metricCard}>
                  <Text style={styles.metricLabel}>Accu. Feed</Text>
                  <Text style={styles.metricValue}>{liveCumulative.toFixed(2)}</Text>
                  <Text style={styles.metricUnit}>Kilograms</Text>
                </Card>
              </View>

              {/* Feed Code Dropdown */}
              <Card style={styles.sectionCard}>
                <Text style={styles.sectionTitle}>Feed Code</Text>
                {feedCodes.length === 0 ? (
                  <Text style={styles.emptyInlineText}>No feed codes assigned to this pond.</Text>
                ) : (
                  <TouchableOpacity
                    style={styles.dropdownButton}
                    onPress={() => setFeedCodeModalOpen(true)}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.dropdownText} numberOfLines={1}>
                      {feedCodes.find((c) => c.id === selectedFeedCode)?.name ?? "Select feed code"}
                    </Text>
                    <ChevronDown size={18} color={colors.textMuted} />
                  </TouchableOpacity>
                )}
              </Card>

              {/* Applications Dropdown */}
              <Card style={styles.sectionCard}>
                <Text style={styles.sectionTitle}>Applications</Text>
                {applicationsList.length === 0 ? (
                  <Text style={styles.emptyInlineText}>No applications assigned to this pond.</Text>
                ) : (
                  <TouchableOpacity
                    style={styles.dropdownButton}
                    onPress={() => setAppModalOpen(true)}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[
                        styles.dropdownText,
                        selectedApplications.length === 0 && { color: colors.textMuted },
                      ]}
                      numberOfLines={1}
                    >
                      {selectedApplications.length > 0
                        ? applicationsList
                            .filter((a) => selectedApplications.includes(a.id))
                            .map((a) => a.name)
                            .join(", ")
                        : "Select applications"}
                    </Text>
                    <ChevronDown size={18} color={colors.textMuted} />
                  </TouchableOpacity>
                )}
              </Card>

              {/* Feeding Schedules & Inputs */}
              <Card style={styles.sectionCard}>
                <Text style={styles.sectionTitle}>Feeding Schedule Quantities (kg)</Text>
                <TimingInputGrid
                  timings={timings}
                  quantities={quantities}
                  onChangeQuantity={handleTimingChange}
                  unit="kg"
                />
              </Card>

              {/* Save / Update Button */}
              <Button
                title={existingRecord ? "Update Feed Record" : "Save Feed Record"}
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

      {/* Feed Code Picker Modal */}
      <Modal visible={feedCodeModalOpen} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Select Feed Code</Text>
            <FlatList
              data={feedCodes}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => {
                const isSelected = item.id === selectedFeedCode;
                return (
                  <TouchableOpacity
                    style={[styles.modalItem, isSelected && styles.modalItemSelected]}
                    onPress={() => {
                      setSelectedFeedCode(item.id);
                      setFeedCodeModalOpen(false);
                    }}
                  >
                    <Text style={[styles.modalItemText, isSelected && styles.modalItemTextSelected]}>
                      {item.name}
                    </Text>
                    {isSelected && <Check size={18} color={colors.primary} />}
                  </TouchableOpacity>
                );
              }}
            />
            <TouchableOpacity
              style={styles.modalCloseButton}
              onPress={() => setFeedCodeModalOpen(false)}
            >
              <Text style={styles.modalCloseText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Applications Multi-Select Modal */}
      <Modal visible={appModalOpen} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Select Applications</Text>
            <FlatList
              data={applicationsList}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => {
                const isSelected = selectedApplications.includes(item.id);
                return (
                  <TouchableOpacity
                    style={[styles.modalItem, isSelected && styles.modalItemSelected]}
                    onPress={() => {
                      setSelectedApplications((prev) =>
                        prev.includes(item.id)
                          ? prev.filter((id) => id !== item.id)
                          : [...prev, item.id],
                      );
                    }}
                  >
                    <Text style={[styles.modalItemText, isSelected && styles.modalItemTextSelected]}>
                      {item.name}
                    </Text>
                    {isSelected && <Check size={18} color={colors.primary} />}
                  </TouchableOpacity>
                );
              }}
            />
            <TouchableOpacity
              style={styles.modalDoneButton}
              onPress={() => setAppModalOpen(false)}
            >
              <Text style={styles.modalDoneText}>Done</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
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
  metricsRow: {
    flexDirection: "row",
    gap: 8,
  },
  metricCard: {
    flex: 1,
    padding: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  metricLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: colors.textMuted,
    textTransform: "uppercase",
    marginBottom: 4,
  },
  metricValue: {
    fontSize: 18,
    fontWeight: "700",
    color: colors.primary,
  },
  metricUnit: {
    fontSize: 10,
    color: colors.textMuted,
    marginTop: 2,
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
  codePillContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  codePill: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.secondary,
  },
  codePillSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },
  codePillText: {
    fontSize: 13,
    fontWeight: "500",
    color: colors.textMuted,
  },
  codePillTextSelected: {
    color: colors.primary,
    fontWeight: "600",
  },
  emptyInlineText: {
    fontSize: 13,
    color: colors.textMuted,
    fontStyle: "italic",
    paddingVertical: 4,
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
  dropdownButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    height: 46,
    marginTop: 6,
  },
  dropdownText: {
    flex: 1,
    fontSize: 14,
    fontWeight: "500",
    color: colors.text,
    marginRight: 8,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "center",
    padding: 20,
  },
  modalContent: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    maxHeight: "70%",
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.text,
    marginBottom: 12,
  },
  modalItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  modalItemSelected: {
    backgroundColor: colors.primaryLight,
  },
  modalItemText: {
    fontSize: 14,
    color: colors.text,
  },
  modalItemTextSelected: {
    fontWeight: "600",
    color: colors.primary,
  },
  modalCloseButton: {
    marginTop: 12,
    paddingVertical: 10,
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  modalCloseText: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.textMuted,
  },
  modalDoneButton: {
    marginTop: 12,
    paddingVertical: 12,
    alignItems: "center",
    backgroundColor: colors.primary,
    borderRadius: 8,
  },
  modalDoneText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#ffffff",
  },
});
