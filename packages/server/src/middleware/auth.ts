import { Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
const { TokenExpiredError } = jwt;
import { User, Merchant, Admin } from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import { verifyToken } from '../utils/jwt.js';
import { AuthRequest } from '../types.js';
export type { AuthRequest } from '../types.js';

export async function userAuth(req: AuthRequest, _res: Response, next: NextFunction) {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) return next(AppError.unauthorized('未登录'));
  try {
    const decoded = verifyToken(token);
    if (!('userId' in decoded)) return next(AppError.unauthorized('令牌类型错误'));
    const user = await User.findByPk(decoded.userId);
    if (!user) return next(AppError.unauthorized('用户不存在'));
    req.user = user;
    next();
  } catch (err) {
    if (err instanceof TokenExpiredError) {
      return next(AppError.unauthorized('登录已过期，请刷新令牌'));
    }
    next(AppError.unauthorized('token 无效'));
  }
}

export async function merchantAuth(req: AuthRequest, _res: Response, next: NextFunction) {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) return next(AppError.unauthorized('未登录'));
  try {
    const decoded = verifyToken(token);
    if (!('merchantId' in decoded)) return next(AppError.unauthorized('令牌类型错误'));
    const merchant = await Merchant.findByPk(decoded.merchantId);
    if (!merchant) return next(AppError.unauthorized('商家不存在'));
    req.merchant = merchant;
    next();
  } catch (err) {
    if (err instanceof TokenExpiredError) {
      return next(AppError.unauthorized('登录已过期，请刷新令牌'));
    }
    next(AppError.unauthorized('token 无效'));
  }
}

export async function adminAuth(req: AuthRequest, _res: Response, next: NextFunction) {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) return next(AppError.unauthorized('未登录'));
  try {
    const decoded = verifyToken(token);
    if (!('adminId' in decoded)) return next(AppError.unauthorized('令牌类型错误'));
    const admin = await Admin.findByPk(decoded.adminId);
    if (!admin) return next(AppError.unauthorized('管理员不存在'));
    if (admin.status === 'disabled') return next(AppError.forbidden('账号已被禁用'));
    req.admin = admin;
    next();
  } catch (err) {
    if (err instanceof TokenExpiredError) {
      return next(AppError.unauthorized('登录已过期，请重新登录'));
    }
    next(AppError.unauthorized('token 无效'));
  }
}
