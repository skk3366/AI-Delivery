import { Router } from 'express';
import { merchantAuth, AuthRequest } from '../../middleware/auth.js';
import { success, fail } from '../../utils/response.js';

const router = Router();
router.use(merchantAuth);

router.get('/profile', (req: AuthRequest, res) => {
  success(res, req.merchant);
});

router.put('/profile', async (req: AuthRequest, res) => {
  const { name, category, description, image, address, phone, openTime, closeTime, deliveryRange, minOrder, deliveryFee, status } = req.body;
  const updates: any = {};
  if (name !== undefined) updates.name = name;
  if (category !== undefined) updates.category = category;
  if (description !== undefined) updates.description = description;
  if (image !== undefined) updates.image = image;
  if (address !== undefined) updates.address = address;
  if (phone !== undefined) updates.phone = phone;
  if (openTime !== undefined) updates.openTime = openTime;
  if (closeTime !== undefined) updates.closeTime = closeTime;
  if (deliveryRange !== undefined) updates.deliveryRange = deliveryRange;
  if (minOrder !== undefined) updates.minOrder = minOrder;
  if (deliveryFee !== undefined) updates.deliveryFee = deliveryFee;
  if (status !== undefined) updates.status = status;
  await req.merchant.update(updates);
  success(res, req.merchant);
});

export default router;
