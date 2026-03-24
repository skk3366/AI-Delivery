import { Router } from 'express';
import { merchantAuth, AuthRequest } from '../../middleware/auth.js';
import { Op, fn, col, literal } from 'sequelize';
import { Order } from '../../models/index.js';
import { success } from '../../utils/response.js';

const router = Router();
router.use(merchantAuth);

router.get('/', async (req: AuthRequest, res) => {
  const mid = req.merchant.id;
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const todayOrders = await Order.count({ where: { merchantId: mid, createdAt: { [Op.gte]: today } } });
  const todayRevenue = await Order.sum('totalAmount', {
    where: { merchantId: mid, status: { [Op.ne]: 'cancelled' }, createdAt: { [Op.gte]: today } },
  }) || 0;

  const pendingOrders = await Order.count({
    where: { merchantId: mid, status: { [Op.in]: ['pending_payment', 'paid'] } },
  });

  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
  sevenDaysAgo.setHours(0, 0, 0, 0);

  const dailyRevenue = await Order.findAll({
    attributes: [
      [fn('DATE', col('createdAt')), 'date'],
      [fn('SUM', literal('totalAmount')), 'revenue'],
      [fn('COUNT', col('id')), 'count'],
    ],
    where: {
      merchantId: mid, status: { [Op.ne]: 'cancelled' }, createdAt: { [Op.gte]: sevenDaysAgo },
    },
    group: [fn('DATE', col('createdAt'))],
    raw: true,
  });

  success(res, { todayOrders, todayRevenue, pendingOrders, dailyRevenue });
});

export default router;
