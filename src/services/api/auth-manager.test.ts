import { describe, it, expect, vi, beforeEach } from "vitest";
import { mobileAuthManager } from "./auth-manager";
import { mobileHttpClient } from "./http-client";
import * as SecureStore from "expo-secure-store";
import { ApiError } from "../../shared";

// Mock expo-secure-store
const mockStore: Record<string, string> = {};

vi.mock("expo-secure-store", () => ({
  getItemAsync: vi.fn(async (key: string) => mockStore[key] ?? null),
  setItemAsync: vi.fn(async (key: string, value: string) => {
    mockStore[key] = value;
  }),
  deleteItemAsync: vi.fn(async (key: string) => {
    delete mockStore[key];
  }),
}));

describe("MobileAuthManager Suite", () => {
  const mockPost = vi.spyOn(mobileHttpClient, "post");
  const mockGet = vi.spyOn(mobileHttpClient, "get");

  beforeEach(async () => {
    mockPost.mockReset();
    mockGet.mockReset();
    for (const key of Object.keys(mockStore)) {
      delete mockStore[key];
    }
    await mobileAuthManager.clearSession();
  });

  it("logs in farmer, stores refresh token in SecureStore, and keeps access token in-memory only", async () => {
    mockPost.mockResolvedValueOnce({
      accessToken: "mobile-access-token",
      refreshToken: "mobile-refresh-token",
      user: {
        id: "farmer-user-1",
        tenantId: "tenant-1",
        name: "Ravi Kumar",
        username: "ravi",
        role: "FARM_USER",
        farmerId: "farmer-0",
      },
    });

    const res = await mobileAuthManager.login("ravi", "farmer123");

    expect(res.user.username).toBe("ravi");
    // Access token is available in memory
    expect(mobileAuthManager.getAccessToken()).toBe("mobile-access-token");
    // Refresh token is stored in SecureStore
    expect(mockStore["prawn_mobile_refresh_token"]).toBe("mobile-refresh-token");
    // Access token MUST NOT be stored in SecureStore
    expect(mockStore["prawn_mobile_access_token"]).toBeUndefined();
  });

  it("restores session from SecureStore via token refresh and /auth/me", async () => {
    mockStore["prawn_mobile_refresh_token"] = "stored-mobile-refresh";

    mockPost.mockResolvedValueOnce({
      accessToken: "rotated-access-token",
      refreshToken: "rotated-refresh-token",
    });

    mockGet.mockResolvedValueOnce({
      user: {
        id: "farmer-user-1",
        tenantId: "tenant-1",
        name: "Ravi Kumar",
        username: "ravi",
        role: "FARM_USER",
      },
    });

    const restored = await mobileAuthManager.restoreSession();

    expect(restored).not.toBeNull();
    expect(restored?.username).toBe("ravi");
    expect(mobileAuthManager.getAccessToken()).toBe("rotated-access-token");
    expect(mockStore["prawn_mobile_refresh_token"]).toBe("rotated-refresh-token");
    expect(mockStore["prawn_mobile_access_token"]).toBeUndefined();
  });

  it("clears SecureStore and session on failed token refresh", async () => {
    mockStore["prawn_mobile_refresh_token"] = "invalid-token";

    mockPost.mockRejectedValueOnce(
      new ApiError({
        kind: "UNAUTHORIZED",
        status: 401,
        message: "Invalid refresh token",
      }),
    );

    const restored = await mobileAuthManager.restoreSession();

    expect(restored).toBeNull();
    expect(mobileAuthManager.getAccessToken()).toBeNull();
    expect(mockStore["prawn_mobile_refresh_token"]).toBeUndefined();
  });

  it("coordinates single-flight refresh on concurrent calls without persisting access token", async () => {
    mockStore["prawn_mobile_refresh_token"] = "valid-token";

    mockPost.mockImplementation(async () => {
      await new Promise((r) => setTimeout(r, 20));
      return {
        accessToken: "single-access",
        refreshToken: "single-refresh",
      };
    });

    const [res1, res2] = await Promise.all([
      mobileAuthManager.refreshToken(),
      mobileAuthManager.refreshToken(),
    ]);

    expect(mockPost).toHaveBeenCalledTimes(1);
    expect(res1?.accessToken).toBe("single-access");
    expect(res2?.accessToken).toBe("single-access");
    expect(mobileAuthManager.getAccessToken()).toBe("single-access");
    expect(mockStore["prawn_mobile_refresh_token"]).toBe("single-refresh");
    expect(mockStore["prawn_mobile_access_token"]).toBeUndefined();
  });

  it("logs out, purges SecureStore refresh token, and deletes legacy access token key if present", async () => {
    mockStore["prawn_mobile_refresh_token"] = "token-to-delete";
    mockStore["prawn_mobile_access_token"] = "legacy-token-to-delete";
    mockPost.mockResolvedValueOnce({ message: "Logged out successfully" });

    await mobileAuthManager.logout();

    expect(mockPost).toHaveBeenCalledWith("/auth/logout", { refreshToken: "token-to-delete" });
    expect(mobileAuthManager.getAccessToken()).toBeNull();
    expect(mockStore["prawn_mobile_refresh_token"]).toBeUndefined();
    expect(mockStore["prawn_mobile_access_token"]).toBeUndefined();
  });

  it("cleans up legacy access token key during login if present", async () => {
    mockStore["prawn_mobile_access_token"] = "legacy-token-leftover";

    mockPost.mockResolvedValueOnce({
      accessToken: "new-access",
      refreshToken: "new-refresh",
      user: {
        id: "u1",
        tenantId: "t1",
        name: "Farmer",
        username: "farmer",
        role: "FARM_USER",
      },
    });

    await mobileAuthManager.login("farmer", "pass123");

    expect(mockStore["prawn_mobile_refresh_token"]).toBe("new-refresh");
    expect(mockStore["prawn_mobile_access_token"]).toBeUndefined();
  });
});
