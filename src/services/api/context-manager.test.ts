import { describe, it, expect, vi, beforeEach } from "vitest";
import { mobileContextManager } from "./context-manager";
import { mobileHttpClient } from "./http-client";
import { ApiError } from "../../shared";

describe("MobileContextManager Suite", () => {
  const mockGet = vi.spyOn(mobileHttpClient, "get");
  const mockPut = vi.spyOn(mobileHttpClient, "put");

  beforeEach(() => {
    mockGet.mockReset();
    mockPut.mockReset();
    mobileContextManager.clearContext();
  });

  it("fetches operational context for authenticated farmer", async () => {
    mockGet.mockResolvedValueOnce({
      farmerId: "f-0",
      farmId: "farm-0-0",
      pondId: "pond-0-0-0",
      lastDate: "2026-03-31",
      updatedAt: "2026-03-31T10:00:00.000Z",
      availableFarms: [{ id: "farm-0-0", name: "Farm 1" }],
      availablePonds: [{ id: "pond-0-0-0", number: "1" }],
    });

    const ctx = await mobileContextManager.fetchContext("f-0");

    expect(mockGet).toHaveBeenCalledWith("/context/selection", {
      params: { farmerId: "f-0" },
    });
    expect(ctx?.pondId).toBe("pond-0-0-0");
    expect(mobileContextManager.getContext()?.pondId).toBe("pond-0-0-0");
  });

  it("updates selection and stores updated context", async () => {
    mockPut.mockResolvedValueOnce({
      farmerId: "f-0",
      farmId: "farm-0-1",
      pondId: "pond-0-1-0",
      lastDate: "2026-04-01",
      updatedAt: "2026-04-01T11:00:00.000Z",
      availableFarms: [],
      availablePonds: [],
    });

    const updated = await mobileContextManager.updateSelection({
      farmerId: "f-0",
      farmId: "farm-0-1",
      pondId: "pond-0-1-0",
      lastDate: "2026-04-01",
    });

    expect(mockPut).toHaveBeenCalledWith("/context/selection", {
      farmerId: "f-0",
      farmId: "farm-0-1",
      pondId: "pond-0-1-0",
      lastDate: "2026-04-01",
    });
    expect(updated.pondId).toBe("pond-0-1-0");
    expect(mobileContextManager.getContext()?.pondId).toBe("pond-0-1-0");
  });

  it("clears context and notifies listeners on logout", () => {
    const listener = vi.fn();
    const unsub = mobileContextManager.subscribe(listener);

    mobileContextManager.clearContext();
    expect(listener).toHaveBeenCalledWith(null);

    unsub();
  });
});
