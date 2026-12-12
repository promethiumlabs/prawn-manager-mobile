import {
  ApiError,
  buildUrl,
  type HttpClientConfig,
  type HttpMethod,
  type RequestOptions,
} from "../../shared";

/**
 * Default API base URL for Mobile client.
 * Configured via process.env.EXPO_PUBLIC_API_URL.
 * Falls back to Android emulator loopback in development only;
 * production bundles require an explicit non-local EXPO_PUBLIC_API_URL.
 */
const envApiUrl =
  typeof process !== "undefined" ? process.env?.EXPO_PUBLIC_API_URL?.trim() : undefined;
const isProductionBundle = (globalThis as { __DEV__?: boolean }).__DEV__ === false;

if (
  isProductionBundle &&
  (!envApiUrl ||
    envApiUrl.includes("10.0.2.2") ||
    envApiUrl.includes("localhost") ||
    envApiUrl.includes("127.0.0.1"))
) {
  throw new Error(
    "Production build requires EXPO_PUBLIC_API_URL to be configured with the production API URL (localhost / 10.0.2.2 are forbidden in production)."
  );
}

export const DEFAULT_MOBILE_API_URL = envApiUrl || "http://10.0.2.2:4000/api/v1";

export interface MobileRefreshResult {
  accessToken: string;
  refreshToken: string;
}

export type MobileRefreshHandler = () => Promise<MobileRefreshResult | null>;

export class MobileHttpClient {
  private baseUrl: string;
  private getAccessToken?: () => Promise<string | null | undefined> | string | null | undefined;
  private onUnauthorized?: () => void;
  private refreshHandler?: MobileRefreshHandler;
  private refreshPromise: Promise<MobileRefreshResult | null> | null = null;
  private defaultHeaders: Record<string, string>;

  constructor(config?: Partial<HttpClientConfig>) {
    this.baseUrl = config?.baseUrl || DEFAULT_MOBILE_API_URL;
    this.getAccessToken = config?.getAccessToken;
    this.defaultHeaders = {
      Accept: "application/json",
      ...(config?.defaultHeaders || {}),
    };
  }

  public getBaseUrl(): string {
    return this.baseUrl;
  }

  public setBaseUrl(url: string): void {
    this.baseUrl = url;
  }

  public setAccessTokenProvider(
    provider: () => Promise<string | null | undefined> | string | null | undefined,
  ): void {
    this.getAccessToken = provider;
  }

  public setRefreshHandler(handler: MobileRefreshHandler): void {
    this.refreshHandler = handler;
  }

  public setOnUnauthorized(handler: () => void): void {
    this.onUnauthorized = handler;
  }

  private async prepareHeaders(
    customHeaders?: Record<string, string>,
    hasBody: boolean = false,
  ): Promise<Record<string, string>> {
    const headers: Record<string, string> = {
      ...this.defaultHeaders,
      ...(customHeaders || {}),
    };

    if (hasBody && !headers["Content-Type"]) {
      headers["Content-Type"] = "application/json";
    }

    if (this.getAccessToken) {
      try {
        const token = await this.getAccessToken();
        if (token && !headers["Authorization"]) {
          headers["Authorization"] = `Bearer ${token}`;
        }
      } catch (err) {
        // Let callers or response interceptors deal with unauthenticated flows if token retrieval throws
      }
    }

    return headers;
  }

  private async parseResponseBody(response: Response): Promise<unknown> {
    const contentType = response.headers.get("content-type") || "";
    if (response.status === 204 || response.headers.get("content-length") === "0") {
      return null;
    }
    if (contentType.includes("application/json")) {
      try {
        return await response.json();
      } catch (err) {
        throw ApiError.unexpected("Failed to parse JSON response from server", err);
      }
    }
    return await response.text();
  }

  /**
   * Executes a single-flight token refresh, coordinating concurrent 401s.
   */
  private async executeSingleFlightRefresh(): Promise<MobileRefreshResult | null> {
    if (!this.refreshHandler) {
      return null;
    }

    if (!this.refreshPromise) {
      this.refreshPromise = this.refreshHandler()
        .finally(() => {
          this.refreshPromise = null;
        });
    }

    return this.refreshPromise;
  }

  public async request<T = unknown>(
    method: HttpMethod,
    path: string,
    body?: unknown,
    options?: RequestOptions,
    isRetry: boolean = false,
  ): Promise<T> {
    const url = buildUrl(this.baseUrl, path, options?.params);
    const hasBody = body !== undefined && body !== null && method !== "GET";
    const headers = await this.prepareHeaders(options?.headers, hasBody);

    let response: Response;
    try {
      response = await fetch(url, {
        method,
        headers,
        body: hasBody ? JSON.stringify(body) : undefined,
        signal: options?.signal,
      });
    } catch (err) {
      throw ApiError.networkError(err);
    }

    let parsedData: unknown;
    try {
      parsedData = await this.parseResponseBody(response);
    } catch (parseErr) {
      if (parseErr instanceof ApiError) {
        throw parseErr;
      }
      throw ApiError.unexpected("Error reading response stream", parseErr);
    }

    if (response.status === 401) {
      const isAuthEndpoint =
        path.includes("/auth/login") ||
        path.includes("/auth/refresh") ||
        path.includes("/auth/logout");

      if (!isRetry && !isAuthEndpoint && this.refreshHandler) {
        try {
          const refreshResult = await this.executeSingleFlightRefresh();
          if (refreshResult && refreshResult.accessToken) {
            // Retry the original request exactly once
            return this.request<T>(method, path, body, options, true);
          }
        } catch (refreshErr) {
          if (this.onUnauthorized) {
            this.onUnauthorized();
          }
          throw ApiError.fromResponse(401, parsedData);
        }
      }

      if (this.onUnauthorized && !isAuthEndpoint) {
        this.onUnauthorized();
      }
    }

    if (!response.ok) {
      throw ApiError.fromResponse(response.status, parsedData);
    }

    return parsedData as T;
  }

  public get<T = unknown>(path: string, options?: RequestOptions): Promise<T> {
    return this.request<T>("GET", path, undefined, options);
  }

  public post<T = unknown>(path: string, body?: unknown, options?: RequestOptions): Promise<T> {
    return this.request<T>("POST", path, body, options);
  }

  public put<T = unknown>(path: string, body?: unknown, options?: RequestOptions): Promise<T> {
    return this.request<T>("PUT", path, body, options);
  }

  public patch<T = unknown>(path: string, body?: unknown, options?: RequestOptions): Promise<T> {
    return this.request<T>("PATCH", path, body, options);
  }

  public delete<T = unknown>(path: string, options?: RequestOptions): Promise<T> {
    return this.request<T>("DELETE", path, undefined, options);
  }
}

/**
 * Singleton HTTP client instance for Mobile application.
 */
export const mobileHttpClient = new MobileHttpClient();
