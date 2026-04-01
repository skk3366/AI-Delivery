import { Request, Response, NextFunction } from 'express';
import { AppError } from '../utils/AppError.js';

export function errorHandler(err: Error, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof AppError) {
    const response: Record<string, unknown> = {
      success: false,
      code: err.code,
      message: err.message,
    };
    if (err.details) {
      response.errors = err.details;
    }
    res.status(err.statusCode).json(response);
    return;
  }

  // Sequelize validation error
  if (err.name === 'SequelizeValidationError') {
    res.status(400).json({
      success: false,
      code: 400,
      message: '数据验证失败',
      errors: (err as unknown as { errors: { message: string; path: string }[] }).errors.map(e => ({
        field: e.path,
        message: e.message,
      })),
    });
    return;
  }

  // Sequelize unique constraint error
  if (err.name === 'SequelizeUniqueConstraintError') {
    res.status(409).json({
      success: false,
      code: 409,
      message: '数据重复，请检查输入',
    });
    return;
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    res.status(401).json({
      success: false,
      code: 401,
      message: '无效的认证令牌',
    });
    return;
  }

  if (err.name === 'TokenExpiredError') {
    res.status(401).json({
      success: false,
      code: 401,
      message: '认证令牌已过期',
    });
    return;
  }

  // Unknown errors
  console.error('Unhandled error:', err);

  const isDev = process.env.NODE_ENV !== 'production';
  res.status(500).json({
    success: false,
    code: 500,
    message: '服务器内部错误',
    ...(isDev && { stack: err.stack }),
  });
}
