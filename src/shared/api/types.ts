/**
 * Common abstractions and types for API HTTP clients.
 */

export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export type QueryParams = Record<
  string,
  string | number | boolean | (string | number | boolean)[] | null | undefined
>;

export interface RequestOptions {
  headers?: Record<string, string>;
  params?: QueryParams;
  signal?: AbortSignal;
}

export type AccessTokenProvider = () => Promise<string | null | undefined> | string | null | undefined;

export interface HttpClientConfig {
  baseUrl: string;
  getAccessToken?: AccessTokenProvider;
  defaultHeaders?: Record<string, string>;
}
