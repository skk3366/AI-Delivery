import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import { app, loginTestUser, loginMerchant } from './helper.js';
import { Order, OrderItem, Merchant, Dish, Category, User } from '../models/index.js';

describe('Orders API', () => {
  let userToken: string;
  let merchantToken: string;

  beforeAll(async () => {
    userToken = await loginTestUser('13900005555');
    merchantToken = await loginMerchant();
  });

  describe('POST /api/orders', () => {
    it('should create an order', async () => {
      const res = await request(app)
        .post('/api/orders')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          merchantId: 1,
          items: [{ dishId: 1, name: '经典汉堡', price: 25, quantity: 2 }],
          address: { label: '家', name: '测试', phone: '13900005555', detail: '测试地址' },
        });
      expect(res.status).toBe(200);
      expect(res.body.data.orderId).toBeDefined();
      expect(res.body.data.totalAmount).toBeGreaterThan(0);
    });

    it('should reject without auth', async () => {
      const res = await request(app)
        .post('/api/orders')
        .send({ merchantId: 1, items: [], address: {} });
      expect(res.status).toBe(401);
    });

    it('should reject invalid address', async () => {
      const res = await request(app)
        .post('/api/orders')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          merchantId: 1,
          items: [{ dishId: 1, name: '汉堡', price: 25, quantity: 1 }],
          address: { name: '测试' },
        });
      expect(res.status).toBe(400);
    });
  });

  describe('GET /api/orders', () => {
    it('should return order list', async () => {
      const res = await request(app)
        .get('/api/orders')
        .set('Authorization', `Bearer ${userToken}`);
      expect(res.status).toBe(200);
      expect(res.body.data.list).toBeInstanceOf(Array);
      expect(res.body.data.total).toBeGreaterThanOrEqual(0);
    });
  });

  describe('POST /api/orders/:id/cancel', () => {
    let orderId: number;

    it('should cancel a pending order', async () => {
      // Create a new order
      const createRes = await request(app)
        .post('/api/orders')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          merchantId: 1,
          items: [{ dishId: 1, name: '经典汉堡', price: 25, quantity: 1 }],
          address: { label: '公司', name: '测试', phone: '13900005555', detail: '公司地址' },
        });
      orderId = createRes.body.data.orderId;

      const cancelRes = await request(app)
        .post(`/api/orders/${orderId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.data.status).toBe('cancelled');
    });

    it('should reject cancelling already cancelled order', async () => {
      const res = await request(app)
        .post(`/api/orders/${orderId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(res.status).toBe(400);
    });
  });
});
