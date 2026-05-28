import { z } from 'zod';

// ========== Auth ==========
export const sendCodeSchema = z.object({
  phone: z.string().regex(/^1\d{10}$/, '手机号格式不正确'),
});

export const userLoginSchema = z.object({
  phone: z.string().regex(/^1\d{10}$/, '手机号格式不正确'),
  code: z.string().length(4, '验证码为4位数字'),
});

export const merchantLoginSchema = z.object({
  phone: z.string().regex(/^1\d{10}$/, '手机号格式不正确'),
  password: z.string().min(6, '密码至少6位').max(50, '密码最多50位'),
});

export const adminLoginSchema = z.object({
  username: z.string().min(1, '用户名不能为空').max(50),
  password: z.string().min(6, '密码至少6位').max(50),
});

// ========== Orders ==========
export const createOrderSchema = z.object({
  merchantId: z.number().int().positive('商家ID无效'),
  items: z.array(z.object({
    dishId: z.number().int().positive(),
    name: z.string().min(1, '菜品名称不能为空'),
    price: z.number().nonnegative('价格不能为负'),
    quantity: z.number().int().min(1, '数量至少为1'),
  })).min(1, '订单至少包含一个菜品'),
  address: z.object({
    label: z.string().min(1, '地址标签不能为空'),
    detail: z.string().min(1, '详细地址不能为空'),
    phone: z.string().regex(/^1\d{10}$/, '收货手机号格式不正确'),
    isDefault: z.boolean().optional(),
  }),
  remark: z.string().max(200, '备注最多200字').optional(),
});

// ========== Users ==========
export const updateProfileSchema = z.object({
  nickname: z.string().min(1, '昵称不能为空').max(20, '昵称最多20字').optional(),
  avatar: z.string().max(255).optional(),
});

export const addressActionSchema = z.object({
  action: z.enum(['add', 'delete', 'setDefault'], '操作类型无效'),
  address: z.object({
    id: z.string().optional(),
    label: z.string().min(1, '地址标签不能为空'),
    detail: z.string().min(1, '详细地址不能为空'),
    phone: z.string().regex(/^1\d{10}$/, '手机号格式不正确'),
    isDefault: z.boolean().optional(),
  }),
});

// ========== Reviews ==========
export const createReviewSchema = z.object({
  orderId: z.number().int().positive('订单ID无效'),
  merchantId: z.number().int().positive('商家ID无效'),
  rating: z.number().int().min(1, '评分最低1分').max(5, '评分最高5分'),
  content: z.string().max(500, '评价内容最多500字').optional(),
  images: z.array(z.string().max(255)).max(9, '最多上传9张图片').optional(),
});

// ========== Merchant ==========
export const updateMerchantProfileSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  description: z.string().max(500).optional(),
  image: z.string().max(255).optional(),
  address: z.string().max(255).optional(),
  phone: z.string().regex(/^1\d{10}$/).optional(),
  openTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  closeTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  deliveryRange: z.number().int().min(1).max(50).optional(),
  minOrder: z.number().nonnegative().optional(),
  deliveryFee: z.number().nonnegative().optional(),
});

export const createCategorySchema = z.object({
  type: z.literal('category'),
  name: z.string().min(1, '分类名称不能为空').max(50),
  sortOrder: z.number().int().min(0).optional(),
});

export const createDishSchema = z.object({
  type: z.literal('dish'),
  categoryId: z.number().int().positive('分类ID无效'),
  name: z.string().min(1, '菜品名称不能为空').max(100),
  description: z.string().max(200).optional(),
  price: z.number().positive('价格必须大于0'),
  image: z.string().max(255).optional(),
  stock: z.number().int().min(-1).optional(),
  sortOrder: z.number().int().min(0).optional(),
});

export const updateDishSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  description: z.string().max(200).optional(),
  price: z.number().positive('价格必须大于0').optional(),
  image: z.string().max(255).optional(),
  stock: z.number().int().min(-1).optional(),
  status: z.enum(['on', 'off']).optional(),
  sortOrder: z.number().int().min(0).optional(),
});

export const updateOrderStatusSchema = z.object({
  status: z.enum([
    'pending_payment', 'paid', 'accepted', 'preparing',
    'delivering', 'completed', 'cancelled',
  ], '无效的订单状态'),
});

// ========== Payment ==========
export const createPaymentSchema = z.object({
  orderId: z.number().int().positive('订单ID无效'),
});
