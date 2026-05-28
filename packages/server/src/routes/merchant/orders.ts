import { Router } from 'express';
import { merchantAuth, AuthRequest } from '../../middleware/auth.js';
import { Order, OrderItem, User } from '../../models/index.js';
import { success, fail } from '../../utils/response.js';
import { getIO } from '../../config/socket.js';
import { validate } from '../../middleware/validate.js';
import { updateOrderStatusSchema } from '../../schemas/index.js';
import { canTransition } from '../../utils/orderStatus.js';

const router = Router();
router.use(merchantAuth);

/**
 * @swagger
 * /api/merchant/orders:
 *   get:
 *     tags: [Merchant Admin]
 *     summary: 获取商家订单列表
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
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: 商家订单列表
 */
router.get('/', async (req: AuthRequest, res) => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 10;
  const status = req.query.status as string;

  const where: any = { merchantId: req.merchant.id };
  if (status) where.status = status;

  const { rows, count } = await Order.findAndCountAll({
    where,
    offset: (page - 1) * limit,
    limit,
    order: [['createdAt', 'DESC']],
    include: [
      { model: OrderItem, as: 'items' },
      { model: User, as: 'user', attributes: ['nickname', 'phone'] },
    ],
  });

  success(res, { list: rows, total: count, page, limit });
});

/**
 * @swagger
 * /api/merchant/orders/{id}/status:
 *   put:
 *     tags: [Merchant Admin]
 *     summary: 更新订单状态
 *     description: 按状态流转规则更新：paid→accepted→preparing→delivering→completed
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         schema: { type: integer }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [status]
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [paid, accepted, preparing, delivering, completed, cancelled]
 *     responses:
 *       200:
 *         description: 状态更新成功
 *       400:
 *         description: 非法状态流转
 */
router.put('/:id/status', validate(updateOrderStatusSchema), async (req: AuthRequest, res) => {
  const order = await Order.findOne({
    where: { id: req.params.id, merchantId: req.merchant.id },
    include: [{ model: OrderItem, as: 'items' }],
  });
  if (!order) return fail(res, '订单不存在');

  const { status } = req.body;
  const currentStatus = order.status as string;

  if (!canTransition(currentStatus, status)) {
    return fail(res, `不能从 ${currentStatus} 变为 ${status}`);
  }

  const updates: any = { status };
  if (status === 'completed') updates.completedAt = new Date();

  await order.update(updates);

  const io = getIO();
  if (io) {
    io.to(`user_${order.userId}`).emit('order_status_changed', {
      orderId: order.id, orderNo: order.orderNo, status,
    });
  }

  success(res, order);
});

export default router;
