import React, { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  ScrollView,
} from "react-native";
import {
  History as HistoryIcon,
  Wheat,
  ClipboardList,
  FlaskConical,
  Eye,
  Calendar,
} from "lucide-react-native";
import { useFarmContext } from "../../context/FarmContext";
import { ContextHeader } from "../../components/farm/ContextHeader";
import { Card } from "../../components/common/Card";
import { Modal } from "../../components/common/Modal";
import { Button } from "../../components/common/Button";
import { StatusBadge } from "../../components/common/StatusBadge";
import { mobileFarmApi } from "../../services/api/farm-api";
import { sumFeed, doc } from "../../services/domain/calculations";
import { formatTimingLabel } from "../../shared";
import { samplingFields } from "../../services/domain/constants";
import type { DailyRecord, Sampling, Configuration } from "../../services/domain/types";
import { colors } from "../../theme/colors";

type RecordKind = "feed" | "tray" | "sampling";

export default function HistoryScreen() {
  const { farmer, activeFarm, activePond } = useFarmContext();

  const [activeKind, setActiveKind] = useState<RecordKind>("feed");
  const [records, setRecords] = useState<(DailyRecord | Sampling)[]>([]);
  const [timings, setTimings] = useState<Configuration[]>([]);
  const [feedCodes, setFeedCodes] = useState<Configuration[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [viewRecord, setViewRecord] = useState<DailyRecord | Sampling | null>(null);

  const loadData = useCallback(async () => {
    if (!farmer || !activePond) {
      setRecords([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const [historyData, timingConfigs, codeConfigs] = await Promise.all([
        mobileFarmApi.history.getRecords(activePond.id, activeKind),
        mobileFarmApi.config.getFeedingTimings(farmer.id, activePond.id),
        mobileFarmApi.config.getFeedCodes(farmer.id, activePond.id),
      ]);

      setRecords(historyData);
      setTimings(timingConfigs);
      setFeedCodes(codeConfigs);
    } catch (e) {
      console.error("Failed to load history data", e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [farmer, activePond, activeKind]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const getTimingName = (timingId: string) => {
    const found = timings.find((t) => t.id === timingId);
    return found ? formatTimingLabel(found.name, found.time) : timingId;
  };

  const getFeedCodeName = (codeId?: string | { id: string; name: string } | null) => {
    if (!codeId) return "None";
    if (typeof codeId === "object") return codeId.name ?? codeId.id;
    const found = feedCodes.find((c) => c.id === codeId);
    return found ? found.name : codeId;
  };

  const renderItem = ({ item }: { item: DailyRecord | Sampling }) => {
    const isSampling = "present" in item;
    const isFeed = activeKind === "feed";
    const docDays = activePond ? doc(activePond.stockingDate, item.date) : 0;

    return (
      <Card style={styles.historyCard}>
        <View style={styles.cardHeader}>
          <View style={styles.headerDateRow}>
            <Calendar color={colors.primary} size={15} />
            <Text style={styles.recordDate}>{item.date}</Text>
            <StatusBadge label={`DOC ${docDays}`} variant="default" />
          </View>

          <TouchableOpacity
            style={styles.viewButton}
            onPress={() => setViewRecord(item)}
            activeOpacity={0.7}
          >
            <Eye color={colors.primary} size={16} />
            <Text style={styles.viewText}>Details</Text>
          </TouchableOpacity>
        </View>

        {isSampling ? (
          <View style={styles.samplingSummary}>
            <View style={styles.statBox}>
              <Text style={styles.statLabel}>Present ABW</Text>
              <Text style={styles.statValue}>{(item as Sampling).present}g</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statLabel}>Est. Biomass</Text>
              <Text style={styles.statValue}>{(item as Sampling).biomass} kg</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statLabel}>FCR</Text>
              <Text style={styles.statValue}>{(item as Sampling).fcr}</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statLabel}>SR %</Text>
              <Text style={styles.statValue}>{(item as Sampling).sr}%</Text>
            </View>
          </View>
        ) : (
          <View style={styles.dailySummary}>
            <View style={styles.dailyMetricRow}>
              <Text style={styles.metricTitle}>
                {isFeed ? "Total Feed Fed:" : "Total Leftover:"}
              </Text>
              <Text style={styles.metricHighlight}>
                {sumFeed((item as DailyRecord).quantities).toFixed(2)}{" "}
                {isFeed ? "kg" : "leftover"}
              </Text>
            </View>

            {isFeed && (item as DailyRecord).feedCode && (
              <View style={styles.dailyMetricRow}>
                <Text style={styles.metricTitle}>Feed Code:</Text>
                <Text style={styles.metricCode}>
                  {getFeedCodeName((item as DailyRecord).feedCode)}
                </Text>
              </View>
            )}
          </View>
        )}

        <View style={styles.cardFooter}>
          <Text style={styles.editorInfo}>
            Updated by {item.editor} · {new Date(item.edited).toLocaleDateString()}
          </Text>
        </View>
      </Card>
    );
  };

  return (
    <View style={styles.safeArea}>
      <ContextHeader />

      <View style={styles.container}>
        {/* Header title */}
        <View style={styles.headerBanner}>
          <View style={styles.titleInfo}>
            <View style={styles.iconBadge}>
              <HistoryIcon color={colors.primary} size={20} />
            </View>
            <View>
              <Text style={styles.screenTitle}>Record History</Text>
              <Text style={styles.screenSubtitle}>
                {activePond ? `${activePond.number} · Complete Log Archives` : "Select a pond"}
              </Text>
            </View>
          </View>
        </View>

        {/* Kind Selector Pills */}
        <View style={styles.selectorContainer}>
          <TouchableOpacity
            style={[styles.pill, activeKind === "feed" && styles.pillActive]}
            onPress={() => setActiveKind("feed")}
            activeOpacity={0.7}
          >
            <Wheat
              color={activeKind === "feed" ? colors.primary : colors.textMuted}
              size={16}
            />
            <Text
              style={[styles.pillText, activeKind === "feed" && styles.pillTextActive]}
            >
              Feed Records
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.pill, activeKind === "tray" && styles.pillActive]}
            onPress={() => setActiveKind("tray")}
            activeOpacity={0.7}
          >
            <ClipboardList
              color={activeKind === "tray" ? colors.primary : colors.textMuted}
              size={16}
            />
            <Text
              style={[styles.pillText, activeKind === "tray" && styles.pillTextActive]}
            >
              Tray Leftovers
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.pill, activeKind === "sampling" && styles.pillActive]}
            onPress={() => setActiveKind("sampling")}
            activeOpacity={0.7}
          >
            <FlaskConical
              color={activeKind === "sampling" ? colors.primary : colors.textMuted}
              size={16}
            />
            <Text
              style={[styles.pillText, activeKind === "sampling" && styles.pillTextActive]}
            >
              Samplings
            </Text>
          </TouchableOpacity>
        </View>

        {/* Content list */}
        {loading ? (
          <View style={styles.centerContainer}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={styles.loadingText}>Loading history...</Text>
          </View>
        ) : !activePond ? (
          <View style={styles.centerContainer}>
            <Text style={styles.emptyTitle}>No Pond Selected</Text>
            <Text style={styles.emptySubtitle}>
              Please select a farm and pond from the header above.
            </Text>
          </View>
        ) : (
          <FlatList
            data={records}
            keyExtractor={(item) => item.id}
            renderItem={renderItem}
            contentContainerStyle={styles.listContent}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={handleRefresh}
                tintColor={colors.primary}
              />
            }
            ListEmptyComponent={
              <Card style={styles.emptyCard}>
                <HistoryIcon color={colors.textMuted} size={36} />
                <Text style={styles.emptyCardTitle}>No Records Found</Text>
                <Text style={styles.emptyCardSubtitle}>
                  There are no {activeKind} entries recorded yet for this pond.
                </Text>
              </Card>
            }
          />
        )}
      </View>

      {/* Record Detail Modal */}
      {viewRecord && (
        <Modal
          visible={!!viewRecord}
          onClose={() => setViewRecord(null)}
          title={
            "present" in viewRecord
              ? "Sampling Details"
              : activeKind === "feed"
                ? "Feed Record Details"
                : "Tray Record Details"
          }
        >
          <ScrollView style={styles.modalScroll}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalDate}>{viewRecord.date}</Text>
              {activePond && (
                <StatusBadge
                  label={`DOC ${doc(activePond.stockingDate, viewRecord.date)}`}
                  variant="info"
                />
              )}
            </View>

            {"present" in viewRecord ? (
              <View style={styles.detailGrid}>
                {samplingFields.map(([k, label]) => {
                  const val = (viewRecord as unknown as Record<string, number>)[k] ?? 0;
                  return (
                    <View key={k} style={styles.detailRow}>
                      <Text style={styles.detailLabel}>{label}</Text>
                      <Text style={styles.detailValue}>{val}</Text>
                    </View>
                  );
                })}
              </View>
            ) : (
              <View style={styles.detailGrid}>
                {"feedCode" in viewRecord && viewRecord.feedCode && (
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Feed Code</Text>
                    <Text style={styles.detailValue}>
                      {getFeedCodeName(viewRecord.feedCode)}
                    </Text>
                  </View>
                )}

                <Text style={styles.subDetailHeader}>Quantities per schedule</Text>
                {Object.entries((viewRecord as DailyRecord).quantities ?? {}).map(
                  ([timingId, qty]) => (
                    <View key={timingId} style={styles.detailRow}>
                      <Text style={styles.detailLabel}>{getTimingName(timingId)}</Text>
                      <Text style={styles.detailValue}>
                        {qty} {activeKind === "feed" ? "kg" : "leftover"}
                      </Text>
                    </View>
                  ),
                )}

                <View style={[styles.detailRow, styles.totalRow]}>
                  <Text style={styles.totalLabel}>Total</Text>
                  <Text style={styles.totalValue}>
                    {sumFeed((viewRecord as DailyRecord).quantities).toFixed(2)}{" "}
                    {activeKind === "feed" ? "kg" : "leftover"}
                  </Text>
                </View>
              </View>
            )}

            <View style={styles.modalFooter}>
              <Text style={styles.modalEditorText}>
                Last updated by {viewRecord.editor}
              </Text>
              <Text style={styles.modalEditorText}>
                {new Date(viewRecord.edited).toLocaleString()}
              </Text>
            </View>

            <Button
              title="Close"
              variant="outline"
              onPress={() => setViewRecord(null)}
              style={{ marginTop: 16 }}
            />
          </ScrollView>
        </Modal>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    flex: 1,
  },
  headerBanner: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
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
    fontSize: 17,
    fontWeight: "700",
    color: colors.text,
  },
  screenSubtitle: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
  },
  selectorContainer: {
    flexDirection: "row",
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  pill: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.secondary,
  },
  pillActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },
  pillText: {
    fontSize: 11,
    fontWeight: "600",
    color: colors.textMuted,
  },
  pillTextActive: {
    color: colors.primary,
  },
  listContent: {
    padding: 16,
    gap: 12,
    paddingBottom: 32,
  },
  historyCard: {
    padding: 14,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerDateRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  recordDate: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.text,
  },
  viewButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  viewText: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.primary,
  },
  dailySummary: {
    paddingVertical: 8,
    gap: 6,
  },
  dailyMetricRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  metricTitle: {
    fontSize: 13,
    color: colors.textMuted,
  },
  metricHighlight: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.primary,
  },
  metricCode: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.text,
  },
  samplingSummary: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 8,
  },
  statBox: {
    alignItems: "center",
  },
  statLabel: {
    fontSize: 11,
    color: colors.textMuted,
    marginBottom: 2,
  },
  statValue: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.text,
  },
  cardFooter: {
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  editorInfo: {
    fontSize: 11,
    color: colors.textMuted,
    textAlign: "right",
  },
  centerContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 32,
    gap: 10,
  },
  loadingText: {
    fontSize: 14,
    color: colors.textMuted,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
  },
  emptySubtitle: {
    fontSize: 13,
    color: colors.textMuted,
    textAlign: "center",
  },
  emptyCard: {
    padding: 32,
    alignItems: "center",
    justifyContent: "center",
    marginVertical: 20,
    gap: 8,
  },
  emptyCardTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
    marginTop: 8,
  },
  emptyCardSubtitle: {
    fontSize: 13,
    color: colors.textMuted,
    textAlign: "center",
    lineHeight: 18,
  },
  modalScroll: {
    maxHeight: 480,
  },
  modalHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  modalDate: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.text,
  },
  detailGrid: {
    gap: 8,
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  detailLabel: {
    fontSize: 13,
    color: colors.textMuted,
  },
  detailValue: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.text,
  },
  subDetailHeader: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.primary,
    textTransform: "uppercase",
    marginTop: 8,
    marginBottom: 2,
  },
  totalRow: {
    borderTopWidth: 2,
    borderTopColor: colors.primary,
    borderBottomWidth: 0,
    paddingTop: 8,
    marginTop: 4,
  },
  totalLabel: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.text,
  },
  totalValue: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.primary,
  },
  modalFooter: {
    marginTop: 16,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    alignItems: "center",
  },
  modalEditorText: {
    fontSize: 11,
    color: colors.textMuted,
  },
});
