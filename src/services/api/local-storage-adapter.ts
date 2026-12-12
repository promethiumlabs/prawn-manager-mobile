import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import type { 
  Store, 
  Farmer, 
  DailyRecord, 
  Sampling, 
  Configuration, 
  FarmContextSelection 
} from "../domain/types";
import type { 
  MobileFarmApi, 
  HistoryFilter, 
  SaveDailyRecordInput, 
  SaveSamplingInput 
} from "./api.interface";
import { makeSeed, id } from "../seed/seed";
import { cumulative, sumFeed } from "../domain/calculations";

const STORAGE_KEY = "@promethium/store_v1";
const SECURE_TOKEN_KEY = "farmer_auth_token";

const memoryFallback = new Map<string, string>();

const safeStorage = {
  async getItem(key: string): Promise<string | null> {
    try {
      return await AsyncStorage.getItem(key);
    } catch {
      return memoryFallback.get(key) ?? null;
    }
  },
  async setItem(key: string, value: string): Promise<void> {
    memoryFallback.set(key, value);
    try {
      await AsyncStorage.setItem(key, value);
    } catch {
      // Ignore native AsyncStorage unavailability (e.g., Expo Go version mismatch)
    }
  },
  async removeItem(key: string): Promise<void> {
    memoryFallback.delete(key);
    try {
      await AsyncStorage.removeItem(key);
    } catch {
      // Ignore native AsyncStorage unavailability
    }
  },
};

async function getStore(): Promise<Store> {
  try {
    const raw = await safeStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = makeSeed();
      await safeStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    return JSON.parse(raw);
  } catch {
    return makeSeed();
  }
}

async function setStore(store: Store): Promise<void> {
  await safeStorage.setItem(STORAGE_KEY, JSON.stringify(store));
}

export const localStorageAdapter: MobileFarmApi = {
  auth: {
    async login(username: string, password: string): Promise<{ token: string; farmer: Farmer }> {
      const store = await getStore();
      const farmer = store.farmers.find(
        (f) =>
          f.username.toLowerCase() === username.trim().toLowerCase() &&
          f.password === password &&
          f.active &&
          store.accounts.some((a) => a.role === "MASTER" && a.tenantId === f.tenantId && a.active),
      );

      if (!farmer) {
        throw new Error("Invalid username/password, inactive account, or inactive Master.");
      }

      // Store opaque session token in SecureStore (NEVER plain-text password)
      const token = `opaque-session-${farmer.id}-${Date.now()}`;
      await SecureStore.setItemAsync(SECURE_TOKEN_KEY, token);
      await safeStorage.setItem("@promethium/active_farmer_id", farmer.id);

      return { token, farmer };
    },

    async logout(): Promise<void> {
      try {
        await SecureStore.deleteItemAsync(SECURE_TOKEN_KEY);
      } catch {}
      await safeStorage.removeItem("@promethium/active_farmer_id");
    },

    async getCurrentFarmer(): Promise<Farmer | null> {
      try {
        const token = await SecureStore.getItemAsync(SECURE_TOKEN_KEY);
        if (!token) return null;
        const farmerId = await safeStorage.getItem("@promethium/active_farmer_id");
        if (!farmerId) return null;

        const store = await getStore();
        return store.farmers.find((f) => f.id === farmerId && f.active) ?? null;
      } catch {
        return null;
      }
    },
  },

  context: {
    async getSelection(farmerId: string): Promise<FarmContextSelection | null> {
      try {
        const raw = await safeStorage.getItem(`@promethium/context_${farmerId}`);
        return raw ? JSON.parse(raw) : null;
      } catch {
        return null;
      }
    },

    async saveSelection(farmerId: string, selection: FarmContextSelection): Promise<void> {
      await safeStorage.setItem(`@promethium/context_${farmerId}`, JSON.stringify(selection));
    },
  },

  config: {
    async getFeedingTimings(farmerId: string, pondId: string): Promise<Configuration[]> {
      const store = await getStore();
      const farmer = store.farmers.find((f) => f.id === farmerId);
      if (!farmer) return [];

      return store.timings.filter(
        (t) =>
          t.tenantId === farmer.tenantId &&
          t.active &&
          (!t.assignments.length || t.assignments.includes(farmerId) || t.assignments.includes(pondId)),
      );
    },

    async getFeedCodes(farmerId: string, pondId: string): Promise<Configuration[]> {
      const store = await getStore();
      const farmer = store.farmers.find((f) => f.id === farmerId);
      if (!farmer) return [];

      return store.codes.filter(
        (c) =>
          c.tenantId === farmer.tenantId &&
          c.active &&
          (!c.assignments.length || c.assignments.includes(farmerId) || c.assignments.includes(pondId)),
      );
    },

    async getApplications(farmerId: string, pondId: string): Promise<Configuration[]> {
      const store = await getStore();
      const farmer = store.farmers.find((f) => f.id === farmerId);
      if (!farmer) return [];

      return (store.applications ?? []).filter(
        (a) =>
          a.tenantId === farmer.tenantId &&
          a.active &&
          (!a.assignments.length || a.assignments.includes(farmerId) || a.assignments.includes(pondId)),
      );
    },
  },

  feed: {
    async getRecord(pondId: string, date: string): Promise<DailyRecord | null> {
      const store = await getStore();
      return store.feed.find((r) => r.pondId === pondId && r.date === date) ?? null;
    },

    async saveRecord(input: SaveDailyRecordInput): Promise<DailyRecord> {
      const store = await getStore();
      const farmer = store.farmers.find((f) => f.id === input.farmerId);
      if (!farmer) throw new Error("Farmer account not found.");

      const existing = store.feed.find((r) => r.pondId === input.pondId && r.date === input.date);
      const record: DailyRecord = {
        id: existing?.id ?? input.id ?? id(),
        tenantId: farmer.tenantId, // Derived server-side from farmer record
        farmerId: input.farmerId,
        pondId: input.pondId,
        date: input.date,
        quantities: input.quantities,
        feedCode: input.feedCode,
        applications: input.applications ?? [],
        editor: farmer.name,
        edited: new Date().toISOString(),
      };

      const updatedFeed = [...store.feed.filter((r) => r.id !== record.id), record];
      const nextStore = { ...store, feed: updatedFeed };

      if (existing) {
        nextStore.audits = [
          ...store.audits,
          {
            id: id(),
            tenantId: farmer.tenantId,
            entity: "feed",
            editor: farmer.name,
            timestamp: record.edited,
            before: existing,
            after: record,
          },
        ];
      }

      await setStore(nextStore);
      return record;
    },

    async getCumulativeTotal(pondId: string, date: string): Promise<number> {
      const store = await getStore();
      return cumulative(store.feed, pondId, date);
    },
  },

  tray: {
    async getRecord(pondId: string, date: string): Promise<DailyRecord | null> {
      const store = await getStore();
      return store.tray.find((r) => r.pondId === pondId && r.date === date) ?? null;
    },

    async saveRecord(input: SaveDailyRecordInput): Promise<DailyRecord> {
      const store = await getStore();
      const farmer = store.farmers.find((f) => f.id === input.farmerId);
      if (!farmer) throw new Error("Farmer account not found.");

      const existing = store.tray.find((r) => r.pondId === input.pondId && r.date === input.date);
      const record: DailyRecord = {
        id: existing?.id ?? input.id ?? id(),
        tenantId: farmer.tenantId, // Derived server-side
        farmerId: input.farmerId,
        pondId: input.pondId,
        date: input.date,
        quantities: input.quantities,
        feedCode: undefined,
        editor: farmer.name,
        edited: new Date().toISOString(),
      };

      const updatedTray = [...store.tray.filter((r) => r.id !== record.id), record];
      const nextStore = { ...store, tray: updatedTray };

      if (existing) {
        nextStore.audits = [
          ...store.audits,
          {
            id: id(),
            tenantId: farmer.tenantId,
            entity: "tray",
            editor: farmer.name,
            timestamp: record.edited,
            before: existing,
            after: record,
          },
        ];
      }

      await setStore(nextStore);
      return record;
    },
  },

  sampling: {
    async getRecords(pondId: string): Promise<Sampling[]> {
      const store = await getStore();
      return store.sampling
        .filter((r) => r.pondId === pondId)
        .sort((a, b) => b.date.localeCompare(a.date));
    },

    async saveRecord(input: SaveSamplingInput): Promise<Sampling> {
      const store = await getStore();
      const farmer = store.farmers.find((f) => f.id === input.farmerId);
      if (!farmer) throw new Error("Farmer account not found.");

      const record: Sampling = {
        id: input.id ?? id(),
        tenantId: farmer.tenantId, // Derived server-side
        farmerId: input.farmerId,
        pondId: input.pondId,
        date: input.date,
        previous: input.previous,
        present: input.present,
        weightGain: input.weightGain,
        adg: input.adg,
        sr: input.sr,
        biomass: input.biomass,
        totalFeed: input.totalFeed,
        fcr: input.fcr,
        editor: farmer.name,
        edited: new Date().toISOString(),
      };

      const nextStore = {
        ...store,
        sampling: [record, ...store.sampling.filter((s) => s.id !== record.id)],
      };

      await setStore(nextStore);
      return record;
    },

    async updateRecord(input: SaveSamplingInput): Promise<Sampling> {
      if (!input.id) throw new Error("Sampling record ID required for update.");
      return this.saveRecord(input);
    },
  },

  history: {
    async getRecords(
      pondId: string,
      kind: "feed" | "tray" | "sampling",
      filter?: HistoryFilter,
    ): Promise<(DailyRecord | Sampling)[]> {
      const store = await getStore();
      let records = (store[kind] as (DailyRecord | Sampling)[]).filter((r) => r.pondId === pondId);

      if (filter?.fromDate) {
        records = records.filter((r) => r.date >= filter.fromDate!);
      }
      if (filter?.toDate) {
        records = records.filter((r) => r.date <= filter.toDate!);
      }

      records.sort((a, b) => b.date.localeCompare(a.date));

      if (filter?.offset !== undefined || filter?.limit !== undefined) {
        const offset = filter.offset ?? 0;
        const limit = filter.limit ?? records.length;
        records = records.slice(offset, offset + limit);
      }

      return records;
    },
  },
};

/**
 * Test & Dev helpers
 */
export async function resetStore(store?: Store): Promise<void> {
  await setStore(store ?? makeSeed());
}

export async function getRawStore(): Promise<Store> {
  return getStore();
}

