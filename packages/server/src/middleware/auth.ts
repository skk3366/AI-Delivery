import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { User, Merchant } from '../models/index.js';

export interface AuthRequest extends Request {
  user?: User;
  merchant?: Merchant;
}

export function userAuth(req: AuthRequest, res: Response, next: NextFunction) {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) return res.status(401).json({ code: 401, message: '未登录' });
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as { userId: number };
    (async () => {
      const user = await User.findByPk(decoded.userId);
      if (!user) return res.status(401).json({ code: 401, message: '用户不存在' });
      req.user = user;
      next();
    })();
  } catch {
    res.status(401).json({ code: 401, message: 'token 无效或已过期' });
  }
}

export function merchantAuth(req: AuthRequest, res: Response, next: NextFunction) {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) return res.status(401).json({ code: 401, message: '未登录' });
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as { merchantId: number };
    (async () => {
      const merchant = await Merchant.findByPk(decoded.merchantId);
      if (!merchant) return res.status(401).json({ code: 401, message: '商家不存在' });
      req.merchant = merchant;
      next();
    })();
  } catch {
    res.status(401).json({ code: 401, message: 'token 无效或已过期' });
  }
}
