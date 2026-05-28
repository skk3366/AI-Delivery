import { Router } from 'express';
import { userAuth, AuthRequest } from '../middleware/auth.js';
import { success, fail } from '../utils/response.js';

const router = Router();
router.use(userAuth);

/**
 * @swagger
 * /api/users/profile:
 *   get:
 *     tags: [User]
 *     summary: 获取用户信息
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200:
 *         description: 用户信息
 */
router.get('/profile', (req: AuthRequest, res) => {
  const { id, phone, nickname, avatar, addresses } = req.user!;
  success(res, { id, phone, nickname, avatar, addresses });
});

router.put('/profile', async (req: AuthRequest, res) => {
  const { nickname, avatar } = req.body;
  await req.user!.update({ nickname, avatar });
  success(res, req.user);
});

router.put('/address', async (req: AuthRequest, res) => {
  const { action, address } = req.body;
  let addresses = [...(req.user!.addresses as any[])];

  if (action === 'add') {
    if (address.isDefault) addresses = addresses.map(a => ({ ...a, isDefault: false }));
    addresses.push({ ...address, id: Date.now().toString() });
  } else if (action === 'delete') {
    addresses = addresses.filter(a => a.id !== address.id);
  } else if (action === 'setDefault') {
    addresses = addresses.map(a => ({ ...a, isDefault: a.id === address.id }));
  }

  await req.user!.update({ addresses });
  success(res, addresses);
});

export default router;
