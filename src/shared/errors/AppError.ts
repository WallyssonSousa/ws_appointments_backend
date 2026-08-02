export type ErrorCode =
  | "VALIDATION_ERROR"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "SLOT_UNAVAILABLE"
  | "FEATURE_NOT_ALLOWED"
  | "RATE_LIMITED"
  | "INTERNAL_ERROR"
  | "BAD_REQUEST";

const STATUS_BY_CODE: Record<ErrorCode, number> = {
  VALIDATION_ERROR: 422,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  SLOT_UNAVAILABLE: 409,
  FEATURE_NOT_ALLOWED: 403,
  RATE_LIMITED: 429,
  INTERNAL_ERROR: 500,
  BAD_REQUEST: 400,
};

export class AppError extends Error {
  public readonly code: ErrorCode;
  public readonly statusCode: number;
  public readonly details?: unknown;

  constructor(code: ErrorCode, message: string, details?: unknown) {
    super(message);
    this.code = code;
    this.statusCode = STATUS_BY_CODE[code];
    this.details = details;
    Object.setPrototypeOf(this, AppError.prototype);
  }

  static validation(message = "Dados inválidos", details?: unknown) {
    return new AppError("VALIDATION_ERROR", message, details);
  }

  static unauthorized(message = "Não autenticado") {
    return new AppError("UNAUTHORIZED", message);
  }

  static forbidden(message = "Acesso não permitido") {
    return new AppError("FORBIDDEN", message);
  }

  static notFound(message = "Recurso não encontrado") {
    return new AppError("NOT_FOUND", message);
  }

  static conflict(message = "Conflito de dados") {
    return new AppError("CONFLICT", message);
  }

  static slotUnavailable(message = "Horário não está mais disponível") {
    return new AppError("SLOT_UNAVAILABLE", message);
  }

  static featureNotAllowed(message = "Recurso não disponível no seu plano atual") {
    return new AppError("FEATURE_NOT_ALLOWED", message);
  }

  static badRequest(message = "Requisição inválida") {
    return new AppError("BAD_REQUEST", message);
  }
}
