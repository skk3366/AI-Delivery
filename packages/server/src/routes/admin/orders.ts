import { Router } from 'express';
import { adminAuth, AuthRequest } from '../../middleware/auth.js';
import { Op } from 'sequelize';
import { Order, OrderItem, User, Merchant } from '../../models/index.js';
import { success } from '../../utils/response.js';
import { AppError } from '../../utils/AppError.js';

const router = Router();
router.use(adminAuth);

// GET /api/admin/orders
router.get('/', async (req: AuthRequest, res, next) => {
  try {
    const { page = 1, limit = 10, status, merchantId, userId, startDate, endDate } = req.query;
    const where: any = {};

    if (status) where.status = status;
    if (merchantId) where.merchantId = merchantId;
    if (userId) where.userId = userId;
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt[Op.gte] = new Date(startDate as string);
      if (endDate) {
        const end = new Date(endDate as string);
        end.setDate(end.getDate() + 1);
        where.createdAt[Op.lt] = end;
      }
    }

    const { count, rows } = await Order.findAndCountAll({
      where,
      include: [
        { model: User, as: 'user', attributes: ['id', 'phone', 'nickname'] },
        { model: Merchant, as: 'merchant', attributes: ['id', 'name', 'category'] },
      ],
      order: [['createdAt', 'DESC']],
      limit: Number(limit),
      offset: (Number(page) - 1) * Number(limit),
    });

    success(res, { list: rows, total: count, page: Number(page), limit: Number(limit) });
  } catch (err) { next(err); }
});

// GET /api/admin/orders/:id
router.get('/:id', async (req: AuthRequest, res, next) => {
  try {
    const order = await Order.findOne({
      where: { id: req.params.id },
      include: [
        { model: User, as: 'user', attributes: ['id', 'phone', 'nickname'] },
        { model: Merchant, as: 'merchant', attributes: ['id', 'name', 'category', 'phone'] },
        { model: OrderItem, as: 'items' },
      ],
    });
    if (!order) return next(AppError.notFound('订单不存在'));

    success(res, order);
  } catch (err) { next(err); }
});

export default router;
