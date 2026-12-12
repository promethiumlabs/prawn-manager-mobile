import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import Toast from "react-native-toast-message";
import { Save } from "lucide-react-native";
import { Modal } from "../common/Modal";
import { Button } from "../common/Button";
import { NumberInput } from "../common/NumberInput";
import { DateDocRow } from "./DateDocRow";
import { mobileFarmApi } from "../../services/api/farm-api";
import { doc } from "../../services/domain/calculations";
import { samplingFields } from "../../services/domain/constants";
import type { Farmer, Pond, Sampling } from "../../services/domain/types";
import { today } from "../../services/seed/seed";
import { colors } from "../../theme/colors";

interface SamplingModalProps {
  visible: boolean;
  onClose: () => void;
  onSaved: () => void;
  farmer: Farmer;
  pond: Pond;
  farmLocation?: string | null;
  entry?: Sampling | null;
  initialDate?: string;
}

export function SamplingModal({
  visible,
  onClose,
  onSaved,
  farmer,
  pond,
  farmLocation,
  entry,
  initialDate,
}: SamplingModalProps) {
  const [date, setDate] = useState<string>(entry?.date ?? initialDate ?? today());
  const [previous, setPrevious] = useState<number>(entry?.previous ?? 0);
  const [present, setPresent] = useState<number>(entry?.present ?? 0);
  const [weightGain, setWeightGain] = useState<number>(entry?.weightGain ?? 0);
  const [adg, setAdg] = useState<number>(entry?.adg ?? 0);
  const [sr, setSr] = useState<number>(entry?.sr ?? 0);
  const [biomass, setBiomass] = useState<number>(entry?.biomass ?? 0);
  const [totalFeed, setTotalFeed] = useState<number>(entry?.totalFeed ?? 0);
  const [fcr, setFcr] = useState<number>(entry?.fcr ?? 0);
  const [saving, setSaving] = useState<boolean>(false);

  useEffect(() => {
    if (visible) {
      if (entry) {
        setDate(entry.date);
        setPrevious(entry.previous);
        setPresent(entry.present);
        setWeightGain(entry.weightGain);
        setAdg(entry.adg);
        setSr(entry.sr);
        setBiomass(entry.biomass);
        setTotalFeed(entry.totalFeed);
        setFcr(entry.fcr);
      } else {
        setDate(initialDate ?? today());
        setPrevious(0);
        setPresent(0);
        setWeightGain(0);
        setAdg(0);
        setSr(0);
        setBiomass(0);
        setTotalFeed(0);
        setFcr(0);
      }
    }
  }, [visible, entry]);

  const docDays = doc(pond.stockingDate, date);

  const handleSave = async () => {
    try {
      setSaving(true);
      const input = {
        id: entry?.id,
        farmerId: farmer.id,
        pondId: pond.id,
        date,
        previous,
        present,
        weightGain,
        adg,
        sr,
        biomass,
        totalFeed,
        fcr,
      };

      if (entry) {
        await mobileFarmApi.sampling.updateRecord(input);
      } else {
        await mobileFarmApi.sampling.saveRecord(input);
      }

      Toast.show({
        type: "success",
        text1: entry ? "Sampling updated" : "Sampling saved",
        text2: `Date: ${date} · Present ABW: ${present}g`,
      });

      onSaved();
      onClose();
    } catch (e) {
      Toast.show({
        type: "error",
        text1: "Failed to save sampling",
        text2: e instanceof Error ? e.message : "Unknown error",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      visible={visible}
      onClose={onClose}
      title={entry ? "Edit Sampling Record" : "Add Sampling Record"}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.keyboardContainer}
      >
        <ScrollView
          style={styles.scrollContainer}
          contentContainerStyle={styles.contentContainer}
          keyboardShouldPersistTaps="handled"
        >
          {/* Editable Date and DOC */}
          <DateDocRow
            date={date}
            stockingDate={pond.stockingDate}
            farmLocation={farmLocation}
            onChangeDate={setDate}
            dateLabel="Sampling Date"
          />

          {/* Average Body Weight (ABW) Section */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>ABW (Grams)</Text>
          </View>
          <View style={styles.row}>
            <View style={styles.flexHalf}>
              <NumberInput
                label="Previous ABW"
                value={previous}
                unit="g"
                onChangeValue={setPrevious}
              />
            </View>
            <View style={styles.flexHalf}>
              <NumberInput
                label="Present ABW"
                value={present}
                unit="g"
                onChangeValue={setPresent}
              />
            </View>
          </View>

          {/* Growth & Biomass Section */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Growth & Population</Text>
          </View>
          <View style={styles.row}>
            <View style={styles.flexHalf}>
              <NumberInput
                label="Weight Gain"
                value={weightGain}
                unit="g"
                onChangeValue={setWeightGain}
              />
            </View>
            <View style={styles.flexHalf}>
              <NumberInput
                label="ADG"
                value={adg}
                unit="g/day"
                onChangeValue={setAdg}
              />
            </View>
          </View>

          <View style={styles.row}>
            <View style={styles.flexHalf}>
              <NumberInput
                label="Est. SR"
                value={sr}
                unit="%"
                onChangeValue={setSr}
              />
            </View>
            <View style={styles.flexHalf}>
              <NumberInput
                label="Est. Biomass"
                value={biomass}
                unit="kg"
                onChangeValue={setBiomass}
              />
            </View>
          </View>

          {/* Feed & Efficiency Section */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Feed Efficiency</Text>
          </View>
          <View style={styles.row}>
            <View style={styles.flexHalf}>
              <NumberInput
                label="Est. Total Feed Used"
                value={totalFeed}
                unit="kg"
                onChangeValue={setTotalFeed}
              />
            </View>
            <View style={styles.flexHalf}>
              <NumberInput
                label="FCR"
                value={fcr}
                unit="ratio"
                onChangeValue={setFcr}
              />
            </View>
          </View>

          {/* Action buttons */}
          <View style={styles.buttonContainer}>
            <Button
              title={entry ? "Update Sampling" : "Save Sampling"}
              onPress={handleSave}
              loading={saving}
              icon={<Save color="#ffffff" size={18} />}
            />
            <Button
              title="Cancel"
              variant="outline"
              onPress={onClose}
              disabled={saving}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  keyboardContainer: {
    maxHeight: 520,
  },
  scrollContainer: {
    flexGrow: 0,
  },
  contentContainer: {
    paddingVertical: 4,
    gap: 12,
  },
  row: {
    flexDirection: "row",
    gap: 10,
  },
  flexHalf: {
    flex: 1,
  },
  label: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.text,
    marginBottom: 6,
  },
  readOnlyBox: {
    height: 44,
    backgroundColor: colors.secondary,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: "center",
    paddingHorizontal: 12,
  },
  readOnlyText: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.textMuted,
  },
  sectionHeader: {
    marginTop: 4,
    paddingBottom: 4,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.primary,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  buttonContainer: {
    marginTop: 12,
    gap: 8,
    paddingBottom: 8,
  },
});
