import { Router } from 'express';
import { adminAuth, AuthRequest } from '../../middleware/auth.js';
import { PlatformSetting } from '../../models/index.js';
import { success } from '../../utils/response.js';

const router = Router();
router.use(adminAuth);

// GET /api/admin/settings
router.get('/', async (_req: AuthRequest, res, next) => {
  try {
    const settings = await PlatformSetting.findAll();
    const data: Record<string, any> = {};
    for (const s of settings) {
      data[s.key] = s.value;
    }
    success(res, data);
  } catch (err) { next(err); }
});

// PUT /api/admin/settings
router.put('/', async (req: AuthRequest, res, next) => {
  try {
    const updates = req.body;
    for (const [key, value] of Object.entries(updates)) {
      await PlatformSetting.upsert({ key, value: value as any });
    }
    success(res, null, '设置已保存');
  } catch (err) { next(err); }
});

export default router;
