import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from "react-native";
import { useRouter } from "expo-router";
import { Wheat, ClipboardList, FlaskConical, ArrowRight, ShieldCheck } from "lucide-react-native";
import { useFarmContext } from "../../context/FarmContext";
import { ContextHeader } from "../../components/farm/ContextHeader";
import { TithiBadge } from "../../components/farm/TithiBadge";
import { Card } from "../../components/common/Card";
import { StatusBadge } from "../../components/common/StatusBadge";
import { mobileFarmApi } from "../../services/api/farm-api";
import { doc, sumFeed } from "../../services/domain/calculations";
import { today } from "../../services/seed/seed";
import { colors } from "../../theme/colors";
import { calculateDoc } from "../../shared";

export default function FarmerHomeScreen() {
  const router = useRouter();
  const { farmer, activePond, activeFarm, activeDate } = useFarmContext();
  const [todayFeedTotal, setTodayFeedTotal] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    async function loadTodayFeed() {
      if (!activePond) return;
      try {
        const record = await mobileFarmApi.feed.getRecord(activePond.id, activeDate);
        if (record) {
          setTodayFeedTotal(sumFeed(record.quantities));
        } else {
          setTodayFeedTotal(0);
        }
      } catch (err) {
        console.error("Failed to load today feed record", err);
      } finally {
        setLoading(false);
      }
    }
    loadTodayFeed();
  }, [activePond, activeDate]);

  if (!farmer || !activeFarm || !activePond) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.emptyText}>No farm assigned. Contact your Master account.</Text>
      </View>
    );
  }

  const currentDoc = doc(activePond.stockingDate, activeDate);

  const modules = [
    {
      title: "Feed Details",
      icon: Wheat,
      route: "/(tabs)/feed",
      color: "#173344",
    },
    {
      title: "Tray Left Over",
      icon: ClipboardList,
      route: "/(tabs)/tray",
      color: "#059669",
    },
    {
      title: "Sampling Details",
      icon: FlaskConical,
      route: "/(tabs)/sampling",
      color: "#D97706",
    },
  ];

  return (
    <View style={styles.container}>
      <ContextHeader />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Your farm, at a glance</Text>
          <View style={styles.sectionSubtitleRow}>
            <Text style={styles.sectionSubtitle}>
              {activeFarm.name} · {activePond.number} · {activeDate}
            </Text>
            <TithiBadge date={activeDate} />
          </View>
        </View>

        {/* Module Shortcuts */}
        <Text style={styles.modulesHeader}>DAILY OPERATIONS</Text>
        <View style={styles.modulesList}>
          {modules.map((m) => {
            const Icon = m.icon;
            return (
              <TouchableOpacity
                key={m.route}
                activeOpacity={0.75}
                style={styles.moduleItem}
                onPress={() => router.push(m.route as any)}
              >
                <View style={[styles.moduleIconCircle, { backgroundColor: m.color + "15" }]}>
                  <Icon size={22} color={m.color} />
                </View>
                <View style={styles.moduleTextGroup}>
                  <Text style={styles.moduleTitle}>{m.title}</Text>
                </View>
                <ArrowRight size={18} color={colors.textMuted} />
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Farm Status Banner */}
        <View style={styles.statusBanner}>
          <ShieldCheck size={18} color={colors.success} />
          <Text style={styles.statusText}>Your farm records are up to date.</Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  centerContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  emptyText: {
    fontSize: 15,
    color: colors.textMuted,
    textAlign: "center",
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
  },
  sectionHeader: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: colors.text,
  },
  sectionSubtitleRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 2,
  },
  sectionSubtitle: {
    fontSize: 12,
    color: colors.textMuted,
  },
  metricGrid: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 24,
  },
  metricCard: {
    flex: 1,
    padding: 14,
  },
  metricLabel: {
    fontSize: 10,
    fontWeight: "700",
    color: colors.textMuted,
    letterSpacing: 0.5,
  },
  metricValueRow: {
    flexDirection: "row",
    alignItems: "baseline",
    marginTop: 6,
    marginBottom: 4,
    gap: 4,
  },
  metricValue: {
    fontSize: 26,
    fontWeight: "700",
    color: colors.text,
  },
  metricUnit: {
    fontSize: 13,
    color: colors.textMuted,
    fontWeight: "500",
  },
  metricMeta: {
    fontSize: 11,
    color: colors.textMuted,
  },
  modulesHeader: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.textMuted,
    letterSpacing: 1,
    marginBottom: 10,
  },
  modulesList: {
    gap: 10,
    marginBottom: 20,
  },
  moduleItem: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    gap: 12,
  },
  moduleIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  moduleTextGroup: {
    flex: 1,
  },
  moduleTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.text,
  },
  statusBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.successSoft,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 8,
    gap: 8,
  },
  statusText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#065F46",
  },
});
