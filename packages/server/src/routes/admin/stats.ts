import { Router } from 'express';
import { adminAuth, AuthRequest } from '../../middleware/auth.js';
import { Op, fn, col, literal } from 'sequelize';
import { User, Merchant, Order, Review } from '../../models/index.js';
import { success } from '../../utils/response.js';

const router = Router();
router.use(adminAuth);

// GET /api/admin/stats/overview
router.get('/overview', async (_req: AuthRequest, res, next) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const totalUsers = await User.count();
    const totalMerchants = await Merchant.count();
    const totalOrders = await Order.count({ where: { status: { [Op.ne]: 'cancelled' } } });
    const totalRevenue = await Order.sum('totalAmount', {
      where: { status: { [Op.ne]: 'cancelled' } },
    }) || 0;

    const todayUsers = await User.count({ where: { createdAt: { [Op.gte]: today } } });
    const todayOrders = await Order.count({ where: { createdAt: { [Op.gte]: today } } });
    const todayRevenue = await Order.sum('totalAmount', {
      where: { status: { [Op.ne]: 'cancelled' }, createdAt: { [Op.gte]: today } },
    }) || 0;

    success(res, {
      totalUsers, totalMerchants, totalOrders, totalRevenue,
      todayUsers, todayOrders, todayRevenue,
    });
  } catch (err) { next(err); }
});

// GET /api/admin/stats/trend
router.get('/trend', async (req: AuthRequest, res, next) => {
  try {
    const { period = '7' } = req.query;
    const days = Number(period);
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    startDate.setHours(0, 0, 0, 0);

    const orderTrend = await Order.findAll({
      attributes: [
        [fn('DATE', col('createdAt')), 'date'],
        [fn('COUNT', col('id')), 'orderCount'],
        [fn('SUM', literal('totalAmount')), 'revenue'],
      ],
      where: { status: { [Op.ne]: 'cancelled' }, createdAt: { [Op.gte]: startDate } },
      group: [fn('DATE', col('createdAt'))],
      raw: true,
    });

    const userTrend = await User.findAll({
      attributes: [
        [fn('DATE', col('createdAt')), 'date'],
        [fn('COUNT', col('id')), 'count'],
      ],
      where: { createdAt: { [Op.gte]: startDate } },
      group: [fn('DATE', col('createdAt'))],
      raw: true,
    });

    const userMap = Object.fromEntries(userTrend.map((r: any) => [r.date, Number(r.count)]));
    const trend = orderTrend.map((r: any) => ({
      date: r.date,
      orderCount: Number(r.orderCount),
      revenue: Number(r.revenue) || 0,
      newUsers: userMap[r.date] || 0,
    }));

    success(res, trend);
  } catch (err) { next(err); }
});

// GET /api/admin/stats/top-merchants
router.get('/top-merchants', async (req: AuthRequest, res, next) => {
  try {
    const { limit = 10 } = req.query;

    const topMerchants = await Order.findAll({
      attributes: [
        'merchantId',
        [fn('COUNT', col('id')), 'orderCount'],
        [fn('SUM', literal('totalAmount')), 'revenue'],
      ],
      where: { status: { [Op.ne]: 'cancelled' } },
      group: ['merchantId'],
      order: [[literal('revenue'), 'DESC']],
      limit: Number(limit),
      raw: true,
    });

    const merchantIds = topMerchants.map((r: any) => r.merchantId);
    const merchants = await Merchant.findAll({
      where: { id: merchantIds },
      attributes: ['id', 'name', 'category', 'image'],
    });
    const merchantMap = Object.fromEntries(merchants.map((m) => [m.id, m]));

    const data = topMerchants.map((r: any) => ({
      merchant: merchantMap[r.merchantId],
      orderCount: Number(r.orderCount),
      revenue: Number(r.revenue) || 0,
    }));

    success(res, data);
  } catch (err) { next(err); }
});

export default router;
