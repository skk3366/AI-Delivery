import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import { app, loginMerchant, loginTestUser } from './helper.js';
import { Order, User } from '../models/index.js';

describe('Merchant Admin API', () => {
  let merchantToken: string;
  let userToken: string;
  let orderId: number;

  beforeAll(async () => {
    merchantToken = await loginMerchant();
    userToken = await loginTestUser('13900004444');
  });

  describe('GET /api/merchant/orders', () => {
    it('should return merchant order list', async () => {
      const res = await request(app)
        .get('/api/merchant/orders')
        .set('Authorization', `Bearer ${merchantToken}`);
      expect(res.status).toBe(200);
      expect(res.body.data.list).toBeInstanceOf(Array);
    });

    it('should reject without merchant auth', async () => {
      const res = await request(app)
        .get('/api/merchant/orders')
        .set('Authorization', `Bearer ${userToken}`);
      expect(res.status).toBe(401);
    });
  });

  describe('PUT /api/merchant/orders/:id/status', () => {
    beforeAll(async () => {
      // Create an order for status flow testing
      const createRes = await request(app)
        .post('/api/orders')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          merchantId: 1,
          items: [{ dishId: 1, name: '经典汉堡', price: 25, quantity: 1 }],
          address: { label: '家', name: '测试', phone: '13900004444', detail: '地址' },
        });
      orderId = createRes.body.data.orderId;
    });

    it('should update order status (paid → accepted)', async () => {
      // First mark as paid
      await request(app)
        .put(`/api/merchant/orders/${orderId}/status`)
        .set('Authorization', `Bearer ${merchantToken}`)
        .send({ status: 'paid' });

      const res = await request(app)
        .put(`/api/merchant/orders/${orderId}/status`)
        .set('Authorization', `Bearer ${merchantToken}`)
        .send({ status: 'accepted' });
      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe('accepted');
    });

    it('should reject invalid status transition', async () => {
      const res = await request(app)
        .put(`/api/merchant/orders/${orderId}/status`)
        .set('Authorization', `Bearer ${merchantToken}`)
        .send({ status: 'paid' }); // accepted → paid is invalid
      expect(res.status).toBe(400);
    });
  });
});
