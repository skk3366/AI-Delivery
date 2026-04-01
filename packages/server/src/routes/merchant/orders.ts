import { Router } from 'express';
import { merchantAuth, AuthRequest } from '../../middleware/auth.js';
import { Order, OrderItem, User } from '../../models/index.js';
import { success, fail } from '../../utils/response.js';
import { getIO } from '../../config/socket.js';
import { validate } from '../../middleware/validate.js';
import { updateOrderStatusSchema } from '../../schemas/index.js';

const ORDER_STATUS_FLOW: string[][] = [
  ['pending_payment', 'paid', 'accepted', 'preparing', 'delivering', 'completed'],
  ['pending_payment', 'cancelled'],
  ['paid', 'cancelled'],
];

const router = Router();
router.use(merchantAuth);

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

router.put('/:id/status', validate(updateOrderStatusSchema), async (req: AuthRequest, res) => {
  const order = await Order.findOne({
    where: { id: req.params.id, merchantId: req.merchant.id },
    include: [{ model: OrderItem, as: 'items' }],
  });
  if (!order) return fail(res, '订单不存在');

  const { status } = req.body;
  const currentStatus = order.status as string;

  const validTransition = ORDER_STATUS_FLOW.some(flow => {
    const fromIdx = flow.indexOf(currentStatus);
    return fromIdx !== -1 && flow[fromIdx + 1] === status;
  });

  if (!validTransition) return fail(res, `不能从 ${currentStatus} 变为 ${status}`);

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
