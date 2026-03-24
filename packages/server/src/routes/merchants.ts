import { Router, Request, Response } from 'express';
import { Op } from 'sequelize';
import { Merchant, Category, Dish } from '../models/index.js';
import { success, fail } from '../utils/response.js';

const router = Router();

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

// GET /api/merchants/:id
router.get('/:id', async (req: Request, res: Response) => {
  const merchant = await Merchant.findByPk(req.params.id);
  if (!merchant) return fail(res, '商家不存在', 404);
  success(res, merchant);
});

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
