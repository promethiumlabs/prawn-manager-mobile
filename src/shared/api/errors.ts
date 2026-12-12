/**
 * Standardized API Error representation for client HTTP communication.
 */

export type ApiErrorKind =
  | "VALIDATION_ERROR" // 400 Bad Request
  | "UNAUTHORIZED" // 401 Unauthorized
  | "FORBIDDEN" // 403 Forbidden
  | "NOT_FOUND" // 404 Not Found
  | "CONFLICT" // 409 Conflict
  | "RATE_LIMITED" // 429 Too Many Requests
  | "SERVER_ERROR" // 500+ Internal Server Error
  | "NETWORK_ERROR" // DNS failure, connection refused, offline
  | "UNEXPECTED_ERROR"; // Invalid JSON, unexpected response structure

export interface ApiFieldError {
  field?: string | undefined;
  message: string;
}

export interface ApiErrorConstructorParams {
  message: string;
  kind: ApiErrorKind;
  status?: number | undefined;
  details?: unknown;
  fieldErrors?: ApiFieldError[] | undefined;
  cause?: unknown;
}

export class ApiError extends Error {
  public readonly kind: ApiErrorKind;
  public readonly status?: number | undefined;
  public readonly details?: unknown;
  public readonly fieldErrors?: ApiFieldError[] | undefined;

  constructor(params: ApiErrorConstructorParams) {
    super(params.message);
    this.name = "ApiError";
    this.kind = params.kind;
    this.status = params.status;
    this.details = params.details;
    this.fieldErrors = params.fieldErrors;
    if (params.cause) {
      this.cause = params.cause;
    }
  }

  static fromResponse(status: number, data: unknown): ApiError {
    let message = "An error occurred while communicating with the server";
    let fieldErrors: ApiFieldError[] | undefined;

    if (data && typeof data === "object") {
      const obj = data as Record<string, unknown>;
      const msgProp = obj["message"];
      const errProp = obj["error"];
      if (typeof msgProp === "string") {
        message = msgProp;
      } else if (typeof errProp === "string") {
        message = errProp;
      }

      // Check for nested validation errors (Zod or express-validator patterns)
      const issuesProp = obj["issues"];
      const errorsProp = obj["errors"];
      if (Array.isArray(issuesProp)) {
        fieldErrors = issuesProp.map((issue: any) => ({
          field: Array.isArray(issue.path) ? issue.path.join(".") : issue.path,
          message: issue.message || "Invalid value",
        }));
      } else if (Array.isArray(errorsProp)) {
        fieldErrors = errorsProp.map((err: any) => ({
          field: err.field || err.param || (Array.isArray(err.path) ? err.path.join(".") : undefined),
          message: err.message || err.msg || "Invalid value",
        }));
      }
    }

    let kind: ApiErrorKind;
    switch (status) {
      case 400:
        kind = "VALIDATION_ERROR";
        break;
      case 401:
        kind = "UNAUTHORIZED";
        break;
      case 403:
        kind = "FORBIDDEN";
        break;
      case 404:
        kind = "NOT_FOUND";
        break;
      case 409:
        kind = "CONFLICT";
        break;
      case 429:
        kind = "RATE_LIMITED";
        break;
      default:
        kind = status >= 500 ? "SERVER_ERROR" : "UNEXPECTED_ERROR";
    }

    return new ApiError({
      message,
      kind,
      status,
      details: data,
      fieldErrors,
    });
  }

  static networkError(cause: unknown): ApiError {
    const message =
      cause instanceof Error
        ? cause.message
        : "Network connection failed. Please check your connectivity.";
    return new ApiError({
      message,
      kind: "NETWORK_ERROR",
      cause,
    });
  }

  static unexpected(message: string, cause?: unknown): ApiError {
    return new ApiError({
      message,
      kind: "UNEXPECTED_ERROR",
      cause,
    });
  }
}
