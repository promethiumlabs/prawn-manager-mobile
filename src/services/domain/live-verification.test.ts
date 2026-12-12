import { describe, it, expect, beforeEach } from "vitest";
import { localStorageAdapter, resetStore, getRawStore } from "../api/local-storage-adapter";
import { makeSeed } from "../seed/seed";
import { calculateLiveCumulative, cumulative, sumFeed } from "./calculations";
import type { DailyRecord } from "./types";

describe("Phase 3 Runtime & Domain Flow Verification", () => {
  beforeEach(async () => {
    await localStorageAdapter.auth.logout();
    await resetStore(makeSeed());
  });

  it("Requirement 6 & 10: verifies login, session persistence, farm/pond context switching, and logout", async () => {
    // 1. Login
    const loginResult = await localStorageAdapter.auth.login("ravi", "farmer123");
    expect(loginResult.token).toBeTruthy();
    expect(loginResult.farmer.name).toBe("Ravi Kumar");

    // 2. Session persistence (simulating app reload)
    const persistedFarmer = await localStorageAdapter.auth.getCurrentFarmer();
    expect(persistedFarmer).not.toBeNull();
    expect(persistedFarmer?.id).toBe("farmer-0");

    // 3. Farm & Pond switching
    const initialSelection = {
      farmId: persistedFarmer!.farms[0].id,
      pondId: persistedFarmer!.farms[0].ponds[0].id,
      date: "2026-03-25",
    };
    await localStorageAdapter.context.saveSelection(persistedFarmer!.id, initialSelection);

    let activeContext = await localStorageAdapter.context.getSelection(persistedFarmer!.id);
    expect(activeContext?.farmId).toBe("farm-0-0");
    expect(activeContext?.pondId).toBe("pond-0-0-0");

    // Switch to second farm and second pond
    const secondFarm = persistedFarmer!.farms[1];
    const secondFarmPond = secondFarm.ponds[0];
    await localStorageAdapter.context.saveSelection(persistedFarmer!.id, {
      farmId: secondFarm.id,
      pondId: secondFarmPond.id,
      date: "2026-03-26",
    });

    activeContext = await localStorageAdapter.context.getSelection(persistedFarmer!.id);
    expect(activeContext?.farmId).toBe("farm-0-1");
    expect(activeContext?.pondId).toBe("pond-0-1-0");
    expect(activeContext?.date).toBe("2026-03-26");

    // 4. Logout
    await localStorageAdapter.auth.logout();
    const afterLogout = await localStorageAdapter.auth.getCurrentFarmer();
    expect(afterLogout).toBeNull();
  });

  it("Requirement 7: verifies editing an existing feed and tray record preserves its ID and audit metadata", async () => {
    await localStorageAdapter.auth.login("ravi", "farmer123");

    // --- FEED RECORD ---
    const initialFeed = await localStorageAdapter.feed.saveRecord({
      farmerId: "farmer-0",
      pondId: "pond-0-0-0",
      date: "2026-04-01",
      quantities: { "t-1": 10, "t-2": 15 },
      feedCode: "code-1",
    });

    const feedId = initialFeed.id;
    expect(feedId).toBeTruthy();

    // Edit the feed record with new quantities
    const updatedFeed = await localStorageAdapter.feed.saveRecord({
      farmerId: "farmer-0",
      pondId: "pond-0-0-0",
      date: "2026-04-01",
      quantities: { "t-1": 12, "t-2": 18 },
      feedCode: "code-1",
    });

    // ID must be strictly preserved
    expect(updatedFeed.id).toBe(feedId);
    expect(updatedFeed.quantities["t-1"]).toBe(12);

    // Verify audit log captured
    const storeAfterFeed = await getRawStore();
    const feedAudit = storeAfterFeed.audits.find(
      (a) => a.entity === "feed" && (a.after as unknown as { id: string }).id === feedId,
    );
    expect(feedAudit).toBeDefined();
    expect(feedAudit?.editor).toBe("Ravi Kumar");
    expect((feedAudit?.before as DailyRecord).quantities["t-1"]).toBe(10);
    expect((feedAudit?.after as DailyRecord).quantities["t-1"]).toBe(12);

    // --- TRAY RECORD ---
    const initialTray = await localStorageAdapter.tray.saveRecord({
      farmerId: "farmer-0",
      pondId: "pond-0-0-0",
      date: "2026-04-01",
      quantities: { "t-1": 0.5, "t-2": 0.2 },
    });

    const trayId = initialTray.id;
    expect(trayId).toBeTruthy();

    // Edit tray record
    const updatedTray = await localStorageAdapter.tray.saveRecord({
      farmerId: "farmer-0",
      pondId: "pond-0-0-0",
      date: "2026-04-01",
      quantities: { "t-1": 0.8, "t-2": 0.3 },
    });

    // ID must be preserved
    expect(updatedTray.id).toBe(trayId);
    expect(updatedTray.quantities["t-1"]).toBe(0.8);

    const storeAfterTray = await getRawStore();
    const trayAudit = storeAfterTray.audits.find(
      (a) => a.entity === "tray" && (a.after as unknown as { id: string }).id === trayId,
    );
    expect(trayAudit).toBeDefined();
    expect(trayAudit?.editor).toBe("Ravi Kumar");
  });

  it("Requirement 8: verifies that multiple sampling records on the same date remain distinct and separate", async () => {
    await localStorageAdapter.auth.login("ravi", "farmer123");

    // Add first sampling on 2026-04-02
    const sampling1 = await localStorageAdapter.sampling.saveRecord({
      farmerId: "farmer-0",
      pondId: "pond-0-0-0",
      date: "2026-04-02",
      previous: 12.0,
      present: 14.0,
      weightGain: 2.0,
      adg: 0.28,
      sr: 88,
      biomass: 2100,
      totalFeed: 2700,
      fcr: 1.28,
    });

    // Add second sampling on the exact same date
    const sampling2 = await localStorageAdapter.sampling.saveRecord({
      farmerId: "farmer-0",
      pondId: "pond-0-0-0",
      date: "2026-04-02",
      previous: 12.5,
      present: 14.8,
      weightGain: 2.3,
      adg: 0.32,
      sr: 89,
      biomass: 2180,
      totalFeed: 2750,
      fcr: 1.26,
    });

    // Records must have distinct IDs
    expect(sampling1.id).not.toBe(sampling2.id);

    // Retrieve all samplings for the pond
    const samplings = await localStorageAdapter.sampling.getRecords("pond-0-0-0");
    const sameDateRecords = samplings.filter((s) => s.date === "2026-04-02");
    expect(sameDateRecords.length).toBe(2);

    // Verify updating sampling1 does not affect sampling2
    await localStorageAdapter.sampling.updateRecord({
      id: sampling1.id,
      farmerId: "farmer-0",
      pondId: "pond-0-0-0",
      date: "2026-04-02",
      previous: 12.0,
      present: 14.2, // changed
      weightGain: 2.2,
      adg: 0.31,
      sr: 88,
      biomass: 2120,
      totalFeed: 2700,
      fcr: 1.27,
    });

    const refreshed = await localStorageAdapter.sampling.getRecords("pond-0-0-0");
    const updatedS1 = refreshed.find((s) => s.id === sampling1.id);
    const untouchedS2 = refreshed.find((s) => s.id === sampling2.id);

    expect(updatedS1?.present).toBe(14.2);
    expect(untouchedS2?.present).toBe(14.8);
  });

  it("Requirement 9: verifies live accumulated feed calculations against existing saved records", () => {
    const pondId = "test-pond-1";

    // Simulate 3 historical feed records
    const records: DailyRecord[] = [
      {
        id: "r1",
        tenantId: "t1",
        farmerId: "f1",
        pondId,
        date: "2026-03-01",
        quantities: { a: 50, b: 50 }, // Total: 100 kg
        editor: "Ravi",
        edited: "",
      },
      {
        id: "r2",
        tenantId: "t1",
        farmerId: "f1",
        pondId,
        date: "2026-03-02",
        quantities: { a: 40, b: 60 }, // Total: 100 kg
        editor: "Ravi",
        edited: "",
      },
      {
        id: "r3",
        tenantId: "t1",
        farmerId: "f1",
        pondId,
        date: "2026-03-03",
        quantities: { a: 25, b: 25 }, // Saved Total: 50 kg
        editor: "Ravi",
        edited: "",
      },
    ];

    // Historical cumulative on day 3 with saved records: 100 + 100 + 50 = 250 kg
    expect(cumulative(records, pondId, "2026-03-03")).toBe(250);

    // Scenario A: User is editing day 3 (existing record r3 exists)
    // User modifies inputs in real-time to { a: 30, b: 35 } => 65 kg
    const liveQuantities = { a: 30, b: 35 };
    const liveCumulative = calculateLiveCumulative(
      records,
      pondId,
      "2026-03-03",
      records[2], // existing record r3
      liveQuantities,
    );

    // Correct formula: 250 - 50 + 65 = 265 kg
    // If double counting occurred, it would have been: 250 + 65 = 315 kg
    expect(liveCumulative).toBe(265);

    // Scenario B: User is creating a brand new entry for day 4 (no existing record)
    // Day 4 live quantities: { a: 40, b: 40 } => 80 kg
    const newDayLiveQuantities = { a: 40, b: 40 };
    const newDayCumulative = calculateLiveCumulative(
      records,
      pondId,
      "2026-03-04",
      null, // no existing record
      newDayLiveQuantities,
    );

    // Correct formula: 250 - 0 + 80 = 330 kg
    expect(newDayCumulative).toBe(330);
  });
});
