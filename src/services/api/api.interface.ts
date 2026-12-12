import type { 
  Farmer, 
  DailyRecord, 
  Sampling, 
  Configuration, 
  FarmContextSelection 
} from "../domain/types";

export interface HistoryFilter {
  fromDate?: string;
  toDate?: string;
  limit?: number;
  offset?: number;
}

export interface SaveDailyRecordInput {
  id?: string;
  farmerId: string;
  pondId: string;
  date: string;
  quantities: Record<string, number>;
  feedCode?: string | undefined;
  applications?: string[] | undefined;
}

export interface SaveSamplingInput {
  id?: string;
  farmerId: string;
  pondId: string;
  date: string;
  previous: number;
  present: number;
  weightGain: number;
  adg: number;
  sr: number;
  biomass: number;
  totalFeed: number;
  fcr: number;
}

/**
 * Mobile Farm API Interface
 * 
 * Multi-tenant security guarantee:
 * Neither this interface nor its mobile callers pass `tenantId`.
 * Tenant identity is strictly derived from the authenticated session server-side.
 */
export interface MobileFarmApi {
  // 1. Authentication & Session
  auth: {
    login(username: string, password: string): Promise<{ token: string; farmer: Farmer }>;
    logout(): Promise<void>;
    getCurrentFarmer(): Promise<Farmer | null>;
  };

  // 2. Persistent Farmer Selection Context
  context: {
    getSelection(farmerId: string): Promise<FarmContextSelection | null>;
    saveSelection(farmerId: string, selection: FarmContextSelection): Promise<void>;
  };

  // 3. Configurations (NO tenantId parameter)
  config: {
    getFeedingTimings(farmerId: string, pondId: string): Promise<Configuration[]>;
    getFeedCodes(farmerId: string, pondId: string): Promise<Configuration[]>;
    getApplications(farmerId: string, pondId: string): Promise<Configuration[]>;
  };

  // 4. Daily Feed Records
  feed: {
    getRecord(pondId: string, date: string): Promise<DailyRecord | null>;
    saveRecord(input: SaveDailyRecordInput): Promise<DailyRecord>;
    getCumulativeTotal(pondId: string, date: string): Promise<number>;
  };

  // 5. Tray Leftover Records
  tray: {
    getRecord(pondId: string, date: string): Promise<DailyRecord | null>;
    saveRecord(input: SaveDailyRecordInput): Promise<DailyRecord>;
  };

  // 6. Sampling Records
  sampling: {
    getRecords(pondId: string): Promise<Sampling[]>;
    saveRecord(input: SaveSamplingInput): Promise<Sampling>;
    updateRecord(input: SaveSamplingInput): Promise<Sampling>;
  };

  // 7. Historical Records
  history: {
    getRecords(
      pondId: string, 
      kind: "feed" | "tray" | "sampling", 
      filter?: HistoryFilter
    ): Promise<(DailyRecord | Sampling)[]>;
  };
}
