import { Router, Request, Response } from 'express';
import { Op } from 'sequelize';
import bcrypt from 'bcrypt';
import { User, Merchant, SmsCode, Admin } from '../models/index.js';
import { success, fail } from '../utils/response.js';
import { validate } from '../middleware/validate.js';
import { sendCodeSchema } from '../schemas/index.js';
import { generateAccessToken, generateRefreshToken, verifyToken } from '../utils/jwt.js';
import { env } from '../config/env.js';

const router = Router();

/**
 * @swagger
 * /api/auth/send-code:
 *   post:
 *   tags: [Auth]
 *   summary: 发送验证码
 *   requestBody:
 *     required: true
 *     content:
 *       application/json:
 *         schema:
 *           type: object
 *           required: [phone]
 *           properties:
 *             phone:
 *               type: string
 *               example: "13800001111"
 *   responses:
 *     200:
 *       description: 验证码已发送
 */
// POST /api/auth/send-code
router.post('/send-code', validate(sendCodeSchema), async (req: Request, res: Response) => {
  const { phone } = req.body;

  const code = env.SMS_MODE === 'dev' ? '1234' : String(Math.floor(1000 + Math.random() * 9000));

  await SmsCode.destroy({ where: { phone, expiresAt: { [Op.gt]: new Date() } } });
  await SmsCode.create({
    phone,
    code,
    expiresAt: new Date(Date.now() + 5 * 60 * 1000),
  });

  console.log(`[SMS] ${phone} -> ${code}`);
  success(res, null, '验证码已发送');
});

/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     tags: [Auth]
 *     summary: 用户/商家登录
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             oneOf:
 *               - description: 用户登录（手机号+验证码）
 *                 type: object
 *                 required: [phone, code]
 *                 properties:
 *                   phone: { type: string, example: "13800001111" }
 *                   code: { type: string, example: "1234" }
 *               - description: 商家登录（手机号+密码）
 *                 type: object
 *                 required: [phone, password, role]
 *                 properties:
 *                   phone: { type: string, example: "13800001111" }
 *                   password: { type: string, example: "123456" }
 *                   role: { type: string, enum: [merchant] }
 *     responses:
 *       200:
 *         description: 登录成功，返回 accessToken，refreshToken 通过 httpOnly cookie 设置
 */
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
  const accessToken = generateAccessToken({ userId: user.id });
  const refreshToken = generateRefreshToken({ userId: user.id });

  // Set refresh token as httpOnly cookie
  res.cookie('refreshToken', refreshToken, {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  });

  success(res, {
    token: accessToken,
    user: { id: user.id, phone: user.phone, nickname: user.nickname, avatar: user.avatar },
  });
});

/**
 * @swagger
 * /api/auth/refresh:
 *   post:
 *     tags: [Auth]
 *     summary: 刷新访问令牌
 *     description: 从 httpOnly cookie 中读取 refreshToken，返回新的 accessToken
 *     responses:
 *       200:
 *         description: 返回新的 accessToken
 *       401:
 *         description: refreshToken 缺失或已过期
 */
// POST /api/auth/refresh
router.post('/refresh', async (req: Request, res: Response) => {
  const refreshToken = req.cookies.refreshToken;
  if (!refreshToken) return fail(res, '缺少刷新令牌', 401);

  try {
    const payload = verifyToken(refreshToken);
    let newAccessToken: string;

    if ('userId' in payload) {
      const user = await User.findByPk(payload.userId);
      if (!user) return fail(res, '用户不存在', 401);
      newAccessToken = generateAccessToken({ userId: user.id });
    } else if ('merchantId' in payload) {
      const merchant = await Merchant.findByPk(payload.merchantId);
      if (!merchant) return fail(res, '商家不存在', 401);
      newAccessToken = generateAccessToken({ merchantId: merchant.id });
    } else if ('adminId' in payload) {
      const admin = await Admin.findByPk(payload.adminId);
      if (!admin) return fail(res, '管理员不存在', 401);
      newAccessToken = generateAccessToken({ adminId: admin.id });
    } else {
      return fail(res, '无效的令牌', 401);
    }

    success(res, { token: newAccessToken });
  } catch {
    return fail(res, '刷新令牌已过期，请重新登录', 401);
  }
});

async function merchantLogin(req: Request, res: Response) {
  const { phone, password } = req.body;
  if (!phone || !password) return fail(res, '手机号和密码不能为空');

  const merchant = await Merchant.findOne({ where: { phone } });
  if (!merchant) return fail(res, '商家不存在');

  const valid = await bcrypt.compare(password, merchant.password);
  if (!valid) return fail(res, '密码错误');

  const accessToken = generateAccessToken({ merchantId: merchant.id });
  const refreshToken = generateRefreshToken({ merchantId: merchant.id });

  res.cookie('refreshToken', refreshToken, {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  success(res, {
    token: accessToken,
    merchant: { id: merchant.id, name: merchant.name, category: merchant.category, status: merchant.status },
  });
}

export default router;
