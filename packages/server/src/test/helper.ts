import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { sequelize } from '../config/database.js';
import authRoutes from '../routes/auth.js';
import userRoutes from '../routes/users.js';
import orderRoutes from '../routes/orders.js';
import reviewRoutes from '../routes/reviews.js';
import merchantPublicRoutes from '../routes/merchants.js';
import merchantRoutes from '../routes/merchant/index.js';
import paymentRoutes from '../routes/payment.js';
import { errorHandler } from '../middleware/error.js';
import { SmsCode, User, Merchant } from '../models/index.js';

export function createApp() {
  const app = express();
  app.use(helmet({ contentSecurityPolicy: false }));
  app.use(cors({ origin: ['http://localhost:5173', 'http://localhost:5174'], credentials: true }));
  app.use(express.json());
  app.use(cookieParser());
  app.use('/api/auth', authRoutes);
  app.use('/api/merchants', merchantPublicRoutes);
  app.use('/api/users', userRoutes);
  app.use('/api/orders', orderRoutes);
  app.use('/api/reviews', reviewRoutes);
  app.use('/api/payment', paymentRoutes);
  app.use('/api/merchant', merchantRoutes);
  app.use(errorHandler);
  return app;
}

export const app = createApp();

/** Register a test user and return login credentials */
export async function createTestUser(phone = '13900000001') {
  await User.destroy({ where: { phone } });
  const user = await User.create({ phone });
  return { user, phone };
}

/** Send SMS code and login, return accessToken */
export async function loginTestUser(phone = '13900000001') {
  await SmsCode.destroy({ where: { phone } });
  await SmsCode.create({
    phone,
    code: '1234',
    expiresAt: new Date(Date.now() + 5 * 60 * 1000),
  });
  const res = await request(app)
    .post('/api/auth/login')
    .send({ phone, code: '1234' });
  return res.body.data.token;
}

/** Login as seed merchant (汉堡王) */
export async function loginMerchant() {
  const res = await request(app)
    .post('/api/auth/login')
    .send({ phone: '13800001111', password: '123456', role: 'merchant' });
  return res.body.data.token;
}
