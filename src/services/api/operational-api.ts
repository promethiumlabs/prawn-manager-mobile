import { mobileHttpClient } from "./http-client";
import type {
  Farmer,
  Farm,
  Pond,
  Product,
  Configuration,
  DailyRecord,
  SamplingRecord,
  StockMovement,
} from "../../shared";

export interface ApplicableConfigurationsResponse {
  feedCodes: Array<{
    id: string;
    tenantId: string;
    type: "FEED_CODE" | "FEEDING_TIMING" | "APPLICATION";
    name: string;
    time: string | null;
    active: boolean;
  }>;
  feedingTimings: Array<{
    id: string;
    tenantId: string;
    type: "FEED_CODE" | "FEEDING_TIMING" | "APPLICATION";
    name: string;
    time: string | null;
    active: boolean;
  }>;
  applications?: Array<{
    id: string;
    tenantId: string;
    type: "FEED_CODE" | "FEEDING_TIMING" | "APPLICATION";
    name: string;
    time: string | null;
    active: boolean;
  }>;
}

export interface MobileSaveDailyRecordInput {
  pondId: string;
  date: string;
  quantities: Record<string, number>;
  feedCode?: string | undefined;
  feedCodeId?: string | null | undefined;
  applications?: string[] | undefined;
}

export interface MobileSaveSamplingInput {
  id?: string | undefined;
  pondId: string;
  date: string;
  present: number;
  weightGain: number;
  adg: number;
  sr: number;
  biomass: number;
  fcr: number;
  totalFeed?: number | undefined;
  previous?: number | undefined;
}

type PaginatedResponse<T> = T[] | { data: T[]; total?: number; page?: number; limit?: number };

function unwrapList<T>(res: PaginatedResponse<T>): T[] {
  return Array.isArray(res) ? res : (res?.data ?? []);
}

export const mobileOperationalApi = {
  // 1. Farmers
  farmers: {
    list: async (params?: { active?: boolean }) =>
      unwrapList(await mobileHttpClient.get<PaginatedResponse<Farmer>>("/farmers", { params })),
    getById: (id: string) =>
      mobileHttpClient.get<Farmer>(`/farmers/${id}`),
  },

  // 2. Farms
  farms: {
    list: async (params?: { farmerId?: string }) =>
      unwrapList(await mobileHttpClient.get<PaginatedResponse<Farm>>("/farms", { params })),
    getById: (id: string) =>
      mobileHttpClient.get<Farm>(`/farms/${id}`),
  },

  // 3. Ponds
  ponds: {
    list: async (params?: { farmId?: string; farmerId?: string }) =>
      unwrapList(await mobileHttpClient.get<PaginatedResponse<Pond>>("/ponds", { params })),
    getById: (id: string) =>
      mobileHttpClient.get<Pond>(`/ponds/${id}`),
  },

  // 4. Configurations & Assignments
  configurations: {
    list: (params?: { type?: "FEED_CODE" | "FEEDING_TIMING"; active?: boolean }) =>
      mobileHttpClient.get<Configuration[]>("/configurations", { params }),
    getApplicable: (params: { pondId?: string; farmerId?: string }) =>
      mobileHttpClient.get<ApplicableConfigurationsResponse>("/configurations/applicable", { params }),
    getById: (id: string) =>
      mobileHttpClient.get<Configuration>(`/configurations/${id}`),
  },

  // 5. Products
  products: {
    list: async (params?: { active?: boolean }) =>
      unwrapList(await mobileHttpClient.get<PaginatedResponse<Product>>("/products", { params })),
    getById: (id: string) =>
      mobileHttpClient.get<Product>(`/products/${id}`),
  },

  // 6. Inventory
  inventory: {
    getSummary: (params?: { categoryId?: string }) =>
      mobileHttpClient.get<Array<{ product: Product; balance: number }>>("/inventory/summary", { params }),
    listMovements: async (params?: { productId?: string; farmerId?: string }) =>
      unwrapList(await mobileHttpClient.get<PaginatedResponse<StockMovement>>("/inventory/movements", { params })),
  },

  // 7. Feed
  feed: {
    list: async (params?: {
      pondId?: string;
      date?: string;
      fromDate?: string;
      toDate?: string;
      startDate?: string;
      endDate?: string;
    }) => {
      const mappedParams = params
        ? {
            pondId: params.pondId,
            date: params.date,
            startDate: params.startDate ?? params.fromDate,
            endDate: params.endDate ?? params.toDate,
          }
        : undefined;
      return unwrapList(
        await mobileHttpClient.get<PaginatedResponse<DailyRecord>>("/feed", { params: mappedParams })
      );
    },
    getById: (id: string) =>
      mobileHttpClient.get<DailyRecord>(`/feed/${id}`),
    save: (input: MobileSaveDailyRecordInput) => {
      const body = {
        pondId: input.pondId,
        date: input.date,
        quantities: input.quantities,
        ...(input.feedCodeId !== undefined
          ? { feedCodeId: input.feedCodeId }
          : input.feedCode !== undefined
            ? { feedCodeId: input.feedCode || null }
            : {}),
      };
      return mobileHttpClient.post<DailyRecord>("/feed", body);
    },
  },

  // 8. Tray
  tray: {
    list: async (params?: {
      pondId?: string;
      date?: string;
      fromDate?: string;
      toDate?: string;
      startDate?: string;
      endDate?: string;
    }) => {
      const mappedParams = params
        ? {
            pondId: params.pondId,
            date: params.date,
            startDate: params.startDate ?? params.fromDate,
            endDate: params.endDate ?? params.toDate,
          }
        : undefined;
      return unwrapList(
        await mobileHttpClient.get<PaginatedResponse<DailyRecord>>("/tray", { params: mappedParams })
      );
    },
    getById: (id: string) =>
      mobileHttpClient.get<DailyRecord>(`/tray/${id}`),
    save: (input: MobileSaveDailyRecordInput) =>
      mobileHttpClient.post<DailyRecord>("/tray", {
        pondId: input.pondId,
        date: input.date,
        quantities: input.quantities,
      }),
  },

  // 9. Sampling
  sampling: {
    list: async (params?: {
      pondId?: string;
      date?: string;
      fromDate?: string;
      toDate?: string;
      startDate?: string;
      endDate?: string;
    }) => {
      const mappedParams = params
        ? {
            pondId: params.pondId,
            date: params.date,
            startDate: params.startDate ?? params.fromDate,
            endDate: params.endDate ?? params.toDate,
          }
        : undefined;
      return unwrapList(
        await mobileHttpClient.get<PaginatedResponse<SamplingRecord>>("/sampling", { params: mappedParams })
      );
    },
    getById: (id: string) =>
      mobileHttpClient.get<SamplingRecord>(`/sampling/${id}`),
    create: (input: MobileSaveSamplingInput) =>
      mobileHttpClient.post<SamplingRecord>("/sampling", input),
    update: (id: string, input: Partial<MobileSaveSamplingInput>) =>
      mobileHttpClient.put<SamplingRecord>(`/sampling/${id}`, input),
  },

  // 10. Panchang (Chennai fixed reference via backend)
  panchang: {
    getByDate: (date: string) =>
      mobileHttpClient.get<{
        date: string;
        available: boolean;
        sunrise: string | null;
        targetKey: "ASHTAMI" | "NAVAMI" | "AMAVASAI" | "POURNAMI" | null;
        badgeLabel: string | null;
        englishLabel: string | null;
        showBadge: boolean;
        cached: boolean;
        source: string;
        reason?: string;
      }>(`/panchang/${encodeURIComponent(date)}`),
  },
};
