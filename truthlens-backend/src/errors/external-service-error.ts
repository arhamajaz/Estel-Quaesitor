import { AppError } from "./app-error";

export class ExternalServiceError extends AppError {
  constructor(
    serviceName: string,
    message: string,
    statusCode = 502,
    details?: unknown
  ) {
    super(
      "EXTERNAL_SERVICE_ERROR",
      `${serviceName} error: ${message}`,
      statusCode,
      details
    );
  }
}

export class ExternalServiceTimeoutError extends AppError {
  constructor(serviceName: string, timeoutMs: number, details?: unknown) {
    super(
      "EXTERNAL_SERVICE_TIMEOUT",
      `${serviceName} timed out after ${timeoutMs}ms`,
      504,
      details
    );
  }
}
