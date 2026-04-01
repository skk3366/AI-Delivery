import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { User, Merchant } from '../models/index.js';
import { AppError } from '../utils/AppError.js';

export interface AuthRequest extends Request {
  user?: User;
  merchant?: Merchant;
}

export async function userAuth(req: AuthRequest, _res: Response, next: NextFunction) {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) return next(AppError.unauthorized('未登录'));
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as { userId: number };
    const user = await User.findByPk(decoded.userId);
    if (!user) return next(AppError.unauthorized('用户不存在'));
    req.user = user;
    next();
  } catch {
    next(AppError.unauthorized('token 无效或已过期'));
  }
}

export async function merchantAuth(req: AuthRequest, _res: Response, next: NextFunction) {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) return next(AppError.unauthorized('未登录'));
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as { merchantId: number };
    const merchant = await Merchant.findByPk(decoded.merchantId);
    if (!merchant) return next(AppError.unauthorized('商家不存在'));
    req.merchant = merchant;
    next();
  } catch {
    next(AppError.unauthorized('token 无效或已过期'));
  }
}
