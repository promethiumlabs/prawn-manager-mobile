import type { 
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
import { localStorageAdapter } from "./local-storage-adapter";
import { mobileOperationalApi } from "./operational-api";
import { mobileAuthManager } from "./auth-manager";
import { cumulative } from "../domain/calculations";

/**
 * Mobile Unified Farm API
 * 
 * Provides an authenticated backend-first implementation for operational data,
 * falling back gracefully to localStorageAdapter if the device is offline or
 * unauthenticated.
 * 
 * Ensures:
 * - Server is the authoritative source for mutations and queries when online.
 * - Local storage provides offline continuity and state restoration.
 * - Failed server mutations DO NOT fake success.
 */
export const mobileFarmApi: MobileFarmApi = {
  auth: localStorageAdapter.auth,
  context: localStorageAdapter.context,

  config: {
    async getFeedingTimings(farmerId: string, pondId: string): Promise<Configuration[]> {
      const token = mobileAuthManager.getAccessToken();
      if (token) {
        try {
          const res = await mobileOperationalApi.configurations.getApplicable({
            farmerId,
            pondId,
          });
          const timings: Configuration[] = (res.feedingTimings ?? []).map((t) => ({
            id: t.id,
            tenantId: t.tenantId,
            name: t.name,
            time: t.time ?? undefined,
            active: t.active,
            assignments: [farmerId, pondId],
          }));
          if (timings.length > 0) return timings;
        } catch (e) {
          console.warn("Failed to fetch feeding timings from backend API, falling back to local storage", e);
        }
      }
      return localStorageAdapter.config.getFeedingTimings(farmerId, pondId);
    },

    async getFeedCodes(farmerId: string, pondId: string): Promise<Configuration[]> {
      const token = mobileAuthManager.getAccessToken();
      if (token) {
        try {
          const res = await mobileOperationalApi.configurations.getApplicable({
            farmerId,
            pondId,
          });
          const codes: Configuration[] = (res.feedCodes ?? []).map((c) => ({
            id: c.id,
            tenantId: c.tenantId,
            name: c.name,
            time: c.time ?? undefined,
            active: c.active,
            assignments: [farmerId, pondId],
          }));
          if (codes.length > 0) return codes;
        } catch (e) {
          console.warn("Failed to fetch feed codes from backend API, falling back to local storage", e);
        }
      }
      return localStorageAdapter.config.getFeedCodes(farmerId, pondId);
    },

    async getApplications(farmerId: string, pondId: string): Promise<Configuration[]> {
      const token = mobileAuthManager.getAccessToken();
      if (token) {
        try {
          const res = await mobileOperationalApi.configurations.getApplicable({
            farmerId,
            pondId,
          });
          return (res.applications ?? []).map((c) => ({
            id: c.id,
            tenantId: c.tenantId,
            name: c.name,
            time: c.time ?? undefined,
            active: c.active,
            assignments: [farmerId, pondId],
          }));
        } catch (e) {
          console.warn("Failed to fetch applications from backend API, falling back to local storage", e);
        }
      }
      return localStorageAdapter.config.getApplications(farmerId, pondId);
    },
  },

  feed: {
    async getRecord(pondId: string, date: string): Promise<DailyRecord | null> {
      const token = mobileAuthManager.getAccessToken();
      if (token) {
        try {
          const records = await mobileOperationalApi.feed.list({ pondId, date });
          if (records.length > 0) {
            const raw = records[0] as unknown as {
              feedCodeId?: string | null;
              feedCode?: { id: string } | string | null;
              applications?: string[];
            };
            return {
              ...records[0]!,
              feedCode:
                typeof raw.feedCode === "string"
                  ? raw.feedCode
                  : (raw.feedCodeId ?? raw.feedCode?.id ?? undefined),
              applications: Array.isArray(raw.applications) ? raw.applications : [],
            };
          }
          return null;
        } catch (e) {
          console.warn("Failed to fetch feed record from backend API, falling back to local storage", e);
        }
      }
      return localStorageAdapter.feed.getRecord(pondId, date);
    },

    async saveRecord(input: SaveDailyRecordInput): Promise<DailyRecord> {
      const token = mobileAuthManager.getAccessToken();
      if (token) {
        // Authoritative mutation to backend
        const saved = await mobileOperationalApi.feed.save({
          pondId: input.pondId,
          date: input.date,
          quantities: input.quantities,
          feedCodeId: input.feedCode || null,
          ...(input.applications !== undefined ? { applications: input.applications } : {}),
        });
        const raw = saved as unknown as {
          feedCodeId?: string | null;
          feedCode?: { id: string } | string | null;
          applications?: string[];
        };
        const normalized: DailyRecord = {
          ...saved,
          feedCode:
            typeof raw.feedCode === "string"
              ? raw.feedCode
              : (raw.feedCodeId ?? raw.feedCode?.id ?? undefined),
          applications: Array.isArray(raw.applications) ? raw.applications : [],
        };

        // Mirror to local storage for local cache & offline continuity
        try {
          await localStorageAdapter.feed.saveRecord(input);
        } catch {}

        return normalized;
      }
      return localStorageAdapter.feed.saveRecord(input);
    },

    async getCumulativeTotal(pondId: string, date: string): Promise<number> {
      const token = mobileAuthManager.getAccessToken();
      if (token) {
        try {
          // Fetch all feed records for this pond up to current date
          const records = await mobileOperationalApi.feed.list({
            pondId,
            toDate: date,
          });
          return cumulative(records, pondId, date);
        } catch (e) {
          console.warn("Failed to calculate cumulative feed from backend, falling back to local storage", e);
        }
      }
      return localStorageAdapter.feed.getCumulativeTotal(pondId, date);
    },
  },

  tray: {
    async getRecord(pondId: string, date: string): Promise<DailyRecord | null> {
      const token = mobileAuthManager.getAccessToken();
      if (token) {
        try {
          const records = await mobileOperationalApi.tray.list({ pondId, date });
          if (records.length > 0) {
            return records[0];
          }
          return null;
        } catch (e) {
          console.warn("Failed to fetch tray record from backend API, falling back to local storage", e);
        }
      }
      return localStorageAdapter.tray.getRecord(pondId, date);
    },

    async saveRecord(input: SaveDailyRecordInput): Promise<DailyRecord> {
      const token = mobileAuthManager.getAccessToken();
      if (token) {
        // Authoritative mutation to backend
        const saved = await mobileOperationalApi.tray.save({
          pondId: input.pondId,
          date: input.date,
          quantities: input.quantities,
        });

        // Mirror to local storage for local cache & offline continuity
        try {
          await localStorageAdapter.tray.saveRecord(input);
        } catch {}

        return saved;
      }
      return localStorageAdapter.tray.saveRecord(input);
    },
  },

  sampling: {
    async getRecords(pondId: string): Promise<Sampling[]> {
      const token = mobileAuthManager.getAccessToken();
      if (token) {
        try {
          const records = await mobileOperationalApi.sampling.list({ pondId });
          return records.sort((a, b) => b.date.localeCompare(a.date));
        } catch (e) {
          console.warn("Failed to fetch sampling records from backend API, falling back to local storage", e);
        }
      }
      return localStorageAdapter.sampling.getRecords(pondId);
    },

    async saveRecord(input: SaveSamplingInput): Promise<Sampling> {
      const token = mobileAuthManager.getAccessToken();
      if (token) {
        const saved = await mobileOperationalApi.sampling.create({
          pondId: input.pondId,
          date: input.date,
          present: input.present,
          weightGain: input.weightGain,
          adg: input.adg,
          sr: input.sr,
          biomass: input.biomass,
          fcr: input.fcr,
          totalFeed: input.totalFeed,
          previous: input.previous,
        });

        try {
          await localStorageAdapter.sampling.saveRecord(input);
        } catch {}

        return saved;
      }
      return localStorageAdapter.sampling.saveRecord(input);
    },

    async updateRecord(input: SaveSamplingInput): Promise<Sampling> {
      if (!input.id) throw new Error("Sampling record ID required for update.");
      const token = mobileAuthManager.getAccessToken();
      if (token) {
        const updated = await mobileOperationalApi.sampling.update(input.id, {
          present: input.present,
          weightGain: input.weightGain,
          adg: input.adg,
          sr: input.sr,
          biomass: input.biomass,
          fcr: input.fcr,
          totalFeed: input.totalFeed,
          previous: input.previous,
        });

        try {
          await localStorageAdapter.sampling.updateRecord(input);
        } catch {}

        return updated;
      }
      return localStorageAdapter.sampling.updateRecord(input);
    },
  },

  history: {
    async getRecords(
      pondId: string,
      kind: "feed" | "tray" | "sampling",
      filter?: HistoryFilter
    ): Promise<(DailyRecord | Sampling)[]> {
      const token = mobileAuthManager.getAccessToken();
      if (token) {
        try {
          let records: (DailyRecord | Sampling)[] = [];
          if (kind === "feed") {
            const rawFeed = await mobileOperationalApi.feed.list({
              pondId,
              fromDate: filter?.fromDate,
              toDate: filter?.toDate,
            });
            records = rawFeed.map((item) => {
              const raw = item as unknown as {
                feedCodeId?: string | null;
                feedCode?: { id: string } | string | null;
              };
              return {
                ...item,
                feedCode:
                  typeof raw.feedCode === "string"
                    ? raw.feedCode
                    : (raw.feedCodeId ?? raw.feedCode?.id ?? undefined),
              };
            });
          } else if (kind === "tray") {
            records = await mobileOperationalApi.tray.list({
              pondId,
              fromDate: filter?.fromDate,
              toDate: filter?.toDate,
            });
          } else if (kind === "sampling") {
            records = await mobileOperationalApi.sampling.list({
              pondId,
              fromDate: filter?.fromDate,
              toDate: filter?.toDate,
            });
          }

          records.sort((a, b) => b.date.localeCompare(a.date));

          if (filter?.offset !== undefined || filter?.limit !== undefined) {
            const offset = filter.offset ?? 0;
            const limit = filter.limit ?? records.length;
            records = records.slice(offset, offset + limit);
          }

          return records;
        } catch (e) {
          console.warn(`Failed to fetch ${kind} history from backend API, falling back to local storage`, e);
        }
      }
      return localStorageAdapter.history.getRecords(pondId, kind, filter);
    },
  },
};
