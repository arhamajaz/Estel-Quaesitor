import { AppError } from "./app-error";

export class AuthenticationError extends AppError {
  constructor(message = "Authentication required", details?: unknown) {
    super("AUTHENTICATION_ERROR", message, 401, details);
  }
}

export class ConflictError extends AppError {
  constructor(message: string, details?: unknown) {
    super("CONFLICT_ERROR", message, 409, details);
  }
}
