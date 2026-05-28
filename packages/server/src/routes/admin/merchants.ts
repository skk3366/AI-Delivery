import { Router } from 'express';
import { adminAuth, AuthRequest } from '../../middleware/auth.js';
import { Op, fn, col, literal } from 'sequelize';
import { Merchant, Order, Category, Dish, Review } from '../../models/index.js';
import { success } from '../../utils/response.js';
import { AppError } from '../../utils/AppError.js';

const router = Router();
router.use(adminAuth);

// GET /api/admin/merchants
router.get('/', async (req: AuthRequest, res, next) => {
  try {
    const { page = 1, limit = 10, keyword, status, category } = req.query;
    const where: any = {};
    if (keyword) {
      where[Op.or] = [
        { name: { [Op.like]: `%${keyword}%` } },
        { phone: { [Op.like]: `%${keyword}%` } },
      ];
    }
    if (status) where.status = status;
    if (category) where.category = category;

    const { count, rows } = await Merchant.findAndCountAll({
      where,
      attributes: { exclude: ['password'] },
      order: [['createdAt', 'DESC']],
      limit: Number(limit),
      offset: (Number(page) - 1) * Number(limit),
    });

    // Attach stats for each merchant
    const merchantIds = rows.map((m) => m.id);
    const stats = await Order.findAll({
      attributes: [
        'merchantId',
        [fn('COUNT', col('id')), 'orderCount'],
        [fn('SUM', literal('totalAmount')), 'revenue'],
      ],
      where: {
        merchantId: merchantIds,
        status: { [Op.ne]: 'cancelled' },
      },
      group: ['merchantId'],
      raw: true,
    });
    const statsMap = Object.fromEntries(stats.map((r: any) => [
      r.merchantId,
      { orderCount: Number(r.orderCount) || 0, revenue: Number(r.revenue) || 0 },
    ]));

    const data = rows.map((m) => ({
      ...m.toJSON(),
      orderCount: statsMap[m.id]?.orderCount || 0,
      revenue: statsMap[m.id]?.revenue || 0,
    }));

    success(res, { list: data, total: count, page: Number(page), limit: Number(limit) });
  } catch (err) { next(err); }
});

// GET /api/admin/merchants/:id
router.get('/:id', async (req: AuthRequest, res, next) => {
  try {
    const merchant = await Merchant.findByPk(req.params.id, {
      attributes: { exclude: ['password'] },
      include: [
        {
          model: Category,
          as: 'categories',
          include: [{ model: Dish, as: 'dishes' }],
          order: [['sortOrder', 'ASC']],
        },
      ],
    });
    if (!merchant) return next(AppError.notFound('商家不存在'));

    const orderStats = await Order.findOne({
      attributes: [
        [fn('COUNT', col('id')), 'totalOrders'],
        [fn('SUM', literal('totalAmount')), 'totalRevenue'],
      ],
      where: { merchantId: merchant.id, status: { [Op.ne]: 'cancelled' } },
      raw: true,
    });

    const recentOrders = await Order.findAll({
      where: { merchantId: merchant.id },
      include: [
        { model: require('../../models/index.js').User, as: 'user', attributes: ['id', 'phone', 'nickname'] },
      ],
      order: [['createdAt', 'DESC']],
      limit: 20,
    });

    const reviewStats = await Review.findOne({
      attributes: [
        [fn('AVG', col('rating')), 'avgRating'],
        [fn('COUNT', col('id')), 'reviewCount'],
      ],
      where: { merchantId: merchant.id },
      raw: true,
    });

    success(res, {
      merchant,
      stats: {
        totalOrders: Number(orderStats?.totalOrders) || 0,
        totalRevenue: Number(orderStats?.totalRevenue) || 0,
        avgRating: Number(reviewStats?.avgRating) || 0,
        reviewCount: Number(reviewStats?.reviewCount) || 0,
      },
      recentOrders,
    });
  } catch (err) { next(err); }
});

// PUT /api/admin/merchants/:id/status
router.put('/:id/status', async (req: AuthRequest, res, next) => {
  try {
    const { status } = req.body;
    const validStatuses = ['open', 'closed', 'pending', 'rejected'];
    if (!validStatuses.includes(status)) {
      return next(AppError.badRequest('无效的状态'));
    }

    const merchant = await Merchant.findByPk(req.params.id);
    if (!merchant) return next(AppError.notFound('商家不存在'));

    await merchant.update({ status });
    success(res, { id: merchant.id, status: merchant.status });
  } catch (err) { next(err); }
});

export default router;
