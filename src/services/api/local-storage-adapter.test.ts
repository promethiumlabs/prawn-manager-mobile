import { describe, it, expect, beforeEach } from "vitest";
import { localStorageAdapter, resetStore, getRawStore } from "./local-storage-adapter";
import { makeSeed } from "../seed/seed";

describe("localStorageAdapter End-to-End Adapter Suite", () => {
  beforeEach(async () => {
    await localStorageAdapter.auth.logout();
    await resetStore(makeSeed());
  });

  describe("Authentication & Session", () => {
    it("authenticates a farmer with valid credentials", async () => {
      const res = await localStorageAdapter.auth.login("ravi", "farmer123");
      expect(res.token).toBeDefined();
      expect(res.farmer.id).toBe("farmer-0");
      expect(res.farmer.name).toBe("Ravi Kumar");

      const current = await localStorageAdapter.auth.getCurrentFarmer();
      expect(current?.id).toBe("farmer-0");
    });

    it("rejects invalid credentials", async () => {
      await expect(
        localStorageAdapter.auth.login("ravi", "wrongpass"),
      ).rejects.toThrow();
    });

    it("clears session on logout", async () => {
      await localStorageAdapter.auth.login("ravi", "farmer123");
      await localStorageAdapter.auth.logout();
      const current = await localStorageAdapter.auth.getCurrentFarmer();
      expect(current).toBeNull();
    });
  });

  describe("Context Selection Persistence", () => {
    it("saves and retrieves farmer selection", async () => {
      await localStorageAdapter.context.saveSelection("farmer-0", {
        farmId: "farm-0-0",
        pondId: "pond-0-0-0",
        date: "2026-03-31",
      });

      const saved = await localStorageAdapter.context.getSelection("farmer-0");
      expect(saved?.farmId).toBe("farm-0-0");
      expect(saved?.pondId).toBe("pond-0-0-0");
      expect(saved?.date).toBe("2026-03-31");
    });
  });

  describe("Configuration & Tenant Boundary Filtering", () => {
    it("returns active feeding timings assigned globally or to the pond/farmer", async () => {
      const timings = await localStorageAdapter.config.getFeedingTimings("farmer-0", "pond-0-0-0");
      expect(timings.length).toBeGreaterThan(0);
      timings.forEach((t) => {
        expect(t.active).toBe(true);
        expect(t.tenantId).toBe("tenant-1");
        const valid =
          !t.assignments.length ||
          t.assignments.includes("farmer-0") ||
          t.assignments.includes("pond-0-0-0");
        expect(valid).toBe(true);
      });
    });

    it("returns active feed codes assigned globally or to the pond/farmer", async () => {
      const codes = await localStorageAdapter.config.getFeedCodes("farmer-0", "pond-0-0-0");
      expect(codes.length).toBeGreaterThan(0);
      codes.forEach((c) => {
        expect(c.active).toBe(true);
        expect(c.tenantId).toBe("tenant-1");
      });
    });
  });

  describe("Feed Records & Audit Tracking", () => {
    it("creates, retrieves, and updates a feed record without tenantId in input", async () => {
      const saved = await localStorageAdapter.feed.saveRecord({
        farmerId: "farmer-0",
        pondId: "pond-0-0-0",
        date: "2026-03-30",
        quantities: { "timing-1": 15.5, "timing-2": 20 },
        feedCode: "code-1",
      });

      expect(saved.id).toBeDefined();
      expect(saved.tenantId).toBe("tenant-1"); // derived server-side
      expect(saved.farmerId).toBe("farmer-0");
      expect(saved.pondId).toBe("pond-0-0-0");
      expect(saved.quantities["timing-1"]).toBe(15.5);

      // Verify retrieval
      const fetched = await localStorageAdapter.feed.getRecord("pond-0-0-0", "2026-03-30");
      expect(fetched?.id).toBe(saved.id);
      expect(fetched?.quantities["timing-2"]).toBe(20);

      // Update same date
      const updated = await localStorageAdapter.feed.saveRecord({
        farmerId: "farmer-0",
        pondId: "pond-0-0-0",
        date: "2026-03-30",
        quantities: { "timing-1": 18, "timing-2": 22 },
      });

      expect(updated.id).toBe(saved.id); // preserved id
      expect(updated.quantities["timing-1"]).toBe(18);

      // Verify audit logged
      const store = await getRawStore();
      const audit = store.audits.find(
        (a) => a.entity === "feed" && (a.after as unknown as { id: string }).id === saved.id,
      );
      expect(audit).toBeDefined();
      expect(audit?.editor).toBe("Ravi Kumar");
    });
  });

  describe("Tray Records", () => {
    it("saves and retrieves tray leftover record", async () => {
      const saved = await localStorageAdapter.tray.saveRecord({
        farmerId: "farmer-0",
        pondId: "pond-0-0-0",
        date: "2026-03-30",
        quantities: { "timing-1": 0.5, "timing-2": 0 },
      });

      expect(saved.id).toBeDefined();
      expect(saved.tenantId).toBe("tenant-1");
      expect(saved.quantities["timing-1"]).toBe(0.5);

      const fetched = await localStorageAdapter.tray.getRecord("pond-0-0-0", "2026-03-30");
      expect(fetched?.id).toBe(saved.id);
    });
  });

  describe("Sampling Records", () => {
    it("creates and updates sampling entries and supports multiple per date", async () => {
      const s1 = await localStorageAdapter.sampling.saveRecord({
        farmerId: "farmer-0",
        pondId: "pond-0-0-0",
        date: "2026-03-30",
        previous: 12.0,
        present: 14.5,
        weightGain: 2.5,
        adg: 0.35,
        sr: 85,
        biomass: 2400,
        totalFeed: 3100,
        fcr: 1.29,
      });

      expect(s1.id).toBeDefined();
      expect(s1.tenantId).toBe("tenant-1");
      expect(s1.present).toBe(14.5);

      // Update s1
      const updatedS1 = await localStorageAdapter.sampling.updateRecord({
        id: s1.id,
        farmerId: "farmer-0",
        pondId: "pond-0-0-0",
        date: "2026-03-30",
        previous: 12.0,
        present: 15.0,
        weightGain: 3.0,
        adg: 0.42,
        sr: 85,
        biomass: 2500,
        totalFeed: 3100,
        fcr: 1.24,
      });

      expect(updatedS1.id).toBe(s1.id);
      expect(updatedS1.present).toBe(15.0);

      // Support multi-entry sampling on the same date
      const s2 = await localStorageAdapter.sampling.saveRecord({
        farmerId: "farmer-0",
        pondId: "pond-0-0-0",
        date: "2026-03-30",
        previous: 13.0,
        present: 15.2,
        weightGain: 2.2,
        adg: 0.31,
        sr: 86,
        biomass: 2550,
        totalFeed: 3150,
        fcr: 1.23,
      });

      expect(s2.id).not.toBe(s1.id);

      const pondSamplings = await localStorageAdapter.sampling.getRecords("pond-0-0-0");
      const samplingsOnDate = pondSamplings.filter((s) => s.date === "2026-03-30");
      expect(samplingsOnDate.length).toBe(2);
    });
  });

  describe("History Operations", () => {
    it("retrieves history records sorted descending by date", async () => {
      const feedHistory = await localStorageAdapter.history.getRecords("pond-0-0-0", "feed");
      expect(feedHistory.length).toBeGreaterThan(0);
      for (let i = 0; i < feedHistory.length - 1; i++) {
        expect(feedHistory[i].date >= feedHistory[i + 1].date).toBe(true);
      }
    });
  });
});
