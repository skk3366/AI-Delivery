import { Router, Request, Response } from 'express';
import { Op } from 'sequelize';
import { Merchant, Category, Dish } from '../models/index.js';
import { success, fail } from '../utils/response.js';

const router = Router();

/**
 * @swagger
 * /api/merchants:
 *   get:
 *     tags: [Merchant]
 *     summary: 获取商家列表
 *     parameters:
 *       - name: page
 *         in: query
 *         schema: { type: integer, default: 1 }
 *       - name: limit
 *         in: query
 *         schema: { type: integer, default: 10 }
 *       - name: category
 *         in: query
 *         schema: { type: string }
 *       - name: keyword
 *         in: query
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: 商家列表
 */
// GET /api/merchants?page=1&limit=10&category=快餐&keyword=汉堡
router.get('/', async (req: Request, res: Response) => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 10;
  const category = req.query.category as string;
  const keyword = req.query.keyword as string;

  const where: any = { status: 'open' };
  if (category) where.category = category;
  if (keyword) where.name = { [Op.like]: `%${keyword}%` };

  const { rows, count } = await Merchant.findAndCountAll({
    where,
    offset: (page - 1) * limit,
    limit,
    order: [['rating', 'DESC']],
  });

  success(res, { list: rows, total: count, page, limit });
});

/**
 * @swagger
 * /api/merchants/{id}:
 *   get:
 *     tags: [Merchant]
 *     summary: 获取商家详情
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200:
 *         description: 商家详情
 *       404:
 *         description: 商家不存在
 */
// GET /api/merchants/:id
router.get('/:id', async (req: Request, res: Response) => {
  const merchant = await Merchant.findByPk(req.params.id);
  if (!merchant) return fail(res, '商家不存在', 404);
  success(res, merchant);
});

/**
 * @swagger
 * /api/merchants/{id}/menu:
 *   get:
 *     tags: [Merchant]
 *     summary: 获取商家菜单（分类+菜品）
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200:
 *         description: 菜单分类列表
 */
// GET /api/merchants/:id/menu
router.get('/:id/menu', async (req: Request, res: Response) => {
  const merchant = await Merchant.findByPk(req.params.id);
  if (!merchant) return fail(res, '商家不存在', 404);

  const categories = await Category.findAll({
    where: { merchantId: merchant.id },
    order: [['sortOrder', 'ASC']],
    include: [{
      model: Dish,
      where: { status: 'on' },
      as: 'dishes',
      order: [['sortOrder', 'ASC']],
    }],
  });

  success(res, categories);
});

export default router;
