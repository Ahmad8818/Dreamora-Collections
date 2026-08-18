/**
 * Thrown from services/controllers for any expected failure (validation,
 * not-found, unauthorized, etc). The central error handler middleware
 * knows how to turn this into the standard error response envelope.
 * See CLAUDE.md §9 and §20 for the response shape and security rules
 * (never leak stack traces or raw DB errors to the client).
 */
export class ApiError extends Error {
  public readonly statusCode: number;
  public readonly errors: Array<{ field?: string; message: string }>;
  public readonly isOperational: boolean;

  constructor(
    statusCode: number,
    message: string,
    errors: Array<{ field?: string; message: string }> = [],
  ) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }

  static badRequest(message: string, errors?: Array<{ field?: string; message: string }>) {
    return new ApiError(400, message, errors);
  }
  static unauthorized(message = 'Unauthorized') {
    return new ApiError(401, message);
  }
  static forbidden(message = 'Forbidden') {
    return new ApiError(403, message);
  }
  static notFound(message = 'Not found') {
    return new ApiError(404, message);
  }
  static conflict(message: string) {
    return new ApiError(409, message);
  }
  static internal(message = 'Something went wrong') {
    return new ApiError(500, message);
  }
}
