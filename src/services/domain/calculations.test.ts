import { describe, it, expect } from "vitest";
import { sumFeed, doc, cumulative, calculateLiveCumulative, authorized } from "./calculations";
import type { DailyRecord, Account } from "./types";

describe("Mobile Domain Calculations & Parity", () => {
  it("sums timing quantities accurately including decimals", () => {
    expect(sumFeed({ morning: 12.5, midday: 18.25, evening: 7.25 })).toBe(38);
    expect(sumFeed({})).toBe(0);
  });

  it("calculates DOC accurately from stocking date", () => {
    expect(doc("2026-09-01", "2026-09-11")).toBe(10);
    expect(doc("2026-09-01", "2026-09-01")).toBe(0);
    // Negative difference clamped to 0
    expect(doc("2026-09-11", "2026-09-01")).toBe(0);
  });

  it("computes cumulative feed including the selected date", () => {
    const records: DailyRecord[] = [
      {
        id: "1",
        tenantId: "t1",
        farmerId: "f1",
        pondId: "p1",
        date: "2026-10-01",
        quantities: { m: 10, e: 10 },
        editor: "test",
        edited: "",
      },
      {
        id: "2",
        tenantId: "t1",
        farmerId: "f1",
        pondId: "p1",
        date: "2026-10-02",
        quantities: { m: 15, e: 15 },
        editor: "test",
        edited: "",
      },
      {
        id: "3",
        tenantId: "t1",
        farmerId: "f1",
        pondId: "p1",
        date: "2026-10-03",
        quantities: { m: 20, e: 20 },
        editor: "test",
        edited: "",
      },
      {
        id: "4",
        tenantId: "t1",
        farmerId: "f1",
        pondId: "other-pond",
        date: "2026-10-01",
        quantities: { m: 100 },
        editor: "test",
        edited: "",
      },
    ];

    expect(cumulative(records, "p1", "2026-10-01")).toBe(20);
    expect(cumulative(records, "p1", "2026-10-02")).toBe(50);
    expect(cumulative(records, "p1", "2026-10-03")).toBe(90);
  });

  it("calculates live cumulative feed without double-counting today's feed", () => {
    const historicalRecords: DailyRecord[] = [
      {
        id: "1",
        tenantId: "t1",
        farmerId: "f1",
        pondId: "p1",
        date: "2026-10-01",
        quantities: { m: 20 },
        editor: "test",
        edited: "",
      },
      {
        id: "2",
        tenantId: "t1",
        farmerId: "f1",
        pondId: "p1",
        date: "2026-10-02",
        quantities: { m: 30 },
        editor: "test",
        edited: "",
      },
    ];

    // Case A: Editing an existing record for 2026-10-02 where saved was 30 kg, now live typing 35 kg
    const existing = historicalRecords[1];
    const liveAccu = calculateLiveCumulative(
      historicalRecords,
      "p1",
      "2026-10-02",
      existing,
      { m: 35 },
    );
    // Cumulative before edit: 20 + 30 = 50. With live 35: 50 - 30 + 35 = 55.
    expect(liveAccu).toBe(55);

    // Case B: Brand new entry for 2026-10-03 (no existing record yet), live typing 25 kg
    const newLiveAccu = calculateLiveCumulative(
      historicalRecords,
      "p1",
      "2026-10-03",
      null,
      { m: 25 },
    );
    // Cumulative before: 50. With live 25: 50 - 0 + 25 = 75.
    expect(newLiveAccu).toBe(75);
  });

  it("verifies multi-tenant and role boundaries via authorized()", () => {
    const superAdmin: Account = {
      id: "sa-1",
      tenantId: "plat",
      role: "SUPER_ADMIN",
      name: "Admin",
      username: "admin",
      active: true,
      created: "",
    };
    const master: Account = {
      id: "m-1",
      tenantId: "tenant-1",
      role: "MASTER",
      name: "Master",
      username: "master",
      active: true,
      created: "",
    };
    const farmer: Account = {
      id: "f-1",
      tenantId: "tenant-1",
      role: "FARM_USER",
      name: "Ravi",
      username: "ravi",
      active: true,
      created: "",
    };

    expect(authorized(superAdmin, "tenant-1", "f-1")).toBe(true);
    expect(authorized(master, "tenant-1", "f-1")).toBe(true);
    expect(authorized(master, "other-tenant", "f-1")).toBe(false);
    expect(authorized(farmer, "tenant-1", "f-1")).toBe(true);
    expect(authorized(farmer, "tenant-1", "f-2")).toBe(false);
  });
});
