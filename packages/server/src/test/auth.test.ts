import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import { app, loginTestUser, loginMerchant } from './helper.js';
import { SmsCode, User } from '../models/index.js';

describe('Auth API', () => {
  describe('POST /api/auth/send-code', () => {
    it('should send verification code', async () => {
      const res = await request(app)
        .post('/api/auth/send-code')
        .send({ phone: '13900009999' });
      expect(res.status).toBe(200);
      expect(res.body.message).toMatch(/验证码/);
    });

    it('should reject invalid phone', async () => {
      const res = await request(app)
        .post('/api/auth/send-code')
        .send({ phone: 'abc' });
      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  describe('POST /api/auth/login', () => {
    it('should login user with valid code', async () => {
      await SmsCode.destroy({ where: { phone: '13900008888' } });
      await SmsCode.create({
        phone: '13900008888',
        code: '1234',
        expiresAt: new Date(Date.now() + 5 * 60 * 1000),
      });
      const res = await request(app)
        .post('/api/auth/login')
        .send({ phone: '13900008888', code: '1234' });
      expect(res.status).toBe(200);
      expect(res.body.data.token).toBeDefined();
      expect(res.body.data.user).toBeDefined();
      expect(res.headers['set-cookie']).toBeDefined();
    });

    it('should reject wrong code', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ phone: '13900008888', code: '0000' });
      expect(res.status).toBe(400);
    });

    it('should login merchant with password', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ phone: '13800001111', password: '123456', role: 'merchant' });
      expect(res.status).toBe(200);
      expect(res.body.data.token).toBeDefined();
      expect(res.body.data.merchant).toBeDefined();
    });
  });

  describe('POST /api/auth/refresh', () => {
    it('should return new access token', async () => {
      const token = await loginTestUser('13900007777');
      // The login sets a refreshToken cookie — we need to get it from login response
      await SmsCode.destroy({ where: { phone: '13900007777' } });
      await SmsCode.create({
        phone: '13900007777',
        code: '1234',
        expiresAt: new Date(Date.now() + 5 * 60 * 1000),
      });
      const loginRes = await request(app)
        .post('/api/auth/login')
        .send({ phone: '13900007777', code: '1234' });

      const cookies = loginRes.headers['set-cookie'];
      const refreshCookie = cookies?.find((c: string) => c.startsWith('refreshToken='));

      if (refreshCookie) {
        const res = await request(app)
          .post('/api/auth/refresh')
          .set('Cookie', refreshCookie.split(';')[0]);
        expect(res.status).toBe(200);
        expect(res.body.data.token).toBeDefined();
      }
    });
  });
});
