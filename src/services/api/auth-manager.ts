import * as SecureStore from "expo-secure-store";
import { mobileHttpClient } from "./http-client";
import type { Farmer } from "../domain/types";

export interface MobileApiUser {
  id: string;
  tenantId: string;
  name: string;
  username: string;
  role: "FARM_USER" | "MASTER" | "SUPER_ADMIN";
  farmerId?: string;
  isTenantOwner?: boolean;
}

export interface MobileLoginResult {
  accessToken: string;
  refreshToken: string;
  user: MobileApiUser;
}

const SECURE_REFRESH_TOKEN_KEY = "prawn_mobile_refresh_token";
// Legacy key maintained strictly for backwards-compatible deletion during session cleanup
const LEGACY_SECURE_ACCESS_TOKEN_KEY = "prawn_mobile_access_token";

class MobileAuthManager {
  private currentAccessToken: string | null = null;
  private currentUser: MobileApiUser | null = null;
  private refreshPromise: Promise<{ accessToken: string; refreshToken: string } | null> | null = null;

  constructor() {
    mobileHttpClient.setAccessTokenProvider(() => this.currentAccessToken);

    mobileHttpClient.setRefreshHandler(async () => {
      const refreshed = await this.refreshToken();
      return refreshed ? { accessToken: refreshed.accessToken, refreshToken: refreshed.refreshToken } : null;
    });

    mobileHttpClient.setOnUnauthorized(() => {
      this.clearSession();
    });
  }

  public getAccessToken(): string | null {
    return this.currentAccessToken;
  }

  public getUser(): MobileApiUser | null {
    return this.currentUser;
  }

  public async getStoredRefreshToken(): Promise<string | null> {
    try {
      return await SecureStore.getItemAsync(SECURE_REFRESH_TOKEN_KEY);
    } catch {
      return null;
    }
  }

  public async login(username: string, password: string): Promise<MobileLoginResult> {
    const res = await mobileHttpClient.post<MobileLoginResult>("/auth/login", {
      username: username.trim(),
      password,
    });

    // Access token is strictly held in-memory
    this.currentAccessToken = res.accessToken;
    this.currentUser = res.user;

    // Persist only the refresh token to Expo SecureStore
    await SecureStore.setItemAsync(SECURE_REFRESH_TOKEN_KEY, res.refreshToken);

    // Opportunistically clean up any legacy access token persisted by prior versions
    try {
      await SecureStore.deleteItemAsync(LEGACY_SECURE_ACCESS_TOKEN_KEY);
    } catch {}

    return res;
  }

  public async restoreSession(): Promise<MobileApiUser | null> {
    try {
      const storedRefreshToken = await SecureStore.getItemAsync(SECURE_REFRESH_TOKEN_KEY);
      if (!storedRefreshToken) {
        await this.clearSession();
        return null;
      }

      const refreshed = await this.refreshToken();
      if (!refreshed) {
        await this.clearSession();
        return null;
      }

      const meRes = await mobileHttpClient.get<{ user: MobileApiUser }>("/auth/me");
      this.currentUser = meRes.user;
      return meRes.user;
    } catch {
      await this.clearSession();
      return null;
    }
  }

  public async refreshToken(): Promise<{ accessToken: string; refreshToken: string } | null> {
    const stored = await this.getStoredRefreshToken();
    if (!stored) {
      return null;
    }

    if (!this.refreshPromise) {
      this.refreshPromise = (async () => {
        try {
          const res = await mobileHttpClient.post<{ accessToken: string; refreshToken: string }>(
            "/auth/refresh",
            { refreshToken: stored }
          );

          // Access token is held in-memory only
          this.currentAccessToken = res.accessToken;
          // Refresh token is rotated and securely persisted
          await SecureStore.setItemAsync(SECURE_REFRESH_TOKEN_KEY, res.refreshToken);
          return res;
        } catch (err) {
          await this.clearSession();
          return null;
        } finally {
          this.refreshPromise = null;
        }
      })();
    }

    return this.refreshPromise;
  }

  public async logout(): Promise<void> {
    try {
      const stored = await this.getStoredRefreshToken();
      if (stored) {
        await mobileHttpClient.post("/auth/logout", { refreshToken: stored });
      }
    } catch {
      // Ignore network errors on logout
    } finally {
      await this.clearSession();
    }
  }

  public async clearSession(): Promise<void> {
    this.currentAccessToken = null;
    this.currentUser = null;

    // Purge the refresh token from SecureStore
    try {
      await SecureStore.deleteItemAsync(SECURE_REFRESH_TOKEN_KEY);
    } catch {}

    // Purge any legacy access token key from SecureStore
    try {
      await SecureStore.deleteItemAsync(LEGACY_SECURE_ACCESS_TOKEN_KEY);
    } catch {}
  }
}

export const mobileAuthManager = new MobileAuthManager();
