import React, { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { FlaskConical, Plus, Pencil, Calendar } from "lucide-react-native";
import { useFarmContext } from "../../context/FarmContext";
import { ContextHeader } from "../../components/farm/ContextHeader";
import { TithiBadge } from "../../components/farm/TithiBadge";
import { SamplingModal } from "../../components/farm/SamplingModal";
import { Card } from "../../components/common/Card";
import { Button } from "../../components/common/Button";
import { StatusBadge } from "../../components/common/StatusBadge";
import { mobileFarmApi } from "../../services/api/farm-api";
import { doc } from "../../services/domain/calculations";
import type { Sampling } from "../../services/domain/types";
import { colors } from "../../theme/colors";

export default function SamplingScreen() {
  const { farmer, activeFarm, activePond, activeDate } = useFarmContext();

  const [records, setRecords] = useState<Sampling[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [modalVisible, setModalVisible] = useState<boolean>(false);
  const [selectedEntry, setSelectedEntry] = useState<Sampling | null>(null);

  const loadSamplings = useCallback(async () => {
    if (!farmer || !activePond) {
      setRecords([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const data = await mobileFarmApi.sampling.getRecords(activePond.id);
      // Sort newest date first
      const sorted = [...data].sort((a, b) => b.date.localeCompare(a.date));
      setRecords(sorted);
    } catch (e) {
      console.error("Failed to load sampling records", e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [farmer, activePond]);

  useEffect(() => {
    loadSamplings();
  }, [loadSamplings]);

  const handleRefresh = () => {
    setRefreshing(true);
    loadSamplings();
  };

  const handleAdd = () => {
    setSelectedEntry(null);
    setModalVisible(true);
  };

  const handleEdit = (entry: Sampling) => {
    setSelectedEntry(entry);
    setModalVisible(true);
  };

  const renderItem = ({ item }: { item: Sampling }) => {
    const docDays = activePond ? doc(activePond.stockingDate, item.date) : 0;

    return (
      <Card style={styles.recordCard}>
        {/* Header row */}
        <View style={styles.cardHeader}>
          <View style={styles.dateDocRow}>
            <View style={styles.dateBadge}>
              <Calendar color={colors.primary} size={14} />
              <Text style={styles.dateText}>{item.date}</Text>
            </View>
            <StatusBadge label={`DOC ${docDays}`} variant="info" />
            <TithiBadge date={item.date} />
          </View>
          <TouchableOpacity
            style={styles.editButton}
            onPress={() => handleEdit(item)}
            activeOpacity={0.7}
          >
            <Pencil color={colors.primary} size={16} />
            <Text style={styles.editText}>Edit</Text>
          </TouchableOpacity>
        </View>

        {/* Metrics Grid */}
        <View style={styles.metricsGrid}>
          <View style={styles.metricCell}>
            <Text style={styles.metricLabel}>Present ABW</Text>
            <Text style={styles.metricValue}>{item.present}g</Text>
            <Text style={styles.metricSub}>Prev: {item.previous}g</Text>
          </View>

          <View style={styles.metricCell}>
            <Text style={styles.metricLabel}>Weight Gain</Text>
            <Text style={styles.metricValue}>+{item.weightGain}g</Text>
            <Text style={styles.metricSub}>ADG: {item.adg}g/d</Text>
          </View>

          <View style={styles.metricCell}>
            <Text style={styles.metricLabel}>Est. SR</Text>
            <Text style={styles.metricValue}>{item.sr}%</Text>
            <Text style={styles.metricSub}>Survival rate</Text>
          </View>

          <View style={styles.metricCell}>
            <Text style={styles.metricLabel}>Est. Biomass</Text>
            <Text style={styles.metricValue}>{item.biomass} kg</Text>
            <Text style={styles.metricSub}>Total harvest</Text>
          </View>

          <View style={styles.metricCell}>
            <Text style={styles.metricLabel}>Total Feed</Text>
            <Text style={styles.metricValue}>{item.totalFeed} kg</Text>
            <Text style={styles.metricSub}>Cumulative</Text>
          </View>

          <View style={styles.metricCell}>
            <Text style={styles.metricLabel}>FCR</Text>
            <Text style={styles.metricValue}>{item.fcr}</Text>
            <Text style={styles.metricSub}>Feed ratio</Text>
          </View>
        </View>

        {/* Card Footer */}
        {item.editor && (
          <View style={styles.cardFooter}>
            <Text style={styles.editorText}>
              Recorded by {item.editor} · {new Date(item.edited).toLocaleDateString()}
            </Text>
          </View>
        )}
      </Card>
    );
  };

  return (
    <View style={styles.safeArea}>
      <ContextHeader />

      <View style={styles.container}>
        {/* Title & Action Banner */}
        <View style={styles.headerBanner}>
          <View style={styles.titleInfo}>
            <View style={styles.iconBadge}>
              <FlaskConical color={colors.primary} size={20} />
            </View>
            <View>
              <Text style={styles.screenTitle}>Sampling Details</Text>
              <Text style={styles.screenSubtitle}>
                {activePond ? `${activePond.number}` : "Select a pond"}
              </Text>
            </View>
          </View>

          {activePond && (
            <Button
              title="Add"
              size="small"
              icon={<Plus color="#ffffff" size={16} />}
              onPress={handleAdd}
            />
          )}
        </View>

        {loading ? (
          <View style={styles.centerContainer}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={styles.loadingText}>Loading sampling history...</Text>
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
                <FlaskConical color={colors.textMuted} size={36} />
                <Text style={styles.emptyCardTitle}>No Sampling Records</Text>
                <Text style={styles.emptyCardSubtitle}>
                  Track shrimp growth, weight gain, and feed conversion by recording your first sampling.
                </Text>
                <Button
                  title="Record First Sampling"
                  icon={<Plus color="#ffffff" size={16} />}
                  onPress={handleAdd}
                  style={{ marginTop: 12 }}
                />
              </Card>
            }
          />
        )}
      </View>

      {/* Sampling Modal */}
      {farmer && activePond && (
        <SamplingModal
          visible={modalVisible}
          onClose={() => setModalVisible(false)}
          onSaved={loadSamplings}
          farmer={farmer}
          pond={activePond}
          farmLocation={activeFarm?.location}
          entry={selectedEntry}
          initialDate={activeDate}
        />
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
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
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
  listContent: {
    padding: 16,
    gap: 12,
    paddingBottom: 32,
  },
  recordCard: {
    padding: 14,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  dateDocRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
  },
  dateBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.secondary,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  dateText: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.text,
  },
  editButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  editText: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.primary,
  },
  metricsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    rowGap: 10,
  },
  metricCell: {
    width: "33.33%",
    paddingRight: 4,
  },
  metricLabel: {
    fontSize: 11,
    color: colors.textMuted,
    fontWeight: "500",
  },
  metricValue: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.text,
    marginTop: 2,
  },
  metricSub: {
    fontSize: 10,
    color: colors.textMuted,
    marginTop: 1,
  },
  cardFooter: {
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  editorText: {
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
});
