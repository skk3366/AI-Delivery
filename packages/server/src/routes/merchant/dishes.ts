import { Router } from 'express';
import { merchantAuth, AuthRequest } from '../../middleware/auth.js';
import { Category, Dish } from '../../models/index.js';
import { success, fail } from '../../utils/response.js';

const router = Router();
router.use(merchantAuth);

// GET /api/merchant/dishes
router.get('/', async (req: AuthRequest, res) => {
  const categories = await Category.findAll({
    where: { merchantId: req.merchant.id },
    order: [['sortOrder', 'ASC']],
    include: [{ model: Dish, as: 'dishes', order: [['sortOrder', 'ASC']] }],
  });
  success(res, categories);
});

// POST /api/merchant/dishes
router.post('/', async (req: AuthRequest, res) => {
  const { type, name, categoryId, description, price, image, stock, sortOrder } = req.body;

  if (type === 'category') {
    const category = await Category.create({
      merchantId: req.merchant.id, name, sortOrder: sortOrder || 0,
    });
    return success(res, category);
  }

  if (!categoryId || price === undefined) return fail(res, '参数不完整');
  const dish = await Dish.create({
    merchantId: req.merchant.id, categoryId, name, description, price,
    image: image || '', stock: stock ?? -1, sortOrder: sortOrder || 0,
  });
  success(res, dish);
});

// PUT /api/merchant/dishes/:id
router.put('/:id', async (req: AuthRequest, res) => {
  const { type, name, sortOrder } = req.body;

  if (type === 'category') {
    const category = await Category.findOne({ where: { id: req.params.id, merchantId: req.merchant.id } });
    if (!category) return fail(res, '分类不存在');
    await category.update({ name, sortOrder });
    return success(res, category);
  }

  const dish = await Dish.findOne({ where: { id: req.params.id, merchantId: req.merchant.id } });
  if (!dish) return fail(res, '菜品不存在');
  await dish.update(req.body);
  success(res, dish);
});

// DELETE /api/merchant/dishes/:id
router.delete('/:id', async (req: AuthRequest, res) => {
  const { type } = req.query;

  if (type === 'category') {
    await Category.destroy({ where: { id: req.params.id, merchantId: req.merchant.id } });
    return success(res, null, '分类已删除');
  }

  await Dish.destroy({ where: { id: req.params.id, merchantId: req.merchant.id } });
  success(res, null, '菜品已删除');
});

export default router;
