import { Router, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import { Merchant } from '../../models/index.js';
import { success, fail } from '../../utils/response.js';
import profileRoutes from './profile.js';
import dishesRoutes from './dishes.js';
import ordersRoutes from './orders.js';
import statsRoutes from './stats.js';

const router = Router();

// POST /api/merchant/login
router.post('/login', async (req: Request, res: Response) => {
  const { phone, password } = req.body;
  if (!phone || !password) return fail(res, '手机号和密码不能为空');

  const merchant = await Merchant.findOne({ where: { phone } });
  if (!merchant) return fail(res, '商家不存在');

  const valid = await bcrypt.compare(password, merchant.password);
  if (!valid) return fail(res, '密码错误');

  const token = jwt.sign({ merchantId: merchant.id }, process.env.JWT_SECRET!, { expiresIn: '7d' });
  success(res, {
    token,
    merchant: { id: merchant.id, name: merchant.name, category: merchant.category, status: merchant.status },
  });
});

router.use('/profile', profileRoutes);
router.use('/dishes', dishesRoutes);
router.use('/orders', ordersRoutes);
router.use('/stats', statsRoutes);

export default router;
