import { describe, it, expect, vi, beforeEach } from "vitest";
import { MobileHttpClient, DEFAULT_MOBILE_API_URL } from "./http-client";
import { ApiError } from "../../shared";

describe("MobileHttpClient Suite", () => {
  let client: MobileHttpClient;
  const mockFetch = vi.fn();

  beforeEach(() => {
    vi.stubGlobal("fetch", mockFetch);
    mockFetch.mockReset();
    client = new MobileHttpClient({ baseUrl: "http://mobile-api.test/v1" });
  });

  it("initializes with provided baseUrl and fallback default", () => {
    expect(client.getBaseUrl()).toBe("http://mobile-api.test/v1");
    const defaultClient = new MobileHttpClient();
    expect(defaultClient.getBaseUrl()).toBe(DEFAULT_MOBILE_API_URL);
  });

  it("handles GET request with query params and returns JSON", async () => {
    mockFetch.mockResolvedValueOnce(
      new Response(JSON.stringify({ ponds: ["pond-1", "pond-2"] }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    const res = await client.get<{ ponds: string[] }>("/ponds", {
      params: { farmId: "farm-1" },
    });

    expect(mockFetch).toHaveBeenCalledTimes(1);
    const [callUrl, callOptions] = mockFetch.mock.calls[0];
    expect(callUrl).toBe("http://mobile-api.test/v1/ponds?farmId=farm-1");
    expect(callOptions.method).toBe("GET");
    expect(res).toEqual({ ponds: ["pond-1", "pond-2"] });
  });

  it("handles POST request with JSON payload and PUT/PATCH/DELETE methods", async () => {
    mockFetch.mockResolvedValueOnce(
      new Response(JSON.stringify({ recordId: "feed-rec-1" }), {
        status: 201,
        headers: { "Content-Type": "application/json" },
      }),
    );

    const postRes = await client.post<{ recordId: string }>("/feed", {
      pondId: "p1",
      date: "2026-03-31",
      quantities: { "6:00 AM": 20 },
    });

    expect(postRes).toEqual({ recordId: "feed-rec-1" });

    // PUT
    mockFetch.mockResolvedValueOnce(new Response(JSON.stringify({ updated: true }), { status: 200 }));
    await client.put("/feed", { pondId: "p1" });
    expect(mockFetch.mock.calls[1][1].method).toBe("PUT");

    // PATCH
    mockFetch.mockResolvedValueOnce(new Response(JSON.stringify({ patched: true }), { status: 200 }));
    await client.patch("/sampling/s1", { adg: 0.25 });
    expect(mockFetch.mock.calls[2][1].method).toBe("PATCH");

    // DELETE
    mockFetch.mockResolvedValueOnce(new Response(null, { status: 204 }));
    await client.delete("/records/r1");
    expect(mockFetch.mock.calls[3][1].method).toBe("DELETE");
  });

  it("attaches Authorization Bearer token when token provider resolves", async () => {
    client.setAccessTokenProvider(async () => "secure-farmer-jwt");
    mockFetch.mockResolvedValueOnce(
      new Response(JSON.stringify({ user: "farmer-0" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    await client.get("/auth/me");

    const [, callOptions] = mockFetch.mock.calls[0];
    expect(callOptions.headers["Authorization"]).toBe("Bearer secure-farmer-jwt");
  });

  it("normalizes HTTP 429 Rate Limit response", async () => {
    mockFetch.mockResolvedValueOnce(
      new Response(JSON.stringify({ error: "Too Many Requests", message: "Rate limit exceeded" }), {
        status: 429,
        headers: { "Content-Type": "application/json" },
      }),
    );

    await expect(client.post("/auth/login", {})).rejects.toSatisfy((err: unknown) => {
      expect(err).toBeInstanceOf(ApiError);
      const apiErr = err as ApiError;
      expect(apiErr.kind).toBe("RATE_LIMITED");
      expect(apiErr.status).toBe(429);
      expect(apiErr.message).toBe("Rate limit exceeded");
      return true;
    });
  });

  it("normalizes network failures as NETWORK_ERROR", async () => {
    mockFetch.mockRejectedValueOnce(new Error("Network request failed"));

    await expect(client.get("/test")).rejects.toSatisfy((err: unknown) => {
      expect(err).toBeInstanceOf(ApiError);
      const apiErr = err as ApiError;
      expect(apiErr.kind).toBe("NETWORK_ERROR");
      expect(apiErr.message).toBe("Network request failed");
      return true;
    });
  });

  it("rejects emulator/localhost or missing EXPO_PUBLIC_API_URL in production bundles (__DEV__ === false)", async () => {
    const prevDev = (globalThis as { __DEV__?: boolean }).__DEV__;
    const prevUrl = process.env.EXPO_PUBLIC_API_URL;
    try {
      (globalThis as { __DEV__?: boolean }).__DEV__ = false;

      delete process.env.EXPO_PUBLIC_API_URL;
      vi.resetModules();
      await expect(import("./http-client")).rejects.toThrow(/EXPO_PUBLIC_API_URL/);

      process.env.EXPO_PUBLIC_API_URL = "http://10.0.2.2:4000/api/v1";
      vi.resetModules();
      await expect(import("./http-client")).rejects.toThrow(/EXPO_PUBLIC_API_URL/);

      process.env.EXPO_PUBLIC_API_URL = "http://localhost:4000/api/v1";
      vi.resetModules();
      await expect(import("./http-client")).rejects.toThrow(/EXPO_PUBLIC_API_URL/);

      process.env.EXPO_PUBLIC_API_URL = "https://api.example.com/api/v1";
      vi.resetModules();
      const prodMod = await import("./http-client");
      expect(prodMod.DEFAULT_MOBILE_API_URL).toBe("https://api.example.com/api/v1");
    } finally {
      (globalThis as { __DEV__?: boolean }).__DEV__ = prevDev;
      if (prevUrl === undefined) {
        delete process.env.EXPO_PUBLIC_API_URL;
      } else {
        process.env.EXPO_PUBLIC_API_URL = prevUrl;
      }
      vi.resetModules();
    }
  });
});
