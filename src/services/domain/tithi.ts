import { mobileOperationalApi } from "../api/operational-api";
import { mobileAuthManager } from "../api/auth-manager";

export type TargetTithiKey = "ASHTAMI" | "NAVAMI" | "AMAVASAI" | "POURNAMI";

export const TARGET_TAMIL_TITHI_LABELS: Record<TargetTithiKey, string> = {
  ASHTAMI: "அஷ்டமி",
  NAVAMI: "நவமி",
  AMAVASAI: "அமாவாசை",
  POURNAMI: "பௌர்ணமி",
};

export interface MobilePanchangResult {
  date: string;
  available: boolean;
  sunrise: string | null;
  targetKey: TargetTithiKey | null;
  badgeLabel: string | null;
  englishLabel: string | null;
  showBadge: boolean;
  cached: boolean;
  source: string;
  reason?: string;
}

const clientCache = new Map<string, MobilePanchangResult>();
const inFlight = new Map<string, Promise<MobilePanchangResult | null>>();

export function clearPanchangClientCache(): void {
  clientCache.clear();
  inFlight.clear();
}

export function getCachedPanchangForDate(dateStr: string): MobilePanchangResult | null {
  const cleanDate = dateStr.trim().slice(0, 10);
  return clientCache.get(cleanDate) ?? null;
}

/**
 * Fetches Chennai-sunrise Panchang Tithi from our Express backend (/api/v1/panchang/:date)
 * with in-memory caching and graceful fallback (returns null on auth/network/upstream failure).
 */
export async function getPanchangForDate(dateStr: string): Promise<MobilePanchangResult | null> {
  const cleanDate = dateStr.trim().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(cleanDate)) {
    return null;
  }

  const cached = clientCache.get(cleanDate);
  if (cached) {
    return cached;
  }

  const token = mobileAuthManager.getAccessToken();
  if (!token) {
    return null;
  }

  const existing = inFlight.get(cleanDate);
  if (existing) {
    return existing;
  }

  const promise = mobileOperationalApi.panchang
    .getByDate(cleanDate)
    .then((res) => {
      if (res && res.available) {
        if (clientCache.size > 200) {
          clientCache.clear();
        }
        clientCache.set(cleanDate, res);
      }
      return res ?? null;
    })
    .catch(() => null)
    .finally(() => {
      inFlight.delete(cleanDate);
    });

  inFlight.set(cleanDate, promise);
  return promise;
}
