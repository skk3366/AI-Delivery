import { Router } from 'express';
import { userAuth, AuthRequest } from '../middleware/auth.js';
import { Review, User, Merchant } from '../models/index.js';
import { success, fail } from '../utils/response.js';
import { validate } from '../middleware/validate.js';
import { createReviewSchema } from '../schemas/index.js';

const router = Router();

/**
 * @swagger
 * /api/reviews:
 *   post:
 *     tags: [Review]
 *     summary: 创建评价
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [orderId, merchantId, rating]
 *             properties:
 *               orderId: { type: integer }
 *               merchantId: { type: integer }
 *               rating: { type: number, minimum: 1, maximum: 5 }
 *               content: { type: string }
 *               images: { type: array, items: { type: string } }
 *     responses:
 *       200:
 *         description: 评价成功
 */
// POST /api/reviews
router.post('/', userAuth, validate(createReviewSchema), async (req: AuthRequest, res) => {
  const { orderId, merchantId, rating, content, images } = req.body;

  const existing = await Review.findOne({ where: { orderId } });
  if (existing) return fail(res, '已评价');

  const review = await Review.create({
    orderId, userId: req.user!.id, merchantId, rating, content, images: images || [],
  });

  const reviews = await Review.findAll({ where: { merchantId } });
  const avgRating = reviews.reduce((s, r) => s + r.rating, 0) / reviews.length;
  await Merchant.update({ rating: Math.round(avgRating * 10) / 10 }, { where: { id: merchantId } });

  success(res, review);
});

// GET /api/reviews/:merchantId
router.get('/:merchantId', async (req, res) => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 10;

  const { rows, count } = await Review.findAndCountAll({
    where: { merchantId: req.params.merchantId },
    offset: (page - 1) * limit,
    limit,
    order: [['createdAt', 'DESC']],
    include: [{ model: User, as: 'user', attributes: ['nickname', 'avatar'] }],
  });

  success(res, { list: rows, total: count, page, limit });
});

export default router;
