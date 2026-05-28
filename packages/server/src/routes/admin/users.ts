import { Router } from 'express';
import { adminAuth, AuthRequest } from '../../middleware/auth.js';
import { Op } from 'sequelize';
import { User, Order, Review } from '../../models/index.js';
import { success } from '../../utils/response.js';
import { AppError } from '../../utils/AppError.js';

const router = Router();
router.use(adminAuth);

// GET /api/admin/users
router.get('/', async (req: AuthRequest, res, next) => {
  try {
    const { page = 1, limit = 10, keyword } = req.query;
    const where: any = {};
    if (keyword) {
      where[Op.or] = [
        { phone: { [Op.like]: `%${keyword}%` } },
        { nickname: { [Op.like]: `%${keyword}%` } },
      ];
    }

    const { count, rows } = await User.findAndCountAll({
      where,
      attributes: { exclude: ['addresses'] },
      order: [['createdAt', 'DESC']],
      limit: Number(limit),
      offset: (Number(page) - 1) * Number(limit),
    });

    // Attach order count for each user
    const userIds = rows.map((u) => u.id);
    const orderCounts = await Order.findAll({
      attributes: ['userId', [Op.fn('COUNT', Op.col('id')), 'orderCount']],
      where: { userId: userIds },
      group: ['userId'],
      raw: true,
    });
    const countMap = Object.fromEntries(orderCounts.map((r: any) => [r.userId, r.orderCount]));

    const data = rows.map((u) => ({
      ...u.toJSON(),
      orderCount: countMap[u.id] || 0,
    }));

    success(res, { list: data, total: count, page: Number(page), limit: Number(limit) });
  } catch (err) { next(err); }
});

// GET /api/admin/users/:id
router.get('/:id', async (req: AuthRequest, res, next) => {
  try {
    const user = await User.findByPk(req.params.id);
    if (!user) return next(AppError.notFound('用户不存在'));

    const recentOrders = await Order.findAll({
      where: { userId: user.id },
      include: [{ model: require('../../models/index.js').Merchant, as: 'merchant', attributes: ['id', 'name'] }],
      order: [['createdAt', 'DESC']],
      limit: 20,
    });

    const reviews = await Review.findAll({
      where: { userId: user.id },
      order: [['createdAt', 'DESC']],
      limit: 10,
    });

    success(res, { user, recentOrders, reviews });
  } catch (err) { next(err); }
});

// GET /api/admin/users/:id/orders
router.get('/:id/orders', async (req: AuthRequest, res, next) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const user = await User.findByPk(req.params.id);
    if (!user) return next(AppError.notFound('用户不存在'));

    const { count, rows } = await Order.findAndCountAll({
      where: { userId: user.id },
      include: [{ model: require('../../models/index.js').Merchant, as: 'merchant', attributes: ['id', 'name'] }],
      order: [['createdAt', 'DESC']],
      limit: Number(limit),
      offset: (Number(page) - 1) * Number(limit),
    });

    success(res, { list: rows, total: count, page: Number(page), limit: Number(limit) });
  } catch (err) { next(err); }
});

// GET /api/admin/users/:id/reviews
router.get('/:id/reviews', async (req: AuthRequest, res, next) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const user = await User.findByPk(req.params.id);
    if (!user) return next(AppError.notFound('用户不存在'));

    const { count, rows } = await Review.findAndCountAll({
      where: { userId: user.id },
      include: [{ model: require('../../models/index.js').Merchant, as: 'merchant', attributes: ['id', 'name'] }],
      order: [['createdAt', 'DESC']],
      limit: Number(limit),
      offset: (Number(page) - 1) * Number(limit),
    });

    success(res, { list: rows, total: count, page: Number(page), limit: Number(limit) });
  } catch (err) { next(err); }
});

export default router;
