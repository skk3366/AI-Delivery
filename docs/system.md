# AI-Delivery 系统详细文档

> 外卖订餐平台 — 全栈实现说明

---

## 目录

- [1. 项目概览](#1-项目概览)
- [2. 技术架构](#2-技术架构)
- [3. 项目结构](#3-项目结构)
- [4. 数据库设计](#4-数据库设计)
- [5. 后端 API](#5-后端-api)
  - [5.1 通用响应格式](#51-通用响应格式)
  - [5.2 认证接口](#52-认证接口)
  - [5.3 商家公开接口](#53-商家公开接口)
  - [5.4 用户接口](#54-用户接口)
  - [5.5 订单接口](#55-订单接口)
  - [5.6 评价接口](#56-评价接口)
  - [5.7 支付接口](#57-支付接口)
  - [5.8 商家管理接口](#58-商家管理接口)
- [6. WebSocket 实时通信](#6-websocket-实时通信)
- [7. 客户端前端](#7-客户端前端)
- [8. 商家端前端](#8-商家端前端)
- [9. 共享包](#9-共享包)
- [10. 部署与启动](#10-部署与启动)
- [11. 测试账号](#11-测试账号)
- [12. 开发注意事项](#12-开发注意事项)

---

## 1. 项目概览

**AI-Delivery** 是一个完整的外卖订餐平台，包含三个端：

| 端 | 说明 | 端口 |
|----|------|------|
| 后端服务 | API + WebSocket | 3000 |
| 客户端 | 用户浏览商家、下单、支付、评价 | 5173 |
| 商家端 | 商家管理菜品、处理订单、查看统计 | 5174 |

核心功能：
- 用户手机号验证码登录（开发模式固定 1234）
- 商家账号密码登录
- 商家浏览（分类筛选、关键词搜索）
- 菜单管理（分类 + 菜品 CRUD）
- 购物车（限单商家）
- 下单 + 模拟支付
- 订单状态流转（待支付 → 已支付 → 已接单 → 制作中 → 配送中 → 已完成）
- 实时通知（Socket.IO）
- 评价系统（1-5 星评分）
- 商家数据看板（ECharts 图表）

---

## 2. 技术架构

```
┌──────────────┐    ┌──────────────┐    ┌──────────────┐
│  客户端 SPA   │    │  商家端 SPA   │    │  后端服务     │
│  Vue 3       │    │  Vue 3       │    │  Express     │
│  Pinia       │    │  Pinia       │    │  Sequelize   │
│  Vue Router  │    │  ECharts     │    │  Socket.IO   │
│  Axios       │    │  Socket.IO   │    │  JWT         │
│  Port 5173   │    │  Port 5174   │    │  Port 3000   │
└──────┬───────┘    └──────┬───────┘    └──────┬───────┘
       │                   │                   │
       │   Vite Proxy      │   Vite Proxy      │
       │   /api → :3000    │   /api → :3000    │
       └───────────────────┴───────────────────┘
                           │
                    ┌──────┴───────┐
                    │   SQLite     │
                    │  data/       │
                    │  ai_delivery │
                    │  .db         │
                    └──────────────┘
```

**技术栈**：

| 层级 | 技术 |
|------|------|
| 语言 | TypeScript |
| 后端框架 | Express.js |
| ORM | Sequelize |
| 数据库 | SQLite |
| 实时通信 | Socket.IO |
| 认证 | JWT (7天有效期) |
| 密码加密 | bcrypt |
| 前端框架 | Vue 3 (Composition API) |
| 状态管理 | Pinia |
| 路由 | Vue Router 4 (History 模式) |
| HTTP 客户端 | Axios |
| 构建工具 | Vite |
| 图表 | ECharts (商家端) |
| 包管理 | pnpm workspace |

---

## 3. 项目结构

```
E:\AI-Delivery\
├── package.json                 # 根配置，pnpm workspace
├── pnpm-workspace.yaml          # workspace 声明
├── start.js                     # 一键启动器（管理所有服务）
├── docs/
│   ├── system.md                # 本文档
│   └── troubleshooting.md       # 问题排查记录
└── packages/
    ├── shared/                  # 共享类型和常量
    │   ├── src/
    │   │   ├── types.ts         # TypeScript 接口定义
    │   │   └── constants.ts     # 状态映射、分类列表
    │   └── package.json
    ├── server/                  # 后端服务
    │   ├── src/
    │   │   ├── index.ts         # 入口：Express + Socket.IO 启动
    │   │   ├── config/
    │   │   │   ├── database.ts  # SQLite + Sequelize 配置
    │   │   │   └── socket.ts    # Socket.IO 配置
    │   │   ├── models/
    │   │   │   ├── index.ts     # 模型注册 + 关联关系
    │   │   │   ├── User.ts
    │   │   │   ├── Merchant.ts
    │   │   │   ├── Category.ts
    │   │   │   ├── Dish.ts
    │   │   │   ├── Order.ts
    │   │   │   ├── OrderItem.ts
    │   │   │   ├── Review.ts
    │   │   │   └── SmsCode.ts
    │   │   ├── middleware/
    │   │   │   ├── auth.ts      # userAuth + merchantAuth
    │   │   │   └── error.ts     # 全局错误处理
    │   │   ├── routes/
    │   │   │   ├── auth.ts      # /api/auth — 发送验证码、登录
    │   │   │   ├── merchants.ts # /api/merchants — 商家公开信息
    │   │   │   ├── users.ts     # /api/users — 用户管理
    │   │   │   ├── orders.ts    # /api/orders — 用户订单
    │   │   │   ├── reviews.ts   # /api/reviews — 评价
    │   │   │   ├── payment.ts   # /api/payment — 模拟支付
    │   │   │   └── merchant/    # /api/merchant — 商家管理后台
    │   │   │       ├── index.ts
    │   │   │       ├── profile.ts
    │   │   │       ├── dishes.ts
    │   │   │       ├── orders.ts
    │   │   │       └── stats.ts
    │   │   ├── utils/
    │   │   │   ├── response.ts  # success() / fail() 响应工具
    │   │   │   └── orderNo.ts   # 订单号生成器
    │   │   └── seed.ts          # 种子数据（5 个商家 + 菜单）
    │   ├── data/
    │   │   └── ai_delivery.db   # SQLite 数据库文件
    │   └── package.json
    └── customer/                # 客户端前端
        ├── src/
        │   ├── App.vue
        │   ├── main.ts
        │   ├── router/index.ts
        │   ├── api/             # Axios API 模块
        │   │   ├── index.ts     # Axios 实例 + 拦截器
        │   │   ├── auth.ts
        │   │   ├── merchant.ts
        │   │   ├── order.ts
        │   │   ├── payment.ts
        │   │   ├── review.ts
        │   │   └── user.ts
        │   ├── stores/          # Pinia 状态管理
        │   │   ├── auth.ts
        │   │   └── cart.ts
        │   ├── composables/
        │   │   └── useSocket.ts # Socket.IO 组合式函数
        │   ├── components/
        │   │   ├── TabBar.vue
        │   │   ├── MerchantCard.vue
        │   │   ├── DishItem.vue
        │   │   ├── CartBar.vue
        │   │   ├── StarRating.vue
        │   │   └── AddressForm.vue
        │   └── views/
        │       ├── Login.vue
        │       ├── Home.vue
        │       ├── MerchantDetail.vue
        │       ├── Cart.vue
        │       ├── Checkout.vue
        │       ├── OrderList.vue
        │       ├── OrderDetail.vue
        │       ├── Review.vue
        │       └── Profile.vue
        └── package.json
```

商家端结构类似，位于 `packages/merchant/`，包含 Dashboard、Orders、Dishes、Profile 等页面。

---

## 4. 数据库设计

### 4.1 ER 关系

```
User (1) ──→ (N) Order
Merchant (1) ──→ (N) Order
Order (1) ──→ (N) OrderItem
Order (1) ──→ (1) Review
User (1) ──→ (N) Review
Merchant (1) ──→ (N) Review
Merchant (1) ──→ (N) Category
Category (1) ──→ (N) Dish
Merchant (1) ──→ (N) Dish
```

### 4.2 用户表 (users)

| 字段 | 类型 | 约束 | 默认值 | 说明 |
|------|------|------|--------|------|
| id | INTEGER | PK, AUTO | - | 用户 ID |
| phone | STRING(11) | UNIQUE, NOT NULL | - | 手机号 |
| nickname | STRING(50) | - | '用户' | 昵称 |
| avatar | STRING(255) | - | '' | 头像 URL |
| addresses | JSON | - | [] | 地址列表 |

**地址对象结构**：
```typescript
{
  id: string        // 地址唯一 ID
  label: string     // 标签（如"家"、"公司"）
  detail: string    // 详细地址
  phone: string     // 联系电话
  isDefault: boolean // 是否默认
}
```

### 4.3 商家表 (merchants)

| 字段 | 类型 | 约束 | 默认值 | 说明 |
|------|------|------|--------|------|
| id | INTEGER | PK, AUTO | - | 商家 ID |
| name | STRING(100) | NOT NULL | - | 店铺名称 |
| category | STRING(50) | NOT NULL | - | 经营分类 |
| description | TEXT | - | '' | 店铺描述 |
| image | STRING(255) | - | '' | 封面图 URL |
| address | STRING(255) | - | '' | 店铺地址 |
| phone | STRING(11) | - | '' | 联系电话 |
| openTime | STRING(10) | NOT NULL | '08:00' | 营业开始时间 |
| closeTime | STRING(10) | NOT NULL | '22:00' | 营业结束时间 |
| deliveryRange | INTEGER | - | 5 | 配送范围 (km) |
| minOrder | DECIMAL(10,2) | - | 0 | 最低起送价 |
| deliveryFee | DECIMAL(10,2) | - | 0 | 配送费 |
| rating | DECIMAL(2,1) | - | 5.0 | 平均评分 |
| status | STRING(10) | - | 'open' | open / closed |
| password | STRING(255) | NOT NULL | - | bcrypt 密码哈希 |

**分类枚举**：快餐、烧烤、奶茶、火锅、西餐、日料、甜点、其他

### 4.4 分类表 (categories)

| 字段 | 类型 | 约束 | 默认值 | 说明 |
|------|------|------|--------|------|
| id | INTEGER | PK, AUTO | - | 分类 ID |
| merchantId | INTEGER | NOT NULL, FK | - | 所属商家 |
| name | STRING(50) | NOT NULL | - | 分类名称 |
| sortOrder | INTEGER | - | 0 | 排序权重 |

### 4.5 菜品表 (dishes)

| 字段 | 类型 | 约束 | 默认值 | 说明 |
|------|------|------|--------|------|
| id | INTEGER | PK, AUTO | - | 菜品 ID |
| merchantId | INTEGER | NOT NULL, FK | - | 所属商家 |
| categoryId | INTEGER | NOT NULL, FK | - | 所属分类 |
| name | STRING(100) | NOT NULL | - | 菜品名称 |
| description | TEXT | - | '' | 菜品描述 |
| price | DECIMAL(10,2) | NOT NULL | - | 价格 |
| image | STRING(255) | - | '' | 图片 URL |
| stock | INTEGER | - | -1 | 库存（-1 = 不限量） |
| status | STRING(10) | - | 'on' | on / off |
| sortOrder | INTEGER | - | 0 | 排序权重 |

### 4.6 订单表 (orders)

| 字段 | 类型 | 约束 | 默认值 | 说明 |
|------|------|------|--------|------|
| id | INTEGER | PK, AUTO | - | 订单 ID |
| orderNo | STRING(32) | UNIQUE, NOT NULL | - | 订单号（自动生成） |
| userId | INTEGER | NOT NULL, FK | - | 下单用户 |
| merchantId | INTEGER | NOT NULL, FK | - | 所属商家 |
| status | STRING(20) | - | 'pending_payment' | 订单状态 |
| totalAmount | DECIMAL(10,2) | NOT NULL | - | 商品总额 |
| deliveryFee | DECIMAL(10,2) | - | 0 | 配送费 |
| address | JSON | - | {} | 配送地址（下单时快照） |
| remark | STRING(255) | - | '' | 备注 |
| paidAt | DATE | NULLABLE | - | 支付时间 |
| completedAt | DATE | NULLABLE | - | 完成时间 |

**订单状态流转**：
```
pending_payment ──→ paid ──→ accepted ──→ preparing ──→ delivering ──→ completed
       │
       └──→ cancelled

paid 也可以直接 → cancelled
```

**订单号格式**：`YYMMDDHHmmssRRRR`（14 位时间 + 4 位随机数）
示例：`2603241530458234`

### 4.7 订单项表 (order_items)

| 字段 | 类型 | 约束 | 默认值 | 说明 |
|------|------|------|--------|------|
| id | INTEGER | PK, AUTO | - | 明细 ID |
| orderId | INTEGER | NOT NULL, FK | - | 所属订单 |
| dishId | INTEGER | NOT NULL, FK | - | 菜品 ID |
| dishName | STRING(100) | NOT NULL | - | 菜品名（快照） |
| price | DECIMAL(10,2) | NOT NULL | - | 单价（快照） |
| quantity | INTEGER | NOT NULL | - | 数量 |

### 4.8 评价表 (reviews)

| 字段 | 类型 | 约束 | 默认值 | 说明 |
|------|------|------|--------|------|
| id | INTEGER | PK, AUTO | - | 评价 ID |
| orderId | INTEGER | NOT NULL, FK | - | 关联订单 |
| userId | INTEGER | NOT NULL, FK | - | 评价用户 |
| merchantId | INTEGER | NOT NULL, FK | - | 被评价商家 |
| rating | INTEGER | NOT NULL | - | 评分 (1-5) |
| content | TEXT | - | '' | 评价内容 |
| images | JSON | - | [] | 图片 URL 列表 |

### 4.9 短信验证码表 (sms_codes)

| 字段 | 类型 | 约束 | 默认值 | 说明 |
|------|------|------|--------|------|
| id | INTEGER | PK, AUTO | - | ID |
| phone | STRING(11) | NOT NULL | - | 手机号 |
| code | STRING(6) | NOT NULL | - | 验证码 |
| expiresAt | DATE | NOT NULL | - | 过期时间（5 分钟） |

---

## 5. 后端 API

### 5.1 通用响应格式

**成功**：
```json
{
  "code": 200,
  "message": "success",
  "data": { ... }
}
```

**失败**：
```json
{
  "code": 400,
  "message": "错误描述"
}
```

**未登录**：
```json
{
  "code": 401,
  "message": "未登录"
}
```

### 5.2 认证接口

**基础路径**：`/api/auth`

#### POST /send-code
发送短信验证码。

- 请求体：`{ "phone": "13800138000" }`
- 验证：手机号格式 `/^1\d{10}$/`
- 开发模式：固定返回验证码 `1234`
- 响应：`{ "code": 200, "message": "success" }`

#### POST /login
用户/商家登录。

**用户登录**：
- 请求体：`{ "phone": "13800138000", "code": "1234", "role": "user" }`
- 自动注册：用户不存在时自动创建
- 响应：`{ "token": "jwt...", "user": { "id", "phone", "nickname", "avatar" } }`

**商家登录**：
- 请求体：`{ "phone": "13800001111", "password": "123456", "role": "merchant" }`
- bcrypt 验证密码
- 响应：`{ "token": "jwt...", "merchant": { "id", "name", "category", "status" } }`

### 5.3 商家公开接口

**基础路径**：`/api/merchants`

#### GET /
获取商家列表（分页）。

- 查询参数：`page` (默认 1)、`limit` (默认 10)、`category` (分类筛选)、`keyword` (名称搜索)
- 响应：`{ "list": [...], "total": 100, "page": 1, "limit": 10 }`

#### GET /:id
获取单个商家详情。

#### GET /:id/menu
获取商家菜单（分类 + 菜品树形结构）。

### 5.4 用户接口

**基础路径**：`/api/users`
**鉴权**：`userAuth` 中间件（所有接口）

#### GET /profile
获取当前用户信息。

#### PUT /profile
更新用户信息。

- 请求体：`{ "nickname": "新昵称", "avatar": "url" }`

#### PUT /address
管理收货地址。

- 添加地址：`{ "action": "add", "address": { "label", "detail", "phone", "isDefault" } }`
- 删除地址：`{ "action": "delete", "addressId": "xxx" }`
- 设为默认：`{ "action": "setDefault", "addressId": "xxx" }`

### 5.5 订单接口

**基础路径**：`/api/orders`
**鉴权**：`userAuth` 中间件（所有接口）

#### POST /
创建订单。

- 请求体：
```json
{
  "merchantId": 1,
  "items": [
    { "dishId": 1, "name": "汉堡", "price": 15.00, "quantity": 2 }
  ],
  "address": { "label": "家", "detail": "...", "phone": "..." },
  "remark": "少放辣"
}
```
- 自动生成订单号，状态为 `pending_payment`
- 响应：`{ "orderNo": "...", "orderId": 1, "totalAmount": 30.00 }`

#### GET /
获取用户订单列表。

- 查询参数：`status` (状态筛选)、`page`、`limit`

#### GET /:id
获取订单详情（包含 OrderItem、Merchant 信息）。

### 5.6 评价接口

**基础路径**：`/api/reviews`

#### POST /
提交评价。

- **鉴权**：`userAuth`
- 请求体：`{ "orderId": 1, "merchantId": 1, "rating": 5, "content": "好评", "images": [] }`
- 校验：每个订单只能评价一次
- 副作用：自动更新商家平均评分

#### GET /:merchantId
获取商家评价列表（分页，公开接口）。

### 5.7 支付接口

**基础路径**：`/api/payment`
**鉴权**：`userAuth` 中间件（所有接口）

#### POST /create
创建支付（模拟）。

- 请求体：`{ "orderId": 1 }`
- 生成 paymentId，返回支付金额
- 响应：`{ "paymentId": "...", "amount": 30.00 }`

#### POST /callback
支付成功回调。

- 请求体：`{ "orderId": 1, "paymentId": "..." }`
- 将订单状态更新为 `paid`
- 通过 Socket.IO 向商家推送 `new_order` 事件

### 5.8 商家管理接口

**基础路径**：`/api/merchant`

#### 5.8.1 登录

##### POST /login
商家密码登录。

- 请求体：`{ "phone": "13800001111", "password": "123456" }`
- 响应：`{ "token": "jwt...", "merchant": { "id", "name", "category", "status" } }`

#### 5.8.2 店铺管理

**基础路径**：`/api/merchant/profile`
**鉴权**：`merchantAuth`

##### GET /
获取店铺信息。

##### PUT /
更新店铺信息。

可更新字段：`name`, `category`, `description`, `image`, `address`, `phone`, `openTime`, `closeTime`, `deliveryRange`, `minOrder`, `deliveryFee`, `status`

#### 5.8.3 菜品管理

**基础路径**：`/api/merchant/dishes`
**鉴权**：`merchantAuth`

通过 `type` 参数区分分类和菜品操作。

##### GET /
获取所有分类及菜品（树形结构）。

##### POST /
创建分类或菜品。

- 创建分类：`{ "type": "category", "name": "主食", "sortOrder": 0 }`
- 创建菜品：`{ "type": "dish", "categoryId": 1, "name": "宫保鸡丁", "price": 28.00, "description": "...", "image": "...", "stock": 50, "sortOrder": 0 }`

##### PUT /:id
更新分类或菜品。

- 请求体同创建，附加 `type` 字段标识类型。

##### DELETE /:id
删除分类或菜品。

- 查询参数：`?type=category` 或 `?type=dish`
- 删除分类会同时删除该分类下所有菜品。

#### 5.8.4 订单管理

**基础路径**：`/api/merchant/orders`
**鉴权**：`merchantAuth`

##### GET /
获取商家订单列表。

- 查询参数：`status` (状态筛选)、`page`、`limit`

##### PUT /:id/status
更新订单状态。

- 请求体：`{ "status": "accepted" }`
- 服务端校验状态流转合法性：
  - `pending_payment` → `paid` / `cancelled`
  - `paid` → `accepted` / `cancelled`
  - `accepted` → `preparing`
  - `preparing` → `delivering`
  - `delivering` → `completed`
- 通过 Socket.IO 向用户推送 `order_status_changed` 事件

#### 5.8.5 数据统计

**基础路径**：`GET /api/merchant/stats`
**鉴权**：`merchantAuth`

- 响应：
```json
{
  "todayOrders": 12,
  "todayRevenue": 1560.00,
  "pendingOrders": 3,
  "dailyRevenue": [
    { "date": "2026-03-18", "revenue": 1200.00, "count": 8 },
    { "date": "2026-03-19", "revenue": 980.00, "count": 6 },
    ...
  ]
}
```
- `dailyRevenue`：最近 7 天数据

---

## 6. WebSocket 实时通信

**技术**：Socket.IO
**配置文件**：`packages/server/src/config/socket.ts`

### 连接认证

客户端连接时通过 `auth.token` 传递 JWT：
```typescript
socket.connect('ws://localhost:3000', {
  auth: { token: 'jwt...' }
})
```

### 房间机制

| 房间 | 加入方式 | 说明 |
|------|----------|------|
| `merchant_{merchantId}` | 商家登录后加入 | 接收新订单通知 |
| `user_{userId}` | 用户登录后加入 | 接收订单状态更新 |

### 事件列表

| 方向 | 事件名 | 数据 | 说明 |
|------|--------|------|------|
| 客户端 → 服务端 | `join_merchant` | - | 商家加入房间 |
| 客户端 → 服务端 | `join_user` | - | 用户加入房间 |
| 服务端 → 客户端 | `new_order` | Order 对象 | 新订单到达商家 |
| 服务端 → 客户端 | `order_status_changed` | `{ orderId, status }` | 订单状态变更通知用户 |

### 触发时机

- **new_order**：用户完成支付（`POST /api/payment/callback`）时，向 `merchant_{merchantId}` 房间广播。
- **order_status_changed**：商家更新订单状态（`PUT /api/merchant/orders/:id/status`）时，向 `user_{userId}` 房间广播。

---

## 7. 客户端前端

**目录**：`packages/customer/`
**端口**：5173
**设计风格**：移动端优先

### 7.1 API 层

**Axios 实例**（`src/api/index.ts`）：
- BaseURL：`/api`
- 自动注入 `Authorization: Bearer <token>`
- Token 存储键：`user_token`
- 响应拦截器：返回 `data.data`（解包）
- 401 处理：清除 token，跳转 `/login`

**API 模块**：

| 模块 | 方法 | 对应后端 |
|------|------|----------|
| auth.ts | `sendCode(phone)` | POST /auth/send-code |
| auth.ts | `login(phone, code)` | POST /auth/login |
| merchant.ts | `getMerchants(params?)` | GET /merchants |
| merchant.ts | `getMerchant(id)` | GET /merchants/:id |
| merchant.ts | `getMenu(merchantId)` | GET /merchants/:id/menu |
| order.ts | `createOrder(data)` | POST /orders |
| order.ts | `getOrders(params?)` | GET /orders |
| order.ts | `getOrder(id)` | GET /orders/:id |
| payment.ts | `createPayment(orderId)` | POST /payment/create |
| payment.ts | `paymentCallback(orderId, paymentId)` | POST /payment/callback |
| review.ts | `createReview(data)` | POST /reviews |
| review.ts | `getReviews(merchantId, params?)` | GET /reviews/:merchantId |
| user.ts | `getProfile()` | GET /users/profile |
| user.ts | `updateProfile(data)` | PUT /users/profile |
| user.ts | `manageAddress(data)` | PUT /users/address |

### 7.2 状态管理

**Auth Store**（`src/stores/auth.ts`）：

```typescript
State: {
  token: string
  user: User | null
}
Actions: {
  sendCode(phone)      // 发送验证码
  login(phone, code)   // 登录
  logout()             // 登出
  loadProfile()        // 加载用户信息
}
```

**Cart Store**（`src/stores/cart.ts`）：

```typescript
State: {
  items: CartItem[]
}
Getters: {
  totalPrice: number   // 商品总价
  totalCount: number   // 商品总数量
  merchantId: number | null  // 当前商家 ID
}
Actions: {
  addItem(dish)        // 添加商品
  removeItem(dishId)   // 移除商品
  updateQuantity(dishId, quantity)  // 修改数量
  clearCart()          // 清空购物车
}
```

购物车规则：只能同时存放一个商家的商品。添加不同商家的商品会自动清空购物车。

### 7.3 路由

| 路径 | 页面 | 鉴权 | 说明 |
|------|------|------|------|
| /login | Login.vue | 无 | 登录页 |
| / | Home.vue | 需要 | 首页（商家列表） |
| /merchant/:id | MerchantDetail.vue | 需要 | 商家详情 + 菜单 |
| /cart | Cart.vue | 需要 | 购物车 |
| /checkout | Checkout.vue | 需要 | 确认下单 |
| /orders | OrderList.vue | 需要 | 订单列表 |
| /order/:id | OrderDetail.vue | 需要 | 订单详情 |
| /review/:orderId | Review.vue | 需要 | 评价页面 |
| /profile | Profile.vue | 需要 | 个人中心 |

**路由守卫**：除 `/login` 外所有路由需要 localStorage 中有 `user_token`。

### 7.4 页面组件

| 组件 | 说明 |
|------|------|
| TabBar.vue | 底部导航栏（首页、订单、我的） |
| MerchantCard.vue | 商家卡片（首页列表项） |
| DishItem.vue | 菜品项（商家详情页） |
| CartBar.vue | 浮动购物车栏（商家详情页底部） |
| StarRating.vue | 星级评分组件 |
| AddressForm.vue | 地址表单组件 |
| useSocket.ts | Socket.IO 连接管理组合式函数 |

---

## 8. 商家端前端

**目录**：`packages/merchant/`
**端口**：5174
**设计风格**：PC 管理后台

### 8.1 API 层

**Axios 实例**（`src/api/index.ts`）：
- BaseURL：`/api/merchant`
- Token 存储键：`merchant_token`
- 响应拦截器同客户端

**API 模块**：

| 模块 | 方法 | 对应后端 |
|------|------|----------|
| auth.ts | `login({ phone, password })` | POST /login |
| profile.ts | `getProfile()` | GET /profile |
| profile.ts | `updateProfile(data)` | PUT /profile |
| dishes.ts | `getDishes()` | GET /dishes |
| dishes.ts | `createDish(data)` | POST /dishes |
| dishes.ts | `updateDish(id, data)` | PUT /dishes/:id |
| dishes.ts | `deleteDish(id, type?)` | DELETE /dishes/:id |
| orders.ts | `getOrders(params?)` | GET /orders |
| orders.ts | `updateOrderStatus(id, status)` | PUT /orders/:id/status |
| stats.ts | `getStats()` | GET /stats |

### 8.2 状态管理

**Auth Store**（`src/stores/auth.ts`）：
- 导出名：`useMerchantAuthStore`
- State：`token`, `merchant`
- Actions：`login()`, `logout()`, `loadProfile()`

**Orders Store**（`src/stores/orders.ts`）：
- State：`list`, `total`, `page`, `limit`, `status`, `loading`
- Actions：`fetchOrders()`, `changePage()`, `changeStatus()`, `refreshOrders()`

### 8.3 路由

| 路径 | 页面 | 布局 | 说明 |
|------|------|------|------|
| /login | Login.vue | 无 | 商家登录 |
| / | Dashboard.vue | Layout | 数据看板 |
| /orders | Orders.vue | Layout | 订单管理 |
| /dishes | Dishes.vue | Layout | 菜品管理 |
| /profile | Profile.vue | Layout | 店铺设置 |

**Layout.vue**：左侧导航 + 顶部栏 + 内容区。

### 8.4 页面说明

| 页面 | 功能 |
|------|------|
| Dashboard.vue | 今日订单/营收/待处理卡片 + 近 7 天营收折线图（ECharts） |
| Orders.vue | 订单列表（按状态筛选、分页）+ 状态流转按钮 |
| Dishes.vue | 分类 + 菜品的树形管理（增删改查） |
| Profile.vue | 店铺信息编辑表单 |
| useSocket.ts | 监听新订单事件，自动刷新订单列表 |

---

## 9. 共享包

**目录**：`packages/shared/`

### 类型定义（types.ts）

导出接口：`User`, `UserAddress`, `Merchant`, `Category`, `Dish`, `Order`, `OrderItem`, `Review`, `OrderStatus`

### 常量定义（constants.ts）

```typescript
// 订单状态中文映射
ORDER_STATUS = {
  pending_payment: '待支付',
  paid: '已支付',
  accepted: '已接单',
  preparing: '制作中',
  delivering: '配送中',
  completed: '已完成',
  cancelled: '已取消'
}

// 商家分类
MERCHANT_CATEGORIES = ['快餐', '烧烤', '奶茶', '火锅', '西餐', '日料', '甜点', '其他']

// 分类图标
MERCHANT_CATEGORY_ICONS = { '快餐': '🍔', '烧烤': '🍢', '奶茶': '🧋', ... }
```

> **注意**：`@ai-delivery/shared` 包在运行时无法被 Node.js 直接解析 TypeScript 导出。需要内联使用的常量已直接复制到使用文件中（如 `ORDER_STATUS_FLOW`）。

---

## 10. 部署与启动

### 10.1 环境要求

- Node.js >= 18
- pnpm（路径：`D:\AppCache\npm-global\pnpm.cmd`）

### 10.2 安装依赖

```bash
cd E:\AI-Delivery
pnpm install
```

### 10.3 一键启动（推荐）

```bash
cd E:\AI-Delivery
node start.js
```

启动器功能：
- 自动检测并清理占用 3000/5173/5174 端口的旧进程
- 同时启动后端、客户端、商家端
- 彩色日志输出，按服务区分
- Ctrl+C 一键停止所有服务

### 10.4 手动启动

```bash
# 后端
cd E:\AI-Delivery\packages\server
npx tsx src/index.ts

# 客户端（新终端）
cd E:\AI-Delivery\packages\customer
npx vite

# 商家端（新终端）
cd E:\AI-Delivery\packages\merchant
npx vite
```

### 10.5 初始化种子数据

```bash
cd E:\AI-Delivery\packages\server
npx tsx src/seed.ts
```

### 10.6 访问地址

| 服务 | 地址 |
|------|------|
| 客户端 | http://localhost:5173 |
| 商家端 | http://localhost:5174 |
| 后端 API | http://localhost:3000 |

### 10.7 Vite 代理配置

客户端和商家端的 Vite dev server 都配置了代理：
- `/api` → `http://localhost:3000`（API 请求转发）
- `/socket.io` → `http://localhost:3000`（WebSocket 转发，仅商家端）

---

## 11. 测试账号

| 端 | 手机号 | 密码/验证码 | 说明 |
|----|--------|------------|------|
| 用户端 | 任意手机号 | 验证码 `1234` | 自动注册 |
| 商家端 | 13800001111 | `123456` | 汉堡王（快餐） |
| 商家端 | 13800002222 | `123456` | 撸串大师（烧烤） |
| 商家端 | 13800003333 | `123456` | 茶百道（奶茶） |
| 商家端 | 13800004444 | `123456` | 海底捞（火锅） |
| 商家端 | 13800005555 | `123456` | 披萨星球（西餐） |

---

## 12. 开发注意事项

### 12.1 Axios 拦截器类型问题

Axios 响应拦截器返回了 `data.data`（解包），但 TypeScript 仍认为返回类型是 `AxiosResponse`。需要在调用处使用类型断言：

```typescript
const result = await getOrders() as unknown as Order[]
const response: any = await login({ phone, password })
```

### 12.2 子路由路径规则

如果 `index.ts` 用 `router.use('/profile', profileRoutes)` 挂载子路由，则子路由文件中应使用根路径 `/`：

```typescript
// index.ts
router.use('/profile', profileRoutes)

// profile.ts — 正确
router.get('/', ...)    // 实际路径: /api/merchant/profile
router.put('/', ...)

// profile.ts — 错误
router.get('/profile', ...)  // 实际路径: /api/merchant/profile/profile (404!)
```

### 12.3 购物车限制

购物车只允许存放同一商家的商品。添加不同商家的商品会自动清空购物车。这是在 Cart Store 中实现的业务逻辑。

### 12.4 SQLite 命名

项目使用 SQLite 数据库，Sequelize 默认使用驼峰命名（`createdAt`、`totalAmount`），而非 MySQL 常见的蛇形命名。在编写原生 SQL 或使用 `literal()`/`col()` 时需注意。

### 12.5 中文编码

在 PowerShell 中处理包含中文的文件内容时可能出现乱码。建议使用 Edit 工具做精确替换，或用 Write 工具完整重写文件，避免使用 PowerShell 的 `-replace`。
