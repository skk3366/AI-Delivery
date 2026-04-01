import { Router } from 'express';
import { userAuth, AuthRequest } from '../middleware/auth.js';
import { Order, OrderItem, Merchant } from '../models/index.js';
import { success, fail } from '../utils/response.js';
import { generateOrderNo } from '../utils/orderNo.js';
import { validate } from '../middleware/validate.js';
import { createOrderSchema } from '../schemas/index.js';

const router = Router();
router.use(userAuth);

// POST /api/orders
router.post('/', validate(createOrderSchema), async (req: AuthRequest, res) => {
  const { merchantId, items, address, remark } = req.body;

  const merchant = await Merchant.findByPk(merchantId);
  if (!merchant) return fail(res, '商家不存在');

  const totalAmount = items.reduce((sum: number, item: any) => sum + item.price * item.quantity, 0);
  const deliveryFee = Number(merchant.deliveryFee);

  const order = await Order.create({
    orderNo: generateOrderNo(),
    userId: req.user!.id,
    merchantId,
    status: 'pending_payment',
    totalAmount,
    deliveryFee,
    address,
    remark: remark || '',
  });

  await OrderItem.bulkCreate(
    items.map((item: any) => ({
      orderId: order.id,
      dishId: item.dishId,
      dishName: item.name,
      price: item.price,
      quantity: item.quantity,
    }))
  );

  success(res, { orderNo: order.orderNo, orderId: order.id, totalAmount: totalAmount + deliveryFee });
});

// GET /api/orders
router.get('/', async (req: AuthRequest, res) => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 10;
  const status = req.query.status as string;

  const where: any = { userId: req.user!.id };
  if (status) where.status = status;

  const { rows, count } = await Order.findAndCountAll({
    where,
    offset: (page - 1) * limit,
    limit,
    order: [['createdAt', 'DESC']],
    include: [
      { model: Merchant, as: 'merchant', attributes: ['id', 'name', 'image'] },
      { model: OrderItem, as: 'items' },
    ],
  });

  success(res, { list: rows, total: count, page, limit });
});

// GET /api/orders/:id
router.get('/:id', async (req: AuthRequest, res) => {
  const order = await Order.findOne({
    where: { id: req.params.id, userId: req.user!.id },
    include: [
      { model: Merchant, as: 'merchant' },
      { model: OrderItem, as: 'items' },
    ],
  });
  if (!order) return fail(res, '订单不存在', 404);
  success(res, order);
});

export default router;
