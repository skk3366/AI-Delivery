# AI-Delivery 企业级改造技术文档

> 本文档详细记录了 AI-Delivery 外卖平台从学习练手项目到企业级作品的全过程改造内容。

---

## 目录

1. [项目概览](#1-项目概览)
2. [技术架构](#2-技术架构)
3. [阶段一：基础设施（MySQL + 配置）](#3-阶段一基础设施mysql--配置)
4. [阶段二：错误处理 + 输入验证](#4-阶段二错误处理--输入验证)
5. [阶段三：安全加固](#5-阶段三安全加固)
6. [阶段四：业务完善](#6-阶段四业务完善)
7. [阶段五：文档 + 测试](#7-阶段五文档--测试)
8. [API 接口一览](#8-api-接口一览)
9. [开发指南](#9-开发指南)
10. [环境要求](#10-环境要求)

---

## 1. 项目概览

### 项目定位

AI-Delivery 是一个全栈外卖平台，包含：

| 端 | 技术栈 | 端口 |
|---|--------|------|
| 后端 Server | Express + TypeScript + Sequelize | 3000 |
| 客户端 Customer | Vue 3 + Vite | 5173 |
| 商家端 Merchant | Vue 3 + Vite | 5174 |
| 共享层 Shared | 共享类型定义 | - |

### 改造范围

本次改造聚焦**核心基建**，共 5 个阶段、15 个任务：

```
阶段一  基础设施  ──  MySQL 安装 / 依赖迁移 / 模型适配 / 数据验证
阶段二  错误处理  ──  统一错误类 / zod 验证 / 环境变量管理
阶段三  安全加固  ──  请求限流 / JWT 双 token / HTTP 安全头
阶段四  业务完善  ──  订单取消 / 状态流转 / 超时自动取消
阶段五  文档测试  ──  Swagger API 文档 / 单元测试 / 集成测试
```

---

## 2. 技术架构

### 目录结构

```
packages/server/src/
├── config/                  # 配置层
│   ├── database.ts          # MySQL 连接池
│   ├── env.ts               # 环境变量 zod 校验
│   ├── socket.ts            # Socket.IO 实时通信
│   └── swagger.ts           # Swagger API 文档配置
│
├── middleware/               # 中间件层
│   ├── auth.ts              # JWT 认证（userAuth / merchantAuth）
│   ├── error.ts             # 全局错误处理
│   ├── rateLimit.ts         # 请求限流
│   └── validate.ts          # zod 请求验证
│
├── models/                  # 数据模型层（Sequelize）
│   ├── User.ts              # 用户
│   ├── Merchant.ts          # 商家
│   ├── Category.ts          # 分类
│   ├── Dish.ts              # 菜品
│   ├── Order.ts             # 订单
│   ├── OrderItem.ts         # 订单项
│   ├── Review.ts            # 评价
│   └── SmsCode.ts           # 短信验证码
│
├── routes/                  # 路由层
│   ├── auth.ts              # 认证（登录/注册/刷新）
│   ├── users.ts             # 用户管理
│   ├── orders.ts            # 用户订单
│   ├── merchants.ts         # 商家公开接口
│   ├── reviews.ts           # 评价
│   ├── payment.ts           # 支付
│   └── merchant/            # 商家管理后台
│       ├── index.ts
│       ├── orders.ts
│       ├── dishes.ts
│       ├── profile.ts
│       └── stats.ts
│
├── schemas/                 # Zod 验证 Schema
│   └── index.ts             # 所有请求体验证规则
│
├── utils/                   # 工具层
│   ├── AppError.ts          # 自定义错误类
│   ├── jwt.ts               # JWT 双 token 工具
│   ├── orderStatus.ts       # 订单状态流转引擎
│   ├── orderNo.ts           # 订单号生成
│   └── response.ts          # 统一响应格式
│
├── types.ts                 # 全局类型定义
├── index.ts                 # 入口文件
└── test/                    # 测试
    ├── setup.ts             # 全局测试初始化
    ├── helper.ts            # 测试辅助函数
    ├── auth.test.ts         # 认证测试
    ├── orders.test.ts       # 订单测试
    ├── merchant.test.ts     # 商家测试
    ├── validation.test.ts   # 验证逻辑测试
    └── integration.test.ts  # 集成测试
```

### 请求处理流程

```
客户端请求
  │
  ├── helmet (HTTP 安全头)
  ├── cors (跨域控制)
  ├── globalLimiter (全局限流 100/15min)
  ├── cookieParser (Cookie 解析)
  ├── express.json (JSON 解析)
  │
  ├── 具体路由
  │     ├── validate(schema) ─── zod 请求体验证
  │     ├── userAuth/merchantAuth ─── JWT 认证
  │     └── 业务逻辑
  │
  └── errorHandler ─── 全局错误兜底
```

### 统一响应格式

**成功：**
```json
{
  "code": 200,
  "message": "success",
  "data": { ... }
}
```

**失败：**
```json
{
  "success": false,
  "code": 400,
  "message": "请求参数验证失败",
  "errors": [
    { "field": "phone", "message": "手机号格式不正确" }
  ]
}
```

---

## 3. 阶段一：基础设施（MySQL + 配置）

### 3.1 MySQL 安装 (T1)

- **版本**: MySQL 8.0.42 社区版
- **位置**: `E:\MySQL\`（ZIP 免安装版）
- **字符集**: utf8mb4（完整 Unicode 支持）
- **配置文件**: `E:\MySQL\my.ini`
  - InnoDB Buffer Pool: 256M
  - 默认存储引擎: InnoDB

**启动方式：**
```bash
E:\MySQL\bin\mysqld --defaults-file=E:\MySQL\my.ini --console
```

### 3.2 数据库连接 (T2)

文件：`src/config/database.ts`

```typescript
import { Sequelize } from 'sequelize';

export const sequelize = new Sequelize(
  process.env.DB_NAME || 'ai_delivery',
  process.env.DB_USER || 'root',
  process.env.DB_PASSWORD || '',
  {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '3306'),
    dialect: 'mysql',
    logging: false,
    pool: { min: 2, max: 10, acquire: 30000, idle: 10000 },
    define: { charset: 'utf8mb4', collate: 'utf8mb4_unicode_ci' },
  }
);
```

**连接池配置：**
| 参数 | 值 | 说明 |
|------|-----|------|
| min | 2 | 最小连接数 |
| max | 10 | 最大连接数 |
| acquire | 30000ms | 获取连接超时 |
| idle | 10000ms | 空闲连接回收时间 |

### 3.3 模型索引 (T3)

为所有 8 个模型添加了数据库索引：

| 模型 | 索引字段 | 类型 |
|------|----------|------|
| User | phone | UNIQUE |
| Merchant | category, status, rating | 普通 |
| Category | merchantId | 普通 |
| Dish | merchantId, categoryId, merchantId+status | 普通+复合 |
| Order | orderNo, userId, merchantId, status | UNIQUE+普通 |
| Order | userId+status, merchantId+status | 复合 |
| OrderItem | orderId, dishId | 普通 |
| Review | orderId, userId, merchantId | UNIQUE+普通 |
| SmsCode | phone, expiresAt | 普通 |

### 3.4 环境变量 (T7)

文件：`src/config/env.ts`

使用 zod 在启动时校验所有环境变量：

| 变量 | 类型 | 必填 | 默认值 | 说明 |
|------|------|------|--------|------|
| PORT | number | 否 | 3000 | 服务端口 |
| NODE_ENV | enum | 否 | development | 环境 |
| DB_HOST | string | 否 | localhost | 数据库地址 |
| DB_PORT | number | 否 | 3306 | 数据库端口 |
| DB_USER | string | 否 | root | 数据库用户 |
| DB_PASSWORD | string | 否 | (空) | 数据库密码 |
| DB_NAME | string | 否 | ai_delivery | 数据库名 |
| JWT_SECRET | string | **是** | - | 密钥（≥32字符） |
| JWT_EXPIRES_IN | string | 否 | 15m | Access Token 过期时间 |
| JWT_REFRESH_EXPIRES_IN | string | 否 | 7d | Refresh Token 过期时间 |
| SMS_MODE | enum | 否 | dev | 短信模式（dev/prod） |

启动时如果 `JWT_SECRET` 不满足长度要求，应用会立即退出并输出错误信息。

---

## 4. 阶段二：错误处理 + 输入验证

### 4.1 统一错误处理 (T5)

#### AppError 类

文件：`src/utils/AppError.ts`

自定义错误类，支持链式静态方法创建各类错误：

```typescript
// 使用示例
throw AppError.badRequest('参数不合法');
throw AppError.unauthorized('请先登录');
throw AppError.forbidden('无权限');
throw AppError.notFound('资源不存在');
throw AppError.conflict('数据重复');
throw AppError.tooManyRequests('请求过于频繁');
throw AppError.internal('服务器错误');
```

#### 全局错误处理器

文件：`src/middleware/error.ts`

按优先级处理以下错误类型：

| 优先级 | 错误类型 | HTTP 状态码 | 说明 |
|--------|----------|-------------|------|
| 1 | AppError | 自定义 | 统一格式，含 details 字段 |
| 2 | SequelizeValidationError | 400 | 数据库验证失败 |
| 3 | SequelizeUniqueConstraintError | 409 | 唯一约束冲突 |
| 4 | JsonWebTokenError | 401 | JWT 无效 |
| 5 | TokenExpiredError | 401 | JWT 过期 |
| 6 | 未知错误 | 500 | 开发环境显示堆栈，生产环境隐藏 |

### 4.2 请求验证 (T6)

文件：`src/middleware/validate.ts`

基于 zod 的通用验证中间件：

```typescript
import { validate } from '../middleware/validate.js';
import { createOrderSchema } from '../schemas/index.js';

router.post('/', validate(createOrderSchema), async (req, res) => {
  // req.body 已经是 zod 解析和转换后的安全数据
});
```

**验证失败响应示例：**
```json
{
  "success": false,
  "code": 400,
  "message": "请求参数验证失败",
  "errors": [
    { "field": "phone", "message": "手机号格式不正确" },
    { "field": "items", "message": "订单至少包含一个菜品" }
  ]
}
```

### 4.3 Zod Schema 一览

文件：`src/schemas/index.ts`

| Schema | 覆盖接口 | 关键校验规则 |
|--------|----------|-------------|
| sendCodeSchema | POST /api/auth/send-code | 手机号 1开头11位 |
| createOrderSchema | POST /api/orders | 商家ID正整数、items≥1、地址必填 |
| createReviewSchema | POST /api/reviews | 评分1-5、内容≤500字、图片≤9张 |
| updateOrderStatusSchema | PUT /api/merchant/orders/:id/status | 枚举值白名单 |
| createPaymentSchema | POST /api/payment/create | 订单ID正整数 |
| updateProfileSchema | PUT /api/users/profile | 昵称1-20字 |
| addressActionSchema | PUT /api/users/address | action 枚举 add/delete/setDefault |

---

## 5. 阶段三：安全加固

### 5.1 请求限流 (T8)

文件：`src/middleware/rateLimit.ts`

| 限流器 | 范围 | 窗口 | 上限 | 说明 |
|--------|------|------|------|------|
| globalLimiter | 全局 /api/ | 15分钟 | 100次/IP | 所有 API |
| authLimiter | 登录接口 | 15分钟 | 5次/IP | 防暴力破解 |
| orderLimiter | 下单接口 | 1分钟 | 10次/IP | 防刷单 |

**超限响应：**
```json
{
  "success": false,
  "code": 429,
  "message": "请求过于频繁，请稍后再试"
}
```

响应头包含：
- `RateLimit-Limit`: 窗口内允许的最大请求数
- `RateLimit-Remaining`: 剩余请求数
- `RateLimit-Reset`: 重置时间戳

### 5.2 JWT 双 Token 机制 (T9)

文件：`src/utils/jwt.ts`

#### Token 设计

| Token | 有效期 | 传递方式 | 用途 |
|-------|--------|----------|------|
| Access Token | 15 分钟 | Authorization Header | API 认证 |
| Refresh Token | 7 天 | httpOnly Cookie | 刷新 Access Token |

#### 登录流程

```
POST /api/auth/login
  │
  ├── 验证手机号+验证码 / 手机号+密码
  ├── 生成 accessToken（15min）
  ├── 生成 refreshToken（7d）
  ├── Set-Cookie: refreshToken=...; HttpOnly; SameSite=Lax; Max-Age=604800
  └── 返回 { token: accessToken, user/merchant }
```

#### Token 刷新

```
POST /api/auth/refresh
  │
  ├── 从 Cookie 读取 refreshToken
  ├── 验证 refreshToken 有效性
  ├── 查询用户/商家是否存在
  ├── 生成新 accessToken
  └── 返回 { token: newAccessToken }
```

#### Token 过期处理

auth 中间件区分两种过期情况：

| 情况 | HTTP 状态码 | 消息 | 前端应对 |
|------|-------------|------|----------|
| Token 无效 | 401 | "token 无效" | 跳转登录页 |
| Token 过期 | 401 | "登录已过期，请刷新令牌" | 用 refreshToken 自动刷新 |

#### JWT 工具 API

```typescript
import { generateAccessToken, generateRefreshToken, verifyToken } from './utils/jwt.js';

// 生成
const accessToken = generateAccessToken({ userId: 1 });
const refreshToken = generateRefreshToken({ merchantId: 1 });

// 验证
const payload = verifyToken(token);
// payload: { userId: number } | { merchantId: number }
```

### 5.3 HTTP 安全头 (T10)

使用 helmet 中间件，自动添加以下安全头：

| 响应头 | 值 | 作用 |
|--------|-----|------|
| Strict-Transport-Security | max-age=31536000; includeSubDomains | 强制 HTTPS |
| X-Content-Type-Options | nosniff | 防止 MIME 嗅探 |
| X-Frame-Options | SAMEORIGIN | 防止点击劫持 |
| X-Download-Options | noopen | 防止 IE 自动下载 |
| X-XSS-Protection | 0 | 禁用旧版 XSS 过滤器 |
| Content-Security-Policy | (禁用) | 允许前端开发 |

**CORS 策略：**
```typescript
cors({
  origin: ['http://localhost:5173', 'http://localhost:5174'],
  credentials: true,  // 允许携带 Cookie
});
```

仅允许客户端和商家端的开发服务器访问，生产环境需要更新为实际域名。

---

## 6. 阶段四：业务完善

### 6.1 订单取消 (T11)

接口：`POST /api/orders/:id/cancel`

**规则：**
- 仅订单所有者可取消自己的订单
- 仅 `pending_payment` 和 `paid` 状态可取消
- 取消后通过 Socket.IO 通知商家

**请求/响应：**
```
POST /api/orders/3/cancel
Authorization: Bearer <token>

200: { "code": 200, "data": { "orderId": 3, "status": "cancelled" } }
400: { "success": false, "code": 400, "message": "当前状态(delivering)的订单无法取消" }
404: { "success": false, "code": 404, "message": "订单不存在" }
```

### 6.2 状态流转引擎 (T12)

文件：`src/utils/orderStatus.ts`

#### 合法状态流转

```
pending_payment ──→ paid ──→ accepted ──→ preparing ──→ delivering ──→ completed
       │                    │
       └──→ cancelled       └──→ cancelled
```

#### 状态说明

| 状态 | 中文 | 说明 |
|------|------|------|
| pending_payment | 待付款 | 订单刚创建 |
| paid | 已付款 | 用户完成支付 |
| accepted | 已接单 | 商家确认接单 |
| preparing | 制作中 | 商家正在制作 |
| delivering | 配送中 | 骑手正在配送 |
| completed | 已完成 | 订单完成 |
| cancelled | 已取消 | 用户/超时取消 |

#### canTransition API

```typescript
import { canTransition } from './utils/orderStatus.js';

canTransition('paid', 'accepted');      // true
canTransition('paid', 'cancelled');     // true
canTransition('accepted', 'cancelled'); // false ← 不允许
canTransition('completed', 'paid');     // false ← 不允许
```

#### 超时自动取消

每分钟检查一次，将 `paid` 状态超过 **30 分钟**的订单自动取消：

```typescript
// index.ts 中自动启动
setInterval(async () => {
  const count = await autoCancelExpiredOrders();
  if (count > 0) console.log(`[AutoCancel] Cancelled ${count} expired order(s)`);
}, 60 * 1000);
```

自动取消时会通过 Socket.IO 同时通知用户和商家，附带 `reason: 'auto_cancel_timeout'`。

---

## 7. 阶段五：文档 + 测试

### 7.1 Swagger API 文档 (T13)

**访问地址：** `http://localhost:3000/api-docs/`

**JSON 规范：** `http://localhost:3000/api-docs.json`

- OpenAPI 版本：3.0.0
- API 标题：AI-Delivery API v2.0.0
- 已文档化的接口：13 个
- 分组标签：Auth / User / Order / Merchant / Merchant Admin / Review / Payment
- 支持 Bearer Token 认证（点击 "Authorize" 按钮输入 token）

### 7.2 自动化测试 (T14 + T15)

**运行命令：**
```bash
cd packages/server
pnpm test
```

**测试框架：** vitest + supertest

**测试统计：**
- 测试文件：5 个
- 测试用例：33 个
- 全部通过

| 测试文件 | 测试数 | 覆盖内容 |
|----------|--------|----------|
| auth.test.ts | 7 | 发送验证码、用户登录、商家登录、错误验证码、刷新 token |
| orders.test.ts | 7 | 创建订单、无认证拒绝、无效地址、获取列表、取消订单、重复取消 |
| merchant.test.ts | 4 | 商家订单列表、无商家权限拒绝、状态流转、非法流转拒绝 |
| validation.test.ts | 10 | canTransition 合法/非法流转全覆盖 |
| integration.test.ts | 13 | 完整订单生命周期（10步）+ 3个错误场景 |

#### 集成测试完整流程

```
Step 1: 用户创建订单（2种菜品 + 备注）
Step 2: 用户查看订单详情
Step 3: 商家标记已付款
Step 4: 商家接单
Step 5: 商家开始制作
Step 6: 商家开始配送
Step 7: 商家确认完成（completedAt 自动设置）
Step 8: 用户提交评价
Step 9: 重复评价被拒绝
Step 10: 查看商家评价列表

错误场景：
- 未登录访问受保护路由 → 401
- 用户访问商家后台 → 401
- 不存在的商家 → 错误
```

---

## 8. API 接口一览

### 认证 (Auth)

| 方法 | 路径 | 认证 | 说明 |
|------|------|------|------|
| POST | /api/auth/send-code | 否 | 发送短信验证码 |
| POST | /api/auth/login | 否 | 用户登录（手机+验证码）或商家登录（手机+密码） |
| POST | /api/auth/refresh | 否 | 用 httpOnly Cookie 中的 refreshToken 刷新 accessToken |

### 用户 (User)

| 方法 | 路径 | 认证 | 说明 |
|------|------|------|------|
| GET | /api/users/profile | 用户 | 获取个人信息 |
| PUT | /api/users/profile | 用户 | 修改昵称/头像 |
| PUT | /api/users/address | 用户 | 管理收货地址（add/delete/setDefault） |

### 订单 (Order)

| 方法 | 路径 | 认证 | 说明 |
|------|------|------|------|
| POST | /api/orders | 用户 | 创建订单 |
| GET | /api/orders | 用户 | 获取订单列表（支持分页和状态筛选） |
| GET | /api/orders/:id | 用户 | 获取订单详情 |
| POST | /api/orders/:id/cancel | 用户 | 取消订单（pending_payment/paid） |

### 商家公开 (Merchant)

| 方法 | 路径 | 认证 | 说明 |
|------|------|------|------|
| GET | /api/merchants | 否 | 商家列表（分页、分类筛选、关键词搜索） |
| GET | /api/merchants/:id | 否 | 商家详情 |
| GET | /api/merchants/:id/menu | 否 | 商家菜单（分类+菜品） |

### 商家管理 (Merchant Admin)

| 方法 | 路径 | 认证 | 说明 |
|------|------|------|------|
| GET | /api/merchant/orders | 商家 | 商家订单列表 |
| PUT | /api/merchant/orders/:id/status | 商家 | 更新订单状态 |
| GET | /api/merchant/profile | 商家 | 商家信息 |
| PUT | /api/merchant/profile | 商家 | 更新商家资料 |
| GET | /api/merchant/dishes | 商家 | 菜品列表 |
| POST | /api/merchant/dishes | 商家 | 添加菜品 |
| PUT | /api/merchant/dishes/:id | 商家 | 更新菜品 |
| DELETE | /api/merchant/dishes/:id | 商家 | 删除菜品/分类 |
| GET | /api/merchant/stats | 商家 | 商家统计 |

### 评价 (Review)

| 方法 | 路径 | 认证 | 说明 |
|------|------|------|------|
| POST | /api/reviews | 用户 | 创建评价（每单限一次） |
| GET | /api/reviews/:merchantId | 否 | 商家评价列表 |

### 支付 (Payment)

| 方法 | 路径 | 认证 | 说明 |
|------|------|------|------|
| POST | /api/payment/create | 用户 | 创建支付 |
| POST | /api/payment/callback | 用户 | 支付回调 |

### 系统

| 方法 | 路径 | 认证 | 说明 |
|------|------|------|------|
| GET | /api/health | 否 | 健康检查 |
| GET | /api-docs | 否 | Swagger UI |
| GET | /api-docs.json | 否 | OpenAPI 规范 |

---

## 9. 开发指南

### 快速启动

```bash
# 1. 启动 MySQL
E:\MySQL\bin\mysqld --defaults-file=E:\MySQL\my.ini --console

# 2. 安装依赖
cd E:\AI-Delivery
pnpm install

# 3. 填充种子数据
cd packages/server
pnpm seed

# 4. 启动后端
pnpm dev

# 5. 启动客户端（另一个终端）
cd packages/customer
pnpm dev

# 6. 启动商家端（另一个终端）
cd packages/merchant
pnpm dev
```

### 测试账号

| 角色 | 手机号 | 密码 | 验证码 |
|------|--------|------|--------|
| 用户 | 任意11位手机号 | - | 1234（开发模式固定） |
| 商家（汉堡王） | 13800001111 | 123456 | - |

### 新增路由的最佳实践

```typescript
// 1. 在 schemas/index.ts 中定义验证规则
export const mySchema = z.object({
  name: z.string().min(1, '名称不能为空'),
});

// 2. 在路由中使用
import { validate } from '../middleware/validate.js';
import { mySchema } from '../schemas/index.js';

router.post('/', validate(mySchema), async (req: AuthRequest, res, next) => {
  try {
    // 业务逻辑
    success(res, data);
  } catch (err) {
    next(err);  // 交给全局 errorHandler 处理
  }
});

// 3. 添加 Swagger 文档注释
/**
 * @swagger
 * /api/my-route:
 *   post:
 *     tags: [MyTag]
 *     summary: 接口说明
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200:
 *         description: 成功
 */
```

### 添加新的错误场景

```typescript
// 在 AppError 中使用内置方法
throw AppError.badRequest('具体错误信息');

// 带详细字段错误
throw AppError.badRequest('验证失败', [
  { field: 'email', message: '邮箱格式不正确' },
]);

// 不需要 try/catch 的场景（如路由中间件）：
if (!resource) return next(AppError.notFound('资源不存在'));
```

---

## 10. 环境要求

| 工具 | 版本 | 说明 |
|------|------|------|
| Node.js | v24+ | ESM 支持 |
| pnpm | v10+ | 包管理器 |
| MySQL | 8.0 | 数据库 |
| TypeScript | 5.7+ | 编译 |
| vitest | 4.1+ | 测试框架 |

### 依赖清单

**运行时依赖：**

| 包名 | 用途 |
|------|------|
| express | Web 框架 |
| sequelize | ORM |
| mysql2 | MySQL 驱动 |
| jsonwebtoken | JWT 认证 |
| bcrypt | 密码哈希 |
| cookie-parser | Cookie 解析 |
| cors | 跨域 |
| helmet | HTTP 安全头 |
| express-rate-limit | 请求限流 |
| zod | 数据校验 |
| socket.io | 实时通信 |
| swagger-ui-express | API 文档 UI |
| swagger-jsdoc | JSDoc → OpenAPI |
| dotenv | 环境变量 |

**开发依赖：**

| 包名 | 用途 |
|------|------|
| typescript | TypeScript 编译 |
| tsx | TS 直接运行 |
| vitest | 测试框架 |
| supertest | HTTP 断言 |
| @types/* | 类型声明 |
