import { Router } from 'express';
import bcrypt from 'bcrypt';
import { Admin } from '../../models/index.js';
import { success, fail } from '../../utils/response.js';
import { generateAccessToken } from '../../utils/jwt.js';
import { validate } from '../../middleware/validate.js';
import { adminLoginSchema } from '../../schemas/index.js';

const router = Router();

router.post('/login', validate(adminLoginSchema), async (req, res) => {
  const { username, password } = req.body;

  const admin = await Admin.findOne({ where: { username } });
  if (!admin) return fail(res, '用户名或密码错误');

  if (admin.status === 'disabled') return fail(res, '账号已被禁用', 403);

  const valid = await bcrypt.compare(password, admin.password);
  if (!valid) return fail(res, '用户名或密码错误');

  await admin.update({ lastLoginAt: new Date() });

  const token = generateAccessToken({ adminId: admin.id });
  success(res, {
    token,
    admin: {
      id: admin.id,
      username: admin.username,
      nickname: admin.nickname,
      role: admin.role,
    },
  });
});

export default router;
