import { Router } from 'express';
import { userAuth, AuthRequest } from '../middleware/auth.js';
import { Order } from '../models/index.js';
import { success, fail } from '../utils/response.js';
import { getIO } from '../config/socket.js';

const router = Router();
router.use(userAuth);

// POST /api/payment/create
router.post('/create', async (req: AuthRequest, res) => {
  const { orderId } = req.body;
  const order = await Order.findOne({ where: { id: orderId, userId: req.user!.id } });
  if (!order) return fail(res, '订单不存在');
  if (order.status !== 'pending_payment') return fail(res, '订单状态不正确');

  const paymentId = 'PAY' + Date.now();
  success(res, { paymentId, amount: Number(order.totalAmount) + Number(order.deliveryFee) });
});

// POST /api/payment/callback
router.post('/callback', async (req: AuthRequest, res) => {
  const { orderId } = req.body;
  const order = await Order.findOne({ where: { id: orderId, userId: req.user!.id } });
  if (!order) return fail(res, '订单不存在');
  if (order.status !== 'pending_payment') return fail(res, '订单状态不正确');

  await order.update({ status: 'paid', paidAt: new Date() });

  const io = getIO();
  if (io) {
    io.to(`merchant_${order.merchantId}`).emit('new_order', {
      orderId: order.id, orderNo: order.orderNo,
    });
  }

  success(res, { status: 'paid' });
});

export default router;
