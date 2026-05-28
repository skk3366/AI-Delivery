import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export interface UserPayload { userId: number }
export interface MerchantPayload { merchantId: number }
export interface AdminPayload { adminId: number }

export function generateAccessToken(payload: UserPayload | MerchantPayload | AdminPayload): string {
  return jwt.sign(payload, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES_IN });
}

export function generateRefreshToken(payload: UserPayload | MerchantPayload | AdminPayload): string {
  return jwt.sign(payload, env.JWT_SECRET, { expiresIn: env.JWT_REFRESH_EXPIRES_IN });
}

export function verifyToken(token: string): UserPayload | MerchantPayload | AdminPayload {
  return jwt.verify(token, env.JWT_SECRET) as UserPayload | MerchantPayload | AdminPayload;
}
