import rateLimit from 'express-rate-limit';
import { AppError } from '../utils/AppError.js';

export const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  handler: () => {
    throw AppError.tooManyRequests();
  },
});

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  handler: () => {
    throw AppError.tooManyRequests('登录尝试次数过多，请15分钟后再试');
  },
});

export const orderLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  handler: () => {
    throw AppError.tooManyRequests('下单请求过于频繁，请稍后再试');
  },
});
