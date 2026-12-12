import { describe, it, expect, vi, beforeEach } from "vitest";
import { mobileOperationalApi } from "./operational-api";
import { mobileHttpClient } from "./http-client";

describe("mobileOperationalApi", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("calls farmers.list with correct query params", async () => {
    const getSpy = vi.spyOn(mobileHttpClient, "get").mockResolvedValue([{ id: "farmer-1", name: "Ravi" }]);

    const res = await mobileOperationalApi.farmers.list({ active: true });

    expect(getSpy).toHaveBeenCalledWith("/farmers", { params: { active: true } });
    expect(res).toEqual([{ id: "farmer-1", name: "Ravi" }]);
  });

  it("calls farms.list with farmerId filter", async () => {
    const getSpy = vi.spyOn(mobileHttpClient, "get").mockResolvedValue([{ id: "farm-1", name: "Coastal Farm" }]);

    const res = await mobileOperationalApi.farms.list({ farmerId: "farmer-1" });

    expect(getSpy).toHaveBeenCalledWith("/farms", { params: { farmerId: "farmer-1" } });
    expect(res).toEqual([{ id: "farm-1", name: "Coastal Farm" }]);
  });

  it("calls ponds.list with farmId filter", async () => {
    const getSpy = vi.spyOn(mobileHttpClient, "get").mockResolvedValue([{ id: "pond-1", number: "P1" }]);

    const res = await mobileOperationalApi.ponds.list({ farmId: "farm-1" });

    expect(getSpy).toHaveBeenCalledWith("/ponds", { params: { farmId: "farm-1" } });
    expect(res).toEqual([{ id: "pond-1", number: "P1" }]);
  });

  it("calls configurations.getApplicable with pondId and farmerId", async () => {
    const mockRes = {
      feedCodes: [{ id: "c1", tenantId: "t1", type: "FEED_CODE" as const, name: "FC-1", time: null, active: true }],
      feedingTimings: [{ id: "c2", tenantId: "t1", type: "FEEDING_TIMING" as const, name: "6 AM", time: "06:00", active: true }],
    };
    const getSpy = vi.spyOn(mobileHttpClient, "get").mockResolvedValue(mockRes);

    const res = await mobileOperationalApi.configurations.getApplicable({
      pondId: "pond-1",
      farmerId: "farmer-1",
    });

    expect(getSpy).toHaveBeenCalledWith("/configurations/applicable", {
      params: { pondId: "pond-1", farmerId: "farmer-1" },
    });
    expect(res).toEqual(mockRes);
  });

  it("posts feed.save with payload", async () => {
    const postSpy = vi.spyOn(mobileHttpClient, "post").mockResolvedValue({
      id: "feed-1",
      pondId: "pond-1",
      date: "2026-11-21",
      quantities: { t1: 25 },
    });

    const payload = {
      pondId: "pond-1",
      date: "2026-11-21",
      quantities: { t1: 25 },
      feedCode: "code-1",
    };

    const res = await mobileOperationalApi.feed.save(payload);

    expect(postSpy).toHaveBeenCalledWith("/feed", {
      pondId: "pond-1",
      date: "2026-11-21",
      quantities: { t1: 25 },
      feedCodeId: "code-1",
    });
    expect(res).toEqual({
      id: "feed-1",
      pondId: "pond-1",
      date: "2026-11-21",
      quantities: { t1: 25 },
    });
  });

  it("posts tray.save with payload", async () => {
    const postSpy = vi.spyOn(mobileHttpClient, "post").mockResolvedValue({
      id: "tray-1",
      pondId: "pond-1",
      date: "2026-11-21",
      quantities: { t1: 5 },
    });

    const payload = {
      pondId: "pond-1",
      date: "2026-11-21",
      quantities: { t1: 5 },
    };

    const res = await mobileOperationalApi.tray.save(payload);

    expect(postSpy).toHaveBeenCalledWith("/tray", payload);
    expect(res).toEqual({
      id: "tray-1",
      pondId: "pond-1",
      date: "2026-11-21",
      quantities: { t1: 5 },
    });
  });

  it("creates and updates sampling records", async () => {
    const postSpy = vi.spyOn(mobileHttpClient, "post").mockResolvedValue({
      id: "samp-1",
      pondId: "pond-1",
      present: 20,
    });
    const putSpy = vi.spyOn(mobileHttpClient, "put").mockResolvedValue({
      id: "samp-1",
      pondId: "pond-1",
      present: 22,
    });

    const createPayload = {
      pondId: "pond-1",
      date: "2026-11-21",
      present: 20,
      weightGain: 2,
      adg: 0.28,
      sr: 85,
      biomass: 1500,
      fcr: 1.2,
    };

    const created = await mobileOperationalApi.sampling.create(createPayload);
    expect(postSpy).toHaveBeenCalledWith("/sampling", createPayload);
    expect(created.present).toBe(20);

    const updated = await mobileOperationalApi.sampling.update("samp-1", { present: 22 });
    expect(putSpy).toHaveBeenCalledWith("/sampling/samp-1", { present: 22 });
    expect(updated.present).toBe(22);
  });

  it("fetches inventory summary and movements", async () => {
    const getSpy = vi.spyOn(mobileHttpClient, "get").mockResolvedValueOnce([
      { product: { id: "p1", name: "Feed A" }, balance: 100 },
    ]).mockResolvedValueOnce([
      { id: "m1", productId: "p1", quantity: 50, kind: "Receive" },
    ]);

    const summary = await mobileOperationalApi.inventory.getSummary();
    expect(getSpy).toHaveBeenNthCalledWith(1, "/inventory/summary", { params: undefined });
    expect(summary[0].balance).toBe(100);

    const movements = await mobileOperationalApi.inventory.listMovements({ farmerId: "farmer-1" });
    expect(getSpy).toHaveBeenNthCalledWith(2, "/inventory/movements", {
      params: { farmerId: "farmer-1" },
    });
    expect(movements[0].quantity).toBe(50);
  });
});
