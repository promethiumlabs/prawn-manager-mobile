import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  getPanchangForDate,
  getCachedPanchangForDate,
  clearPanchangClientCache,
  TARGET_TAMIL_TITHI_LABELS,
} from "./tithi";
import { mobileOperationalApi } from "../api/operational-api";
import { mobileAuthManager } from "../api/auth-manager";

describe("Mobile Panchang Tithi client (backend-backed)", () => {
  beforeEach(() => {
    clearPanchangClientCache();
    vi.restoreAllMocks();
  });

  it("fetches Tamil Panchang badge from backend and caches by date", async () => {
    vi.spyOn(mobileAuthManager, "getAccessToken").mockReturnValue("test-token");
    const apiSpy = vi.spyOn(mobileOperationalApi.panchang, "getByDate").mockResolvedValue({
      date: "2026-12-08",
      available: true,
      sunrise: "2026-12-08T06:19:11+05:30",
      targetKey: "AMAVASAI",
      badgeLabel: TARGET_TAMIL_TITHI_LABELS.AMAVASAI,
      englishLabel: "Amavasai",
      showBadge: true,
      cached: false,
      source: "dharun-panchang-api",
    });

    const first = await getPanchangForDate("2026-12-08");
    expect(first?.showBadge).toBe(true);
    expect(first?.badgeLabel).toBe("அமாவாசை");
    expect(apiSpy).toHaveBeenCalledTimes(1);

    const cached = getCachedPanchangForDate("2026-12-08");
    expect(cached?.badgeLabel).toBe("அமாவாசை");

    const second = await getPanchangForDate("2026-12-08");
    expect(second?.badgeLabel).toBe("அமாவாசை");
    expect(apiSpy).toHaveBeenCalledTimes(1);
  });

  it("returns showBadge=false for non-target tithis", async () => {
    vi.spyOn(mobileAuthManager, "getAccessToken").mockReturnValue("test-token");
    vi.spyOn(mobileOperationalApi.panchang, "getByDate").mockResolvedValue({
      date: "2026-12-07",
      available: true,
      sunrise: "2026-12-07T06:18:38+05:30",
      targetKey: null,
      badgeLabel: null,
      englishLabel: null,
      showBadge: false,
      cached: false,
      source: "dharun-panchang-api",
    });

    const res = await getPanchangForDate("2026-12-07");
    expect(res?.available).toBe(true);
    expect(res?.showBadge).toBe(false);
    expect(res?.badgeLabel).toBeNull();
  });

  it("fails gracefully when unauthenticated or backend call errors", async () => {
    vi.spyOn(mobileAuthManager, "getAccessToken").mockReturnValue(null);
    const unauth = await getPanchangForDate("2026-12-08");
    expect(unauth).toBeNull();

    vi.spyOn(mobileAuthManager, "getAccessToken").mockReturnValue("test-token");
    vi.spyOn(mobileOperationalApi.panchang, "getByDate").mockRejectedValue(new Error("Network error"));
    const failed = await getPanchangForDate("2026-12-08");
    expect(failed).toBeNull();
  });
});
