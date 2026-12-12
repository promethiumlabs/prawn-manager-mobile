import { QueryParams } from "./types";

/**
 * Builds a full URL with serialized query parameters.
 */
export function buildUrl(baseUrl: string, path: string, params?: QueryParams): string {
  // Normalize slashes
  const cleanBase = baseUrl.replace(/\/+$/, "");
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  const full = `${cleanBase}${cleanPath}`;

  if (!params) {
    return full;
  }

  const searchParams = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null) {
      continue;
    }
    if (Array.isArray(value)) {
      for (const item of value) {
        if (item !== undefined && item !== null) {
          searchParams.append(key, String(item));
        }
      }
    } else {
      searchParams.append(key, String(value));
    }
  }

  const queryString = searchParams.toString();
  return queryString ? `${full}?${queryString}` : full;
}
