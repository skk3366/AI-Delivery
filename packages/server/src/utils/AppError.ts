export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: number;
  public readonly details?: unknown[];

  constructor(message: string, statusCode: number, code?: number, details?: unknown[]) {
    super(message);
    this.statusCode = statusCode;
    this.code = code || statusCode;
    this.details = details;
    this.name = this.constructor.name;
    Error.captureStackTrace(this, this.constructor);
  }

  static badRequest(message: string, details?: unknown[]) {
    return new AppError(message, 400, 400, details);
  }

  static unauthorized(message = '未授权，请先登录') {
    return new AppError(message, 401, 401);
  }

  static forbidden(message = '没有权限执行此操作') {
    return new AppError(message, 403, 403);
  }

  static notFound(message = '资源不存在') {
    return new AppError(message, 404, 404);
  }

  static conflict(message: string) {
    return new AppError(message, 409, 409);
  }

  static tooManyRequests(message = '请求过于频繁，请稍后再试') {
    return new AppError(message, 429, 429);
  }

  static internal(message = '服务器内部错误') {
    return new AppError(message, 500, 500);
  }
}
