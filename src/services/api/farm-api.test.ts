import { describe, it, expect, vi, beforeEach } from "vitest";
import { mobileFarmApi } from "./farm-api";
import { mobileOperationalApi } from "./operational-api";
import { mobileAuthManager } from "./auth-manager";
import { localStorageAdapter } from "./local-storage-adapter";

describe("mobileFarmApi", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe("when unauthenticated (offline/local fallback)", () => {
    beforeEach(() => {
      vi.spyOn(mobileAuthManager, "getAccessToken").mockReturnValue(null);
    });

    it("delegates getRecord to localStorageAdapter", async () => {
      const localSpy = vi.spyOn(localStorageAdapter.feed, "getRecord").mockResolvedValue({
        id: "local-1",
        tenantId: "t1",
        farmerId: "f1",
        pondId: "p1",
        date: "2026-11-21",
        quantities: { t1: 10 },
        editor: "Ravi",
        edited: "2026-11-21T00:00:00Z",
      });

      const res = await mobileFarmApi.feed.getRecord("p1", "2026-11-21");
      expect(localSpy).toHaveBeenCalledWith("p1", "2026-11-21");
      expect(res?.id).toBe("local-1");
    });

    it("delegates saveRecord to localStorageAdapter", async () => {
      const localSpy = vi.spyOn(localStorageAdapter.feed, "saveRecord").mockResolvedValue({
        id: "saved-local",
        tenantId: "t1",
        farmerId: "f1",
        pondId: "p1",
        date: "2026-11-21",
        quantities: { t1: 10 },
        editor: "Ravi",
        edited: "2026-11-21T00:00:00Z",
      });

      const input = {
        farmerId: "f1",
        pondId: "p1",
        date: "2026-11-21",
        quantities: { t1: 10 },
      };

      const res = await mobileFarmApi.feed.saveRecord(input);
      expect(localSpy).toHaveBeenCalledWith(input);
      expect(res.id).toBe("saved-local");
    });
  });

  describe("when authenticated (online backend first)", () => {
    beforeEach(() => {
      vi.spyOn(mobileAuthManager, "getAccessToken").mockReturnValue("valid-token");
    });

    it("calls backend API for feed getRecord and returns it", async () => {
      const apiSpy = vi.spyOn(mobileOperationalApi.feed, "list").mockResolvedValue([
        {
          id: "server-feed-1",
          tenantId: "t1",
          farmerId: "f1",
          pondId: "p1",
          date: "2026-11-21",
          quantities: { t1: 30 },
          editor: "Ravi",
          edited: "2026-11-21T00:00:00Z",
        },
      ]);

      const res = await mobileFarmApi.feed.getRecord("p1", "2026-11-21");
      expect(apiSpy).toHaveBeenCalledWith({ pondId: "p1", date: "2026-11-21" });
      expect(res?.id).toBe("server-feed-1");
    });

    it("authoritatively saves feed record to backend API and updates local cache", async () => {
      const apiSpy = vi.spyOn(mobileOperationalApi.feed, "save").mockResolvedValue({
        id: "server-feed-saved",
        tenantId: "t1",
        farmerId: "f1",
        pondId: "p1",
        date: "2026-11-21",
        quantities: { t1: 30 },
        editor: "Ravi",
        edited: "2026-11-21T00:00:00Z",
      });
      const localSpy = vi.spyOn(localStorageAdapter.feed, "saveRecord").mockResolvedValue({
        id: "server-feed-saved",
        tenantId: "t1",
        farmerId: "f1",
        pondId: "p1",
        date: "2026-11-21",
        quantities: { t1: 30 },
        editor: "Ravi",
        edited: "2026-11-21T00:00:00Z",
      });

      const input = {
        farmerId: "f1",
        pondId: "p1",
        date: "2026-11-21",
        quantities: { t1: 30 },
      };

      const res = await mobileFarmApi.feed.saveRecord(input);
      expect(apiSpy).toHaveBeenCalledWith({
        pondId: "p1",
        date: "2026-11-21",
        quantities: { t1: 30 },
        feedCodeId: null,
      });
      expect(localSpy).toHaveBeenCalledWith(input);
      expect(res.id).toBe("server-feed-saved");
    });

    it("does not report success when server mutation fails", async () => {
      vi.spyOn(mobileOperationalApi.feed, "save").mockRejectedValue(new Error("Network Error"));
      const localSpy = vi.spyOn(localStorageAdapter.feed, "saveRecord");

      const input = {
        farmerId: "f1",
        pondId: "p1",
        date: "2026-11-21",
        quantities: { t1: 30 },
      };

      await expect(mobileFarmApi.feed.saveRecord(input)).rejects.toThrow("Network Error");
      expect(localSpy).not.toHaveBeenCalled();
    });

    it("saves and updates sampling records authoritatively to backend", async () => {
      const createSpy = vi.spyOn(mobileOperationalApi.sampling, "create").mockResolvedValue({
        id: "server-sampling-1",
        tenantId: "t1",
        farmerId: "f1",
        pondId: "p1",
        date: "2026-11-21",
        previous: 15,
        present: 18,
        weightGain: 3,
        adg: 0.42,
        sr: 90,
        biomass: 2000,
        totalFeed: 2400,
        fcr: 1.2,
        editor: "Ravi",
        edited: "2026-11-21T00:00:00Z",
      });

      const res = await mobileFarmApi.sampling.saveRecord({
        farmerId: "f1",
        pondId: "p1",
        date: "2026-11-21",
        previous: 15,
        present: 18,
        weightGain: 3,
        adg: 0.42,
        sr: 90,
        biomass: 2000,
        totalFeed: 2400,
        fcr: 1.2,
      });

      expect(createSpy).toHaveBeenCalled();
      expect(res.id).toBe("server-sampling-1");
    });

    it("fetches history from backend API according to record kind", async () => {
      const feedSpy = vi.spyOn(mobileOperationalApi.feed, "list").mockResolvedValue([
        {
          id: "feed-1",
          tenantId: "t1",
          farmerId: "f1",
          pondId: "p1",
          date: "2026-11-21",
          quantities: { t1: 15 },
          editor: "Ravi",
          edited: "2026-11-21T00:00:00Z",
        },
      ]);

      const records = await mobileFarmApi.history.getRecords("p1", "feed");
      expect(feedSpy).toHaveBeenCalledWith({
        pondId: "p1",
        fromDate: undefined,
        toDate: undefined,
      });
      expect(records).toHaveLength(1);
      expect(records[0].id).toBe("feed-1");
    });
  });
});
