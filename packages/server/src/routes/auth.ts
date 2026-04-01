import { Router, Request, Response } from 'express';
import { Op } from 'sequelize';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import { User, Merchant, SmsCode } from '../models/index.js';
import { success, fail } from '../utils/response.js';
import { validate } from '../middleware/validate.js';
import { sendCodeSchema } from '../schemas/index.js';

const router = Router();

// POST /api/auth/send-code
router.post('/send-code', validate(sendCodeSchema), async (req: Request, res: Response) => {
  const { phone } = req.body;

  const code = process.env.SMS_MODE === 'dev' ? '1234' : String(Math.floor(1000 + Math.random() * 9000));

  await SmsCode.destroy({ where: { phone, expiresAt: { [Op.gt]: new Date() } } });
  await SmsCode.create({
    phone,
    code,
    expiresAt: new Date(Date.now() + 5 * 60 * 1000),
  });

  console.log(`[SMS] ${phone} -> ${code}`);
  success(res, null, '验证码已发送');
});

// POST /api/auth/login
router.post('/login', async (req: Request, res: Response) => {
  const { phone, code, password, role } = req.body;

  if (role === 'merchant') {
    return merchantLogin(req, res);
  }

  // User login with SMS
  if (!phone || !code) return fail(res, '手机号和验证码不能为空');

  const smsCode = await SmsCode.findOne({
    where: { phone, code, expiresAt: { [Op.gt]: new Date() } },
  });
  if (!smsCode) return fail(res, '验证码错误或已过期');

  let user = await User.findOne({ where: { phone } });
  if (!user) {
    user = await User.create({ phone });
  }

  await smsCode.destroy();
  const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET!, { expiresIn: '7d' });
  success(res, {
    token,
    user: { id: user.id, phone: user.phone, nickname: user.nickname, avatar: user.avatar },
  });
});

async function merchantLogin(req: Request, res: Response) {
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
}

export default router;
