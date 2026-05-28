import { Router } from 'express';
import { userAuth, AuthRequest } from '../middleware/auth.js';
import { Order, OrderItem, Merchant } from '../models/index.js';
import { success, fail } from '../utils/response.js';
import { AppError } from '../utils/AppError.js';
import { generateOrderNo } from '../utils/orderNo.js';
import { validate } from '../middleware/validate.js';
import { createOrderSchema } from '../schemas/index.js';
import { getIO } from '../config/socket.js';
import { canTransition } from '../utils/orderStatus.js';

const router = Router();
router.use(userAuth);

/**
 * @swagger
 * /api/orders:
 *   post:
 *     tags: [Order]
 *     summary: 创建订单
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [merchantId, items, address]
 *             properties:
 *               merchantId: { type: integer, example: 1 }
 *               items:
 *                 type: array
 *                 items:
 *                   type: object
 *                   required: [dishId, name, price, quantity]
 *                   properties:
 *                     dishId: { type: integer }
 *                     name: { type: string }
 *                     price: { type: number }
 *                     quantity: { type: integer }
 *               address:
 *                 type: object
 *                 required: [label, name, phone, detail]
 *                 properties:
 *                   label: { type: string, example: "家" }
 *                   name: { type: string }
 *                   phone: { type: string }
 *                   detail: { type: string }
 *               remark: { type: string }
 *     responses:
 *       200:
 *         description: 订单创建成功
 */
// POST /api/orders
router.post('/', validate(createOrderSchema), async (req: AuthRequest, res) => {
  const { merchantId, items, address, remark } = req.body;

  const merchant = await Merchant.findByPk(merchantId);
  if (!merchant) return fail(res, '商家不存在');

  const totalAmount = items.reduce((sum: number, item: any) => sum + item.price * item.quantity, 0);
  const deliveryFee = Number(merchant.deliveryFee);

  const order = await Order.create({
    orderNo: generateOrderNo(),
    userId: req.user!.id,
    merchantId,
    status: 'pending_payment',
    totalAmount,
    deliveryFee,
    address,
    remark: remark || '',
  });

  await OrderItem.bulkCreate(
    items.map((item: any) => ({
      orderId: order.id,
      dishId: item.dishId,
      dishName: item.name,
      price: item.price,
      quantity: item.quantity,
    }))
  );

  success(res, { orderNo: order.orderNo, orderId: order.id, totalAmount: totalAmount + deliveryFee });
});

/**
 * @swagger
 * /api/orders:
 *   get:
 *     tags: [Order]
 *     summary: 获取用户订单列表
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - name: page
 *         in: query
 *         schema: { type: integer, default: 1 }
 *       - name: limit
 *         in: query
 *         schema: { type: integer, default: 10 }
 *       - name: status
 *         in: query
 *         schema: { type: string, enum: [pending_payment,paid,accepted,preparing,delivering,completed,cancelled] }
 *     responses:
 *       200:
 *         description: 订单列表
 */
// GET /api/orders
router.get('/', async (req: AuthRequest, res) => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 10;
  const status = req.query.status as string;

  const where: any = { userId: req.user!.id };
  if (status) where.status = status;

  const { rows, count } = await Order.findAndCountAll({
    where,
    offset: (page - 1) * limit,
    limit,
    order: [['createdAt', 'DESC']],
    include: [
      { model: Merchant, as: 'merchant', attributes: ['id', 'name', 'image'] },
      { model: OrderItem, as: 'items' },
    ],
  });

  success(res, { list: rows, total: count, page, limit });
});

/**
 * @swagger
 * /api/orders/{id}:
 *   get:
 *     tags: [Order]
 *     summary: 获取订单详情
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200:
 *         description: 订单详情
 *       404:
 *         description: 订单不存在
 */
// GET /api/orders/:id
router.get('/:id', async (req: AuthRequest, res) => {
  const order = await Order.findOne({
    where: { id: req.params.id, userId: req.user!.id },
    include: [
      { model: Merchant, as: 'merchant' },
      { model: OrderItem, as: 'items' },
    ],
  });
  if (!order) return fail(res, '订单不存在', 404);
  success(res, order);
});

/**
 * @swagger
 * /api/orders/{id}/cancel:
 *   post:
 *     tags: [Order]
 *     summary: 取消订单
 *     description: 仅 pending_payment 和 paid 状态的订单可取消
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200:
 *         description: 取消成功
 *       400:
 *         description: 当前状态不允许取消
 *       404:
 *         description: 订单不存在
 */
// POST /api/orders/:id/cancel
router.post('/:id/cancel', async (req: AuthRequest, res, next) => {
  try {
    const order = await Order.findOne({
      where: { id: req.params.id, userId: req.user!.id },
      include: [{ model: Merchant, as: 'merchant', attributes: ['id', 'name'] }],
    });
    if (!order) return next(AppError.notFound('订单不存在'));

    if (!canTransition(order.status, 'cancelled')) {
      return next(AppError.badRequest(`当前状态(${order.status})的订单无法取消`));
    }

    await order.update({ status: 'cancelled' });

    // Notify merchant via Socket.IO
    const io = getIO();
    if (io) {
      io.to(`merchant_${order.merchantId}`).emit('order_cancelled', {
        orderId: order.id,
        orderNo: order.orderNo,
        userId: order.userId,
      });
    }

    success(res, { orderId: order.id, status: 'cancelled' });
  } catch (err) {
    next(err);
  }
});

export default router;
