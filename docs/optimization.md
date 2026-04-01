# AI-Delivery 优化建议

> 基于代码审计，按优先级分类。标记 [严重] 的应尽快修复，[重要] 是核心功能缺失，[建议] 是质量提升。

---

## 目录

- [1. 安全问题](#1-安全问题)
- [2. 缺失功能](#2-缺失功能)
- [3. 错误处理](#3-错误处理)
- [4. 用户体验](#4-用户体验)
- [5. 性能优化](#5-性能优化)
- [6. 代码质量](#6-代码质量)
- [7. 配置与工程化](#7-配置与工程化)
- [8. API 设计](#8-api-设计)
- [9. 测试](#9-测试)
- [10. 上线清单](#10-上线清单)

---

## 1. 安全问题

### 1.1 [严重] 认证中间件异步处理

**文件**：`packages/server/src/middleware/auth.ts`

当前 `userAuth` 和 `merchantAuth` 使用 IIFE 包裹异步操作，Express 不会等待 IIFE 完成，可能导致未鉴权请求通过。

**修复方案**：改为 `async` 中间件：

```typescript
// 修改前
export function userAuth(req, res, next) {
  try {
    const decoded = jwt.verify(token, secret);
    (async () => {
      const user = await User.findByPk(decoded.userId);
      req.user = user;
      next();
    })();
  } catch { ... }
}

// 修改后
export async function userAuth(req, res, next) {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) return res.status(401).json({ code: 401, message: '未登录' });
  try {
    const decoded = jwt.verify(token, secret);
    const user = await User.findByPk(decoded.userId);
    if (!user) return res.status(401).json({ code: 401, message: '用户不存在' });
    req.user = user;
    next();
  } catch {
    res.status(401).json({ code: 401, message: '登录已过期' });
  }
}
```

### 1.2 [严重] CORS 完全开放

**文件**：`packages/server/src/index.ts:21`、`packages/server/src/config/socket.ts:7`

```typescript
app.use(cors()) // 允许所有域名
io = new Server(httpServer, { cors: { origin: '*' } })
```

**修复方案**：

```typescript
const ALLOWED_ORIGINS = process.env.CORS_ORIGINS?.split(',') || [
  'http://localhost:5173',
  'http://localhost:5174',
]

app.use(cors({
  origin: ALLOWED_ORIGINS,
  credentials: true,
}))

io = new Server(httpServer, {
  cors: { origin: ALLOWED_ORIGINS, credentials: true }
})
```

### 1.3 [严重] 菜品更新接口可篡改 merchantId

**文件**：`packages/server/src/routes/merchant/dishes.ts:51`

```typescript
await dish.update(req.body) // 允许修改任意字段，包括 merchantId
```

**修复方案**：只允许更新指定字段：

```typescript
const allowedFields = ['name', 'description', 'price', 'image', 'stock', 'status', 'sortOrder', 'categoryId']
const updates = {}
for (const key of allowedFields) {
  if (req.body[key] !== undefined) updates[key] = req.body[key]
}
await dish.update(updates)
```

### 1.4 [严重] 缺少接口限流

所有 API 接口无速率限制，短信接口尤其容易被滥用。

**修复方案**：安装 `express-rate-limit`：

```typescript
import rateLimit from 'express-rate-limit'

const smsLimiter = rateLimit({
  windowMs: 60 * 1000,     // 1 分钟
  max: 1,                   // 同一手机号每分钟 1 次
  keyGenerator: (req) => req.body.phone,
  message: { code: 429, message: '发送太频繁，请稍后再试' },
})

app.use('/api/auth/send-code', smsLimiter)

const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 100,                  // 每分钟 100 次
})
app.use('/api/', apiLimiter)
```

### 1.5 [重要] 评价接口缺少字段校验

**文件**：`packages/server/src/routes/reviews.ts`

rating 没有校验范围（可传负数或超过 5），images 数组没有校验内容和长度。

**修复方案**：

```typescript
const { orderId, merchantId, rating, content, images } = req.body
if (!rating || rating < 1 || rating > 5) return fail(res, '评分必须在 1-5 之间')
if (content && content.length > 500) return fail(res, '评价内容不能超过 500 字')
if (images && (!Array.isArray(images) || images.length > 9)) return fail(res, '最多上传 9 张图片')
```

### 1.6 [重要] 订单创建缺少业务校验

**文件**：`packages/server/src/routes/orders.ts`

- 没有校验 dishId 是否属于该 merchantId
- 没有校验 totalAmount 是否与实际计算一致
- 没有校验菜品是否上架、库存是否充足

**修复方案**：

```typescript
// 校验菜品属于该商家且上架
const dishIds = items.map(i => i.dishId)
const dishes = await Dish.findAll({ where: { id: dishIds, merchantId, status: 'on' } })
if (dishes.length !== dishIds.length) return fail(res, '包含无效菜品')

// 校验金额
const calculated = dishes.reduce((sum, d) => {
  const item = items.find(i => i.dishId === d.id)
  return sum + Number(d.price) * item.quantity
}, 0)
if (Math.abs(calculated - totalAmount) > 0.01) return fail(res, '金额异常')
```

### 1.7 [重要] WebSocket 房间未做权限校验

**文件**：`packages/server/src/config/socket.ts:23-29`

客户端可以加入任意房间（如 `join_merchant` 传别人的 merchantId），可能收到其他商家的订单数据。

**修复方案**：

```typescript
socket.on('join_merchant', async (data) => {
  const decoded = jwt.verify(socket.handshake.auth.token, secret)
  const merchant = await Merchant.findByPk(decoded.merchantId)
  if (merchant) {
    socket.join(`merchant_${decoded.merchantId}`)
  }
})
```

### 1.8 [建议] 密码策略

当前无密码复杂度要求，种子数据全是 `123456`。上线前应：
- 注册接口增加密码复杂度校验（最少 8 位，包含字母和数字）
- 提供修改密码接口
- 提供重置密码接口

---

## 2. 缺失功能

### 2.1 [重要] 图片上传

当前菜品图片只是一个文本输入框，需要粘贴 URL。缺少完整的图片上传功能。

**需要实现**：

1. **后端上传接口**

```typescript
// 安装: pnpm add multer
import multer from 'multer'
import path from 'path'

const storage = multer.diskStorage({
  destination: 'uploads/',
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname)
    cb(null, `${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`)
  },
})

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    const allowed = ['.jpg', '.jpeg', '.png', '.webp']
    const ext = path.extname(file.originalname).toLowerCase()
    cb(null, allowed.includes(ext))
  },
})

router.post('/upload', merchantAuth, upload.single('image'), (req, res) => {
  success(res, { url: `/uploads/${req.file.filename}` })
})
```

2. **静态文件服务**

```typescript
app.use('/uploads', express.static('uploads'))
```

3. **前端图片选择组件**（替换文本输入框为文件选择 + 预览）

4. **生产环境**应替换为云存储（阿里云 OSS / 腾讯云 COS）

### 2.2 [重要] 用户取消订单

用户端没有取消订单的功能。应添加：

- **接口**：`POST /api/orders/:id/cancel`
- **校验**：只允许 `pending_payment` 和 `paid` 状态取消
- **通知**：通过 Socket.IO 通知商家

### 2.3 [重要] 短信集成

当前发送验证码只是 console.log。上线需要接入短信服务（阿里云短信 / 腾讯云短信）。

**需要做的**：
- 封装短信发送服务（`packages/server/src/services/sms.ts`）
- 通过环境变量配置短信 API 密钥
- 模板审核与签名申请

### 2.4 [重要] 支付集成

当前支付是模拟的。上线需要接入：
- 微信支付 / 支付宝
- 支付回调验签
- 退款接口
- 订单超时自动取消

### 2.5 [建议] 其他缺失功能

| 功能 | 说明 |
|------|------|
| 商家注册 | 目前只能通过种子数据创建商家 |
| 收藏商家/菜品 | 提升用户粘性 |
| 搜索历史 | 常用搜索词 |
| 订单超时自动取消 | 未支付订单 15 分钟后自动取消 |
| 商家营业状态自动切换 | 到了打烊时间自动关店 |
| 用户地址地图选点 | 替代纯文本输入 |
| 订单打印 | 商家接单后打印小票 |

---

## 3. 错误处理

### 3.1 [重要] 前端缺少统一错误提示

当前各页面错误处理方式不统一：
- 有的用 `alert()`（Login、Checkout）
- 有的只 `console.log`（Dishes）
- 有的完全没有处理（stores）

**修复方案**：引入全局 Toast 组件。

1. **安装**：`pnpm add vue-toastification`

2. **注册**（main.ts）：

```typescript
import Toast from 'vue-toastification'
import 'vue-toastification/dist/index.css'

app.use(Toast, {
  timeout: 3000,
  position: 'top-center',
})
```

3. **Axios 拦截器统一处理**（api/index.ts）：

```typescript
request.interceptors.response.use(
  (response) => {
    const body = response.data
    if (body.code === 401) {
      localStorage.removeItem('token')
      window.location.href = '/login'
      return Promise.reject(body)
    }
    if (body.code !== 200) {
      toast.error(body.message || '操作失败')
      return Promise.reject(body)
    }
    return body.data
  },
  (error) => {
    const msg = error.response?.data?.message || '网络错误，请稍后重试'
    toast.error(msg)
    return Promise.reject(error)
  }
)
```

4. **页面中使用**：

```typescript
import { useToast } from 'vue-toastification'
const toast = useToast()

try {
  await createOrder(data)
  toast.success('下单成功')
} catch (e) {
  // 错误已被拦截器处理，这里只需处理特殊逻辑
}
```

### 3.2 [建议] 后端错误分类

**文件**：`packages/server/src/middleware/error.ts`

当前所有错误返回同样的 500 消息，不区分类型。

**修复方案**：

```typescript
export function errorHandler(err, req, res, next) {
  console.error('[Error]', err)

  if (err.name === 'ValidationError') {
    return res.status(400).json({ code: 400, message: err.message })
  }
  if (err.name === 'UnauthorizedError') {
    return res.status(401).json({ code: 401, message: '未登录' })
  }
  if (err.name === 'ForbiddenError') {
    return res.status(403).json({ code: 403, message: '无权限' })
  }
  if (err.name === 'NotFoundError') {
    return res.status(404).json({ code: 404, message: '资源不存在' })
  }

  res.status(500).json({ code: 500, message: '服务器内部错误' })
}
```

---

## 4. 用户体验

### 4.1 [重要] 缺少加载状态

多个页面在数据加载时没有 loading 指示：

| 页面 | 问题 |
|------|------|
| merchant/Dashboard.vue | 获取统计和订单时无 loading |
| merchant/Dishes.vue | 保存/删除操作无 loading |
| customer/Home.vue | 只有纯文本"加载中..." |

**修复方案**：每个异步操作都应管理 loading 状态：

```typescript
const loading = ref(false)

async function saveDish() {
  loading.value = true
  try {
    await createDish(form)
    toast.success('保存成功')
  } finally {
    loading.value = false
  }
}
```

模板中：
```html
<button :disabled="loading">
  {{ loading ? '保存中...' : '保存' }}
</button>
```

### 4.2 [重要] 确认对话框样式不统一

商家端菜品删除使用浏览器原生 `confirm()`，与应用风格不匹配。

**修复方案**：引入确认对话框组件，或使用 `vue-confirm-dialog`：

```typescript
import { createConfirmDialog } from 'vue-confirm-dialog'

const { confirm } = createConfirmDialog()
const dialog = await confirm('确定要删除该菜品吗？此操作不可撤销。')
if (!dialog.isConfirmed) return
```

### 4.3 [重要] 购物车清空无提醒

**文件**：`packages/customer/src/stores/cart.ts:23-26`

添加不同商家的商品会直接清空购物车，用户无感知。

**修复方案**：

```typescript
// 在组件中处理，而非 store 中自动清空
async function addItem(dish) {
  if (cartStore.merchantId && cartStore.merchantId !== dish.merchantId) {
    const dialog = await confirm('切换商家将清空当前购物车，确定继续？')
    if (!dialog.isConfirmed) return
    cartStore.clearCart()
  }
  cartStore.addItem(dish)
}
```

### 4.4 [建议] 表单校验增强

| 页面 | 问题 |
|------|------|
| merchant/Profile.vue | 营业时间未校验 openTime < closeTime |
| merchant/Dishes.vue | 分类名称允许为空提交，菜品必填字段无校验 |
| customer/Login.vue | 验证码输入后无格式校验 |
| customer/AddressForm.vue | 地址详情无长度限制 |

### 4.5 [建议] 空状态引导

多个列表页空状态只有文字提示，缺少操作引导：

- 订单列表空 → 引导去首页点餐
- 菜品管理空 → 引导添加第一个分类
- 评价列表空 → 提示"暂无评价"

---

## 5. 性能优化

### 5.1 [重要] N+1 查询问题

**文件**：`packages/server/src/routes/reviews.ts:20-22`

获取商家评价时，先查所有评价，再在 JS 中计算平均分，然后更新商家表。

**修复方案**：用数据库聚合：

```typescript
const result = await Review.findOne({
  where: { merchantId },
  attributes: [[fn('AVG', col('rating')), 'avgRating']]
})
await merchant.update({ rating: Number(result.avgRating).toFixed(1) })
```

### 5.2 [重要] 缺少数据库索引

Sequelize 模型中没有定义索引，高频查询字段性能差。

**修复方案**：在模型中添加索引：

```typescript
// Order.ts
Order.init({...}, {
  indexes: [
    { fields: ['userId'] },
    { fields: ['merchantId'] },
    { fields: ['status'] },
    { fields: ['userId', 'status'] },
    { fields: ['merchantId', 'status'] },
    { fields: ['createdAt'] },
  ]
})

// Merchant.ts
Merchant.init({...}, {
  indexes: [
    { fields: ['phone'], unique: true },
    { fields: ['category'] },
    { fields: ['status'] },
  ]
})
```

### 5.3 [建议] 菜品接口缺少分页

**文件**：`packages/server/src/routes/merchant/dishes.ts:11-16`

获取商家所有菜品无分页，菜品多时响应数据量大。

**建议**：当菜品超过 100 个时考虑分页或懒加载。

### 5.4 [建议] 静态资源优化

- 菜品图片应使用缩略图（列表页用小图，详情页用大图）
- 使用 WebP 格式减少图片体积
- Vite 生产构建开启 gzip 压缩

---

## 6. 代码质量

### 6.1 [建议] 减少 TypeScript any 使用

多处使用 `any` 绕过类型检查，降低了 TypeScript 的价值：

| 文件 | 问题 |
|------|------|
| customer/stores/auth.ts | `addresses: any[]` |
| merchant/stores/auth.ts | `ref<any>(null)` |
| customer/views/Checkout.vue | `const order: any = await ...` |
| merchant/views/Dishes.vue | `as unknown as Category[]` |

**修复方案**：利用 `@ai-delivery/shared` 中的类型定义，或在前端定义对应的接口类型。

### 6.2 [建议] 重复代码抽取

**认证逻辑重复**：`routes/auth.ts` 和 `routes/merchant/index.ts` 都有商家登录代码。

**修复方案**：统一到 `routes/auth.ts`，`routes/merchant/index.ts` 删除重复的 login 端点。

**订单状态映射重复**：`OrderDetail.vue`、`OrderList.vue`、`Orders.vue` 都有状态到中文的映射。

**修复方案**：从 `@ai-delivery/shared` 导入 `ORDER_STATUS` 常量（需要在各前端包中解决 shared 包的运行时导入问题，或在本地定义一份共享常量）。

### 6.3 [建议] 两端 API 模式统一

客户端和商家端的 Axios 实例、拦截器逻辑几乎相同，应抽取到 `@ai-delivery/shared` 中：

```typescript
// packages/shared/src/http.ts
export function createApiClient(options: { baseURL: string, tokenKey: string }) {
  const request = axios.create({ baseURL: options.baseURL, timeout: 10000 })
  // 通用拦截器逻辑...
  return request
}
```

### 6.4 [建议] Store 风格统一

客户端 auth store 使用 Options API 风格，商家端使用 Composition API 风格。建议统一为 Composition API。

---

## 7. 配置与工程化

### 7.1 [重要] 环境变量管理

**文件**：`packages/server/.env.example`

当前只有 3 个变量，缺少很多配置项。

**应补充**：

```env
# 必填
JWT_SECRET=your-secret-key
PORT=3000

# 数据库
DB_TYPE=sqlite
DB_PATH=./data/ai_delivery.db
# DB_HOST=localhost    # MySQL/PostgreSQL 时使用
# DB_PORT=3306
# DB_NAME=ai_delivery
# DB_USER=root
# DB_PASS=123456

# CORS
CORS_ORIGINS=http://localhost:5173,http://localhost:5174

# JWT
JWT_EXPIRES_IN=7d

# 短信
SMS_MODE=dev           # dev | production
SMS_API_KEY=
SMS_API_SECRET=
SMS_SIGN_NAME=
SMS_TEMPLATE_CODE=

# 上传
UPLOAD_DIR=./uploads
UPLOAD_MAX_SIZE=5242880
UPLOAD_ALLOWED_TYPES=.jpg,.jpeg,.png,.webp
```

**启动时校验必填变量**：

```typescript
// packages/server/src/config/index.ts
const required = ['JWT_SECRET']
for (const key of required) {
  if (!process.env[key]) {
    console.error(`缺少必填环境变量: ${key}`)
    process.exit(1)
  }
}
```

### 7.2 [建议] 添加代码规范工具

```bash
# ESLint
pnpm add -D eslint @typescript-eslint/parser @typescript-eslint/eslint-plugin eslint-plugin-vue

# Prettier
pnpm add -D prettier eslint-config-prettier

# Git Hooks
pnpm add -D husky lint-staged
```

### 7.3 [建议] 硬编码值提取

| 位置 | 硬编码 | 应改为 |
|------|--------|--------|
| routes/auth.ts:17 | `'1234'` | `process.env.SMS_DEV_CODE \|\| '1234'` |
| routes/auth.ts:23 | `5 * 60 * 1000` | `process.env.SMS_EXPIRY \|\| 300000` |
| routes/auth.ts:52,69 | `'7d'` | `process.env.JWT_EXPIRES_IN \|\| '7d'` |
| config/database.ts:6 | `'../../data/...'` | `process.env.DB_PATH \|\| default` |

---

## 8. API 设计

### 8.1 [建议] 路径命名统一

当前命名不一致：

| 当前 | 建议 | 原因 |
|------|------|------|
| `/api/merchant/*` | `/api/merchants/*`（管理端） | 复数形式统一 |
| `/api/reviews/:merchantId` | `/api/merchants/:id/reviews` | RESTful 嵌套资源 |
| `/api/payment/create` | `POST /api/payments` | RESTful 资源 |
| `/api/payment/callback` | `POST /api/payments/:id/callback` | 嵌套在资源下 |

> 这个改动涉及前后端联动，建议在 v2 版本统一。当前保持不变也行。

### 8.2 [建议] 缺失的 API

| 接口 | 说明 |
|------|------|
| `POST /api/orders/:id/cancel` | 用户取消订单 |
| `PUT /api/merchant/password` | 商家修改密码 |
| `POST /api/merchant/register` | 商家注册申请 |
| `GET /api/orders/:id/trace` | 订单追踪（配送进度） |
| `GET /api/merchants/:id/stats` | 商家公开评分/月售数据 |

### 8.3 [建议] API 版本化

当前没有版本号，将来 API 变更会破坏兼容性：

```typescript
// 所有路由加 /v1 前缀
app.use('/v1/api/auth', authRoutes)
app.use('/v1/api/merchants', merchantRoutes)
```

---

## 9. 测试

### 9.1 [重要] 完全没有测试

项目没有任何测试代码、测试框架或测试脚本。

**应优先测试**：

1. **订单状态流转**（核心业务逻辑，最容易出 bug）
2. **认证中间件**（安全性关键）
3. **支付流程**（涉及金额）
4. **购物车操作**（边界情况多）

**搭建测试框架**：

```bash
# 安装 Vitest + Supertest
pnpm add -D vitest @types/supertest supertest

# vitest.config.ts
import { defineConfig } from 'vitest/config'
export default defineConfig({
  test: {
    environment: 'node',
    globals: true,
  },
})
```

**示例测试**（订单状态流转）：

```typescript
// packages/server/tests/order-status.test.ts
import { describe, it, expect } from 'vitest'
import { ORDER_STATUS_FLOW } from '../src/routes/merchant/orders'

describe('订单状态流转', () => {
  it('待支付可以变为已支付', () => {
    expect(canTransition('pending_payment', 'paid')).toBe(true)
  })
  it('待支付可以变为已取消', () => {
    expect(canTransition('pending_payment', 'cancelled')).toBe(true)
  })
  it('已完成不能变为其他状态', () => {
    expect(canTransition('completed', 'cancelled')).toBe(false)
  })
  it('已取消不能变为已支付', () => {
    expect(canTransition('cancelled', 'paid')).toBe(false)
  })
})
```

---

## 10. 上线清单

以下是上线前必须完成的事项，按类别整理：

### 安全

- [ ] 修复认证中间件异步问题
- [ ] 限制 CORS 为实际域名
- [ ] 菜品更新接口限制可修改字段
- [ ] 添加 API 限流（特别是短信接口）
- [ ] 添加输入校验（评价、订单、地址）
- [ ] WebSocket 房间权限校验
- [ ] 更换 JWT_SECRET 为强随机值
- [ ] 关闭开发模式固定验证码

### 功能

- [ ] 接入真实短信服务
- [ ] 接入真实支付
- [ ] 实现图片上传
- [ ] 实现用户取消订单
- [ ] 添加订单超时自动取消

### 数据库

- [ ] 迁移到 MySQL/PostgreSQL
- [ ] 添加数据库索引
- [ ] 配置数据库备份

### 工程化

- [ ] 添加 ESLint + Prettier
- [ ] 配置环境变量校验
- [ ] 编写核心业务测试
- [ ] 配置 CI/CD

### 运维

- [ ] HTTPS 证书
- [ ] 日志系统（winston/pino）
- [ ] 进程管理（PM2）
- [ ] 监控告警
- [ ] CDN 配置（静态资源）
