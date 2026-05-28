import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import { app, loginTestUser, loginMerchant } from './helper.js';
import { Review, Order } from '../models/index.js';

describe('Integration: Full Order Lifecycle', () => {
  let userToken: string;
  let merchantToken: string;
  let orderId: number;

  beforeAll(async () => {
    userToken = await loginTestUser('13900003333');
    merchantToken = await loginMerchant();
  });

  it('Step 1: User creates an order', async () => {
    const res = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        merchantId: 1,
        items: [
          { dishId: 1, name: '经典汉堡', price: 25, quantity: 2 },
          { dishId: 2, name: '双层芝士汉堡', price: 35, quantity: 1 },
        ],
        address: { label: '家', name: '张三', phone: '13900003333', detail: '北京市朝阳区xxx' },
        remark: '不要洋葱',
      });
    expect(res.status).toBe(200);
    expect(res.body.data.orderId).toBeDefined();
    expect(res.body.data.orderNo).toBeDefined();
    orderId = res.body.data.orderId;
  });

  it('Step 2: User can view their order', async () => {
    const res = await request(app)
      .get(`/api/orders/${orderId}`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('pending_payment');
    expect(res.body.data.items.length).toBe(2);
    expect(res.body.data.remark).toBe('不要洋葱');
  });

  it('Step 3: Merchant marks order as paid', async () => {
    const res = await request(app)
      .put(`/api/merchant/orders/${orderId}/status`)
      .set('Authorization', `Bearer ${merchantToken}`)
      .send({ status: 'paid' });
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('paid');
  });

  it('Step 4: Merchant accepts order', async () => {
    const res = await request(app)
      .put(`/api/merchant/orders/${orderId}/status`)
      .set('Authorization', `Bearer ${merchantToken}`)
      .send({ status: 'accepted' });
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('accepted');
  });

  it('Step 5: Merchant starts preparing', async () => {
    const res = await request(app)
      .put(`/api/merchant/orders/${orderId}/status`)
      .set('Authorization', `Bearer ${merchantToken}`)
      .send({ status: 'preparing' });
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('preparing');
  });

  it('Step 6: Merchant starts delivering', async () => {
    const res = await request(app)
      .put(`/api/merchant/orders/${orderId}/status`)
      .set('Authorization', `Bearer ${merchantToken}`)
      .send({ status: 'delivering' });
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('delivering');
  });

  it('Step 7: Merchant completes order', async () => {
    const res = await request(app)
      .put(`/api/merchant/orders/${orderId}/status`)
      .set('Authorization', `Bearer ${merchantToken}`)
      .send({ status: 'completed' });
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('completed');
    expect(res.body.data.completedAt).toBeDefined();
  });

  it('Step 8: User creates a review', async () => {
    const res = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        orderId,
        merchantId: 1,
        rating: 5,
        content: '非常好吃，配送也快！',
        images: [],
      });
    expect(res.status).toBe(200);
    expect(res.body.data.rating).toBe(5);
    expect(res.body.data.content).toBe('非常好吃，配送也快！');
  });

  it('Step 9: Duplicate review is rejected', async () => {
    const res = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        orderId,
        merchantId: 1,
        rating: 3,
        content: '重复评价',
      });
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/已评价/);
  });

  it('Step 10: Reviews can be listed for merchant', async () => {
    const res = await request(app)
      .get('/api/reviews/1');
    expect(res.status).toBe(200);
    expect(res.body.data.list.length).toBeGreaterThanOrEqual(1);
  });
});

describe('Integration: Error Scenarios', () => {
  it('Unauthenticated access to protected routes returns 401', async () => {
    const res = await request(app).get('/api/users/profile');
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('User cannot access merchant admin routes', async () => {
    const token = await loginTestUser('13900002222');
    const res = await request(app)
      .get('/api/merchant/orders')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(401);
  });

  it('Creating order with non-existent merchant returns error', async () => {
    const token = await loginTestUser('13900001111');
    const res = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${token}`)
      .send({
        merchantId: 99999,
        items: [{ dishId: 1, name: '汉堡', price: 25, quantity: 1 }],
        address: { label: '家', name: '测试', phone: '13900001111', detail: '地址' },
      });
    expect(res.status).toBeGreaterThanOrEqual(400);
    expect(res.body.success).toBeFalsy();
  });
});
