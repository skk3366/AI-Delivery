# Phase 1: Server Backend Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the complete Node.js backend with MySQL database, JWT authentication, all REST APIs, WebSocket real-time communication, and mock payment.

**Architecture:** Express server with Sequelize ORM connecting to MySQL. JWT middleware for auth. Socket.IO for real-time order status push. Routes split into public, user, and merchant modules. Shared types package consumed by server and both frontends.

**Tech Stack:** Node.js, Express, Sequelize, MySQL, Socket.IO, jsonwebtoken, bcrypt, cors, dotenv

**Spec:** `docs/superpowers/specs/2026-03-24-ai-delivery-design.md`

---

## File Structure

```
packages/
  shared/
    src/
      types.ts          # Shared TypeScript interfaces
      constants.ts      # Order status enum, categories
      index.ts          # Re-exports
    package.json
    tsconfig.json
  server/
    src/
      index.ts          # Express + Socket.IO entry point
      config/
        database.ts     # Sequelize instance
        socket.ts       # Socket.IO setup & event handlers
      models/
        User.ts
        Merchant.ts
        Category.ts
        Dish.ts
        Order.ts
        OrderItem.ts
        Review.ts
        SmsCode.ts
        index.ts        # Model associations
      middleware/
        auth.ts         # JWT verification
        error.ts        # Global error handler
      routes/
        auth.ts         # POST /send-code, POST /login
        merchants.ts    # GET /, GET /:id, GET /:id/menu
        users.ts        # GET/PUT /profile, PUT /address
        orders.ts       # POST /, GET /, GET /:id
        reviews.ts      # POST /, GET /:merchantId
        payment.ts      # POST /create, POST /callback
        merchant/
          auth.ts       # POST /login
          profile.ts    # GET/PUT /profile
          dishes.ts     # CRUD /dishes
          orders.ts     # GET /orders, PUT /orders/:id/status
          stats.ts      # GET /stats
        index.ts        # Route aggregation
      utils/
        response.ts     # Standardized res helpers
        orderNo.ts      # Order number generator
      seed.ts           # Database seed data
    package.json
    tsconfig.json
```

---

### Task 1: Monorepo & Shared Package Scaffolding

**Files:**
- Create: `package.json` (root)
- Create: `pnpm-workspace.yaml`
- Create: `.env.example`
- Create: `packages/shared/package.json`
- Create: `packages/shared/tsconfig.json`
- Create: `packages/shared/src/types.ts`
- Create: `packages/shared/src/constants.ts`
- Create: `packages/shared/src/index.ts`

- [ ] **Step 1: Create root package.json and pnpm workspace config**

```json
// package.json (root)
{
  "name": "ai-delivery",
  "private": true,
  "scripts": {
    "dev:server": "pnpm --filter @ai-delivery/server dev",
    "dev:customer": "pnpm --filter @ai-delivery/customer dev",
    "dev:merchant": "pnpm --filter @ai-delivery/merchant dev"
  }
}
```

```yaml
# pnpm-workspace.yaml
packages:
  - 'packages/*'
```

```env
# .env.example
DB_HOST=localhost
DB_PORT=3306
DB_NAME=ai_delivery
DB_USER=root
DB_PASSWORD=
JWT_SECRET=your-jwt-secret-change-in-production
PORT=3000
SMS_MODE=dev
```

- [ ] **Step 2: Create shared package**

```json
// packages/shared/package.json
{
  "name": "@ai-delivery/shared",
  "version": "1.0.0",
  "main": "src/index.ts",
  "types": "src/index.ts"
}
```

```json
// packages/shared/tsconfig.json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "strict": true,
    "esModuleInterop": true,
    "outDir": "dist"
  },
  "include": ["src"]
}
```

```typescript
// packages/shared/src/types.ts
export interface User {
  id: number;
  phone: string;
  nickname: string;
  avatar: string;
  addresses: UserAddress[];
  createdAt: Date;
  updatedAt: Date;
}

export interface UserAddress {
  id: string;
  label: string;
  detail: string;
  phone: string;
  isDefault: boolean;
}

export interface Merchant {
  id: number;
  name: string;
  category: string;
  description: string;
  image: string;
  address: string;
  phone: string;
  openTime: string;
  closeTime: string;
  deliveryRange: number;
  minOrder: number;
  deliveryFee: number;
  rating: number;
  status: 'open' | 'closed';
  createdAt: Date;
  updatedAt: Date;
}

export interface Category {
  id: number;
  merchantId: number;
  name: string;
  sortOrder: number;
  dishes?: Dish[];
}

export interface Dish {
  id: number;
  merchantId: number;
  categoryId: number;
  name: string;
  description: string;
  price: number;
  image: string;
  stock: number;
  status: 'on' | 'off';
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

export type OrderStatus =
  | 'pending_payment'
  | 'paid'
  | 'accepted'
  | 'preparing'
  | 'delivering'
  | 'completed'
  | 'cancelled';

export interface Order {
  id: number;
  orderNo: string;
  userId: number;
  merchantId: number;
  status: OrderStatus;
  totalAmount: number;
  deliveryFee: number;
  address: UserAddress;
  remark: string;
  paidAt: Date;
  completedAt: Date;
  createdAt: Date;
  updatedAt: Date;
  items?: OrderItem[];
  merchant?: Merchant;
}

export interface OrderItem {
  id: number;
  orderId: number;
  dishId: number;
  dishName: string;
  price: number;
  quantity: number;
}

export interface Review {
  id: number;
  orderId: number;
  userId: number;
  merchantId: number;
  rating: number;
  content: string;
  images: string[];
  createdAt: Date;
  user?: { nickname: string; avatar: string };
}
```

```typescript
// packages/shared/src/constants.ts
export const ORDER_STATUS: Record<string, string> = {
  pending_payment: '待支付',
  paid: '已支付',
  accepted: '已接单',
  preparing: '制作中',
  delivering: '配送中',
  completed: '已完成',
  cancelled: '已取消',
};

export const ORDER_STATUS_FLOW: string[][] = [
  ['pending_payment', 'paid', 'accepted', 'preparing', 'delivering', 'completed'],
  ['pending_payment', 'cancelled'],
  ['paid', 'cancelled'],
];

export const MERCHANT_CATEGORIES = [
  '快餐', '烧烤', '奶茶', '火锅', '西餐', '日料', '甜点', '其他',
];

export const MERCHANT_CATEGORY_ICONS: Record<string, string> = {
  '快餐': '🍔', '烧烤': '🍖', '奶茶': '🧋', '火锅': '🍲',
  '西餐': '🍕', '日料': '🍣', '甜点': '🍰', '其他': '🍽️',
};
```

```typescript
// packages/shared/src/index.ts
export * from './types';
export * from './constants';
```

- [ ] **Step 3: Run pnpm install in root**

Run: `cd /e/AI-Delivery && pnpm install`
Expected: No errors, `node_modules` created

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "chore: scaffold monorepo with shared types package"
```

---

### Task 2: Server Package Scaffolding & Database Connection

**Files:**
- Create: `packages/server/package.json`
- Create: `packages/server/tsconfig.json`
- Create: `packages/server/src/index.ts`
- Create: `packages/server/src/config/database.ts`

- [ ] **Step 1: Create server package.json with all dependencies**

```json
// packages/server/package.json
{
  "name": "@ai-delivery/server",
  "version": "1.0.0",
  "scripts": {
    "dev": "tsx watch src/index.ts",
    "build": "tsc",
    "start": "node dist/index.js",
    "seed": "tsx src/seed.ts"
  },
  "dependencies": {
    "@ai-delivery/shared": "workspace:*",
    "cors": "^2.8.5",
    "dotenv": "^16.4.7",
    "express": "^4.21.2",
    "jsonwebtoken": "^9.0.2",
    "mysql2": "^3.12.0",
    "sequelize": "^6.37.5",
    "socket.io": "^4.8.1"
  },
  "devDependencies": {
    "@types/cors": "^2.8.17",
    "@types/express": "^5.0.0",
    "@types/jsonwebtoken": "^9.0.7",
    "tsx": "^4.19.2",
    "typescript": "^5.7.3"
  }
}
```

```json
// packages/server/tsconfig.json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "strict": true,
    "esModuleInterop": true,
    "outDir": "dist",
    "rootDir": "src",
    "declaration": true
  },
  "include": ["src"]
}
```

- [ ] **Step 2: Create database config**

```typescript
// packages/server/src/config/database.ts
import { Sequelize } from 'sequelize';
import dotenv from 'dotenv';

dotenv.config();

export const sequelize = new Sequelize(
  process.env.DB_NAME || 'ai_delivery',
  process.env.DB_USER || 'root',
  process.env.DB_PASSWORD || '',
  {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '3306'),
    dialect: 'mysql',
    logging: false,
    define: {
      underscored: true,
      createdAt: 'created_at',
      updatedAt: 'updated_at',
    },
  }
);
```

- [ ] **Step 3: Create minimal Express entry point**

```typescript
// packages/server/src/index.ts
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { sequelize } from './config/database.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

async function start() {
  try {
    await sequelize.authenticate();
    console.log('Database connected.');
    await sequelize.sync({ force: false });
    console.log('Models synced.');
    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Startup failed:', err);
    process.exit(1);
  }
}

start();
```

- [ ] **Step 4: Install dependencies and verify server starts**

Run: `cd /e/AI-Delivery && pnpm install`

Create a `.env` file from `.env.example` and set `DB_PASSWORD` to your MySQL root password.

Run: `pnpm dev:server`
Expected: "Database connected. Models synced. Server running on http://localhost:3000"

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: scaffold server package with Express and Sequelize"
```

---

### Task 3: Database Models

**Files:**
- Create: `packages/server/src/models/User.ts`
- Create: `packages/server/src/models/Merchant.ts`
- Create: `packages/server/src/models/Category.ts`
- Create: `packages/server/src/models/Dish.ts`
- Create: `packages/server/src/models/Order.ts`
- Create: `packages/server/src/models/OrderItem.ts`
- Create: `packages/server/src/models/Review.ts`
- Create: `packages/server/src/models/SmsCode.ts`
- Create: `packages/server/src/models/index.ts`

- [ ] **Step 1: Create all 8 Sequelize models**

```typescript
// packages/server/src/models/User.ts
import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database.js';

export class User extends Model {}
User.init(
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    phone: { type: DataTypes.STRING(11), unique: true, allowNull: false },
    nickname: { type: DataTypes.STRING(50), defaultValue: '用户' },
    avatar: { type: DataTypes.STRING(255), defaultValue: '' },
    addresses: { type: DataTypes.JSON, defaultValue: [] },
  },
  { sequelize, modelName: 'User', tableName: 'users' }
);
```

```typescript
// packages/server/src/models/Merchant.ts
import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database.js';

export class Merchant extends Model {}
Merchant.init(
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    name: { type: DataTypes.STRING(100), allowNull: false },
    category: { type: DataTypes.STRING(50), allowNull: false },
    description: { type: DataTypes.TEXT, defaultValue: '' },
    image: { type: DataTypes.STRING(255), defaultValue: '' },
    address: { type: DataTypes.STRING(255), defaultValue: '' },
    phone: { type: DataTypes.STRING(11), defaultValue: '' },
    openTime: { type: DataTypes.TIME, allowNull: false },
    closeTime: { type: DataTypes.TIME, allowNull: false },
    deliveryRange: { type: DataTypes.INTEGER, defaultValue: 5 },
    minOrder: { type: DataTypes.DECIMAL(10, 2), defaultValue: 0 },
    deliveryFee: { type: DataTypes.DECIMAL(10, 2), defaultValue: 0 },
    rating: { type: DataTypes.DECIMAL(2, 1), defaultValue: 5.0 },
    status: { type: DataTypes.ENUM('open', 'closed'), defaultValue: 'open' },
    password: { type: DataTypes.STRING(255), allowNull: false },
  },
  { sequelize, modelName: 'Merchant', tableName: 'merchants' }
);
```

```typescript
// packages/server/src/models/Category.ts
import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database.js';

export class Category extends Model {}
Category.init(
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    merchantId: { type: DataTypes.INTEGER, allowNull: false },
    name: { type: DataTypes.STRING(50), allowNull: false },
    sortOrder: { type: DataTypes.INTEGER, defaultValue: 0 },
  },
  { sequelize, modelName: 'Category', tableName: 'categories' }
);
```

```typescript
// packages/server/src/models/Dish.ts
import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database.js';

export class Dish extends Model {}
Dish.init(
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    merchantId: { type: DataTypes.INTEGER, allowNull: false },
    categoryId: { type: DataTypes.INTEGER, allowNull: false },
    name: { type: DataTypes.STRING(100), allowNull: false },
    description: { type: DataTypes.TEXT, defaultValue: '' },
    price: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    image: { type: DataTypes.STRING(255), defaultValue: '' },
    stock: { type: DataTypes.INTEGER, defaultValue: -1 },
    status: { type: DataTypes.ENUM('on', 'off'), defaultValue: 'on' },
    sortOrder: { type: DataTypes.INTEGER, defaultValue: 0 },
  },
  { sequelize, modelName: 'Dish', tableName: 'dishes' }
);
```

```typescript
// packages/server/src/models/Order.ts
import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database.js';

export class Order extends Model {}
Order.init(
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    orderNo: { type: DataTypes.STRING(32), unique: true, allowNull: false },
    userId: { type: DataTypes.INTEGER, allowNull: false },
    merchantId: { type: DataTypes.INTEGER, allowNull: false },
    status: {
      type: DataTypes.ENUM(
        'pending_payment', 'paid', 'accepted', 'preparing', 'delivering', 'completed', 'cancelled'
      ),
      defaultValue: 'pending_payment',
    },
    totalAmount: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    deliveryFee: { type: DataTypes.DECIMAL(10, 2), defaultValue: 0 },
    address: { type: DataTypes.JSON, defaultValue: {} },
    remark: { type: DataTypes.STRING(255), defaultValue: '' },
    paidAt: { type: DataTypes.DATE, allowNull: true },
    completedAt: { type: DataTypes.DATE, allowNull: true },
  },
  { sequelize, modelName: 'Order', tableName: 'orders' }
);
```

```typescript
// packages/server/src/models/OrderItem.ts
import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database.js';

export class OrderItem extends Model {}
OrderItem.init(
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    orderId: { type: DataTypes.INTEGER, allowNull: false },
    dishId: { type: DataTypes.INTEGER, allowNull: false },
    dishName: { type: DataTypes.STRING(100), allowNull: false },
    price: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    quantity: { type: DataTypes.INTEGER, allowNull: false },
  },
  { sequelize, modelName: 'OrderItem', tableName: 'order_items' }
);
```

```typescript
// packages/server/src/models/Review.ts
import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database.js';

export class Review extends Model {}
Review.init(
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    orderId: { type: DataTypes.INTEGER, allowNull: false },
    userId: { type: DataTypes.INTEGER, allowNull: false },
    merchantId: { type: DataTypes.INTEGER, allowNull: false },
    rating: { type: DataTypes.INTEGER, allowNull: false },
    content: { type: DataTypes.TEXT, defaultValue: '' },
    images: { type: DataTypes.JSON, defaultValue: [] },
  },
  { sequelize, modelName: 'Review', tableName: 'reviews' }
);
```

```typescript
// packages/server/src/models/SmsCode.ts
import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database.js';

export class SmsCode extends Model {}
SmsCode.init(
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    phone: { type: DataTypes.STRING(11), allowNull: false },
    code: { type: DataTypes.STRING(6), allowNull: false },
    expiresAt: { type: DataTypes.DATE, allowNull: false },
  },
  { sequelize, modelName: 'SmsCode', tableName: 'sms_codes' }
);
```

```typescript
// packages/server/src/models/index.ts
import { User } from './User.js';
import { Merchant } from './Merchant.js';
import { Category } from './Category.js';
import { Dish } from './Dish.js';
import { Order } from './Order.js';
import { OrderItem } from './OrderItem.js';
import { Review } from './Review.js';
import { SmsCode } from './SmsCode.js';

// Associations
Merchant.hasMany(Category, { foreignKey: 'merchantId', as: 'categories' });
Category.belongsTo(Merchant, { foreignKey: 'merchantId' });

Merchant.hasMany(Dish, { foreignKey: 'merchantId', as: 'dishes' });
Dish.belongsTo(Merchant, { foreignKey: 'merchantId' });

Category.hasMany(Dish, { foreignKey: 'categoryId', as: 'dishes' });
Dish.belongsTo(Category, { foreignKey: 'categoryId' });

Order.belongsTo(User, { foreignKey: 'userId', as: 'user' });
User.hasMany(Order, { foreignKey: 'userId', as: 'orders' });

Order.belongsTo(Merchant, { foreignKey: 'merchantId', as: 'merchant' });
Merchant.hasMany(Order, { foreignKey: 'merchantId', as: 'orders' });

Order.hasMany(OrderItem, { foreignKey: 'orderId', as: 'items' });
OrderItem.belongsTo(Order, { foreignKey: 'orderId' });

Review.belongsTo(User, { foreignKey: 'userId', as: 'user' });
Review.belongsTo(Order, { foreignKey: 'orderId', as: 'order' });
Review.belongsTo(Merchant, { foreignKey: 'merchantId', as: 'merchant' });

export { User, Merchant, Category, Dish, Order, OrderItem, Review, SmsCode };
```

- [ ] **Step 2: Restart server, verify tables are created**

Run: `pnpm dev:server`
Expected: Tables created in MySQL, server starts without errors.

- [ ] **Step 3: Commit**

```bash
git add -A
git commit -m "feat: add all Sequelize models with associations"
```

---

### Task 4: Auth Middleware & Utility Functions

**Files:**
- Create: `packages/server/src/middleware/auth.ts`
- Create: `packages/server/src/middleware/error.ts`
- Create: `packages/server/src/utils/response.ts`
- Create: `packages/server/src/utils/orderNo.ts`

- [ ] **Step 1: Create auth middleware, error handler, and utilities**

```typescript
// packages/server/src/middleware/auth.ts
import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { User } from '../models/index.js';

export interface AuthRequest extends Request {
  user?: User;
  merchant?: any;
}

export function userAuth(req: AuthRequest, res: Response, next: NextFunction) {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) return res.status(401).json({ code: 401, message: '未登录' });
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as { userId: number };
    (async () => {
      const user = await User.findByPk(decoded.userId);
      if (!user) return res.status(401).json({ code: 401, message: '用户不存在' });
      req.user = user;
      next();
    })();
  } catch {
    res.status(401).json({ code: 401, message: 'token 无效或已过期' });
  }
}

export function merchantAuth(req: AuthRequest, res: Response, next: NextFunction) {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) return res.status(401).json({ code: 401, message: '未登录' });
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as { merchantId: number };
    (async () => {
      const { Merchant } = await import('../models/index.js');
      const merchant = await Merchant.findByPk(decoded.merchantId);
      if (!merchant) return res.status(401).json({ code: 401, message: '商家不存在' });
      req.merchant = merchant;
      next();
    })();
  } catch {
    res.status(401).json({ code: 401, message: 'token 无效或已过期' });
  }
}
```

```typescript
// packages/server/src/middleware/error.ts
import { Request, Response, NextFunction } from 'express';

export function errorHandler(err: Error, _req: Request, res: Response, _next: NextFunction) {
  console.error('Unhandled error:', err);
  res.status(500).json({ code: 500, message: '服务器内部错误' });
}
```

```typescript
// packages/server/src/utils/response.ts
import { Response } from 'express';

export function success(res: Response, data: any = null, message = 'success') {
  res.json({ code: 200, message, data });
}

export function fail(res: Response, message: string, code = 400) {
  res.status(code).json({ code, message });
}
```

```typescript
// packages/server/src/utils/orderNo.ts
export function generateOrderNo(): string {
  const now = new Date();
  const y = now.getFullYear().toString().slice(-2);
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const h = String(now.getHours()).padStart(2, '0');
  const min = String(now.getMinutes()).padStart(2, '0');
  const s = String(now.getSeconds()).padStart(2, '0');
  const rand = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
  return `${y}${m}${d}${h}${min}${s}${rand}`;
}
```

- [ ] **Step 2: Register middleware in index.ts**

Update `packages/server/src/index.ts` — add after existing middleware:
```typescript
import { errorHandler } from './middleware/error.js';

// ... existing app.use(cors()) and app.use(express.json()) ...
app.use(errorHandler);
```

- [ ] **Step 3: Commit**

```bash
git add -A
git commit -m "feat: add auth middleware, error handler, and utilities"
```

---

### Task 5: Auth Routes (Send Code & Login)

**Files:**
- Create: `packages/server/src/routes/auth.ts`

- [ ] **Step 1: Implement send-code and login routes**

```typescript
// packages/server/src/routes/auth.ts
import { Router, Request, Response } from 'express';
import { Op } from 'sequelize';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import { User, Merchant, SmsCode } from '../models/index.js';
import { success, fail } from '../utils/response.js';

const router = Router();

// POST /api/auth/send-code
router.post('/send-code', async (req: Request, res: Response) => {
  const { phone } = req.body;
  if (!phone || !/^1\d{10}$/.test(phone)) {
    return fail(res, '手机号格式不正确');
  }

  const code = process.env.SMS_MODE === 'dev' ? '1234' : String(Math.floor(1000 + Math.random() * 9000));

  await SmsCode.destroy({ where: { phone, expiresAt: { [Op.gt]: new Date() } } });
  await SmsCode.create({
    phone,
    code,
    expiresAt: new Date(Date.now() + 5 * 60 * 1000),
  });

  // In production, call SMS API here
  console.log(`[SMS] ${phone} -> ${code}`);
  success(res, null, '验证码已发送');
});

// POST /api/auth/login (user login)
router.post('/login', async (req: Request, res: Response) => {
  const { phone, code, role } = req.body;

  if (role === 'merchant') {
    return merchantLogin(req, res);
  }

  if (!phone || !code) return fail(res, '手机号和验证码不能为空');

  const smsCode = await SmsCode.findOne({
    where: { phone, code, expiresAt: { [Op.gt]: new Date() } },
  });
  if (!smsCode) return fail(res, '验证码错误或已过期');

  let user = await User.findOne({ where: { phone } });
  if (!user) {
    user = await User.create({ phone });
  }

  await smsCode.destroy();
  const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET!, { expiresIn: '7d' });
  success(res, { token, user: { id: user.id, phone: user.phone, nickname: user.nickname, avatar: user.avatar } });
});

async function merchantLogin(req: Request, res: Response) {
  const { phone, password } = req.body;
  if (!phone || !password) return fail(res, '手机号和密码不能为空');

  const merchant = await Merchant.findOne({ where: { phone } });
  if (!merchant) return fail(res, '商家不存在');

  const valid = await bcrypt.compare(password, merchant.password);
  if (!valid) return fail(res, '密码错误');

  const token = jwt.sign({ merchantId: merchant.id }, process.env.JWT_SECRET!, { expiresIn: '7d' });
  success(res, {
    token,
    merchant: { id: merchant.id, name: merchant.name, category: merchant.category, status: merchant.status },
  });
}

export default router;
```

- [ ] **Step 2: Add bcrypt to dependencies and register route**

Add to `packages/server/package.json` dependencies: `"bcrypt": "^5.1.1"` and devDependencies: `"@types/bcrypt": "^5.0.2"`.

Update `packages/server/src/index.ts` to add route:
```typescript
import authRoutes from './routes/auth.js';
app.use('/api/auth', authRoutes);
```

- [ ] **Step 3: Test login API**

Run: `pnpm dev:server`, then in another terminal:
```bash
curl -X POST http://localhost:3000/api/auth/send-code -H "Content-Type: application/json" -d '{"phone":"13800138000"}'
curl -X POST http://localhost:3000/api/auth/login -H "Content-Type: application/json" -d '{"phone":"13800138000","code":"1234"}'
```
Expected: First returns success, second returns JWT token and user info.

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat: add auth routes for user SMS login and merchant password login"
```

---

### Task 6: Public Merchant Routes

**Files:**
- Create: `packages/server/src/routes/merchants.ts`

- [ ] **Step 1: Implement merchant list, detail, and menu routes**

```typescript
// packages/server/src/routes/merchants.ts
import { Router, Request, Response } from 'express';
import { Op } from 'sequelize';
import { Merchant, Category, Dish } from '../models/index.js';
import { success, fail } from '../utils/response.js';

const router = Router();

// GET /api/merchants?page=1&limit=10&category=快餐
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
```

- [ ] **Step 2: Register route in index.ts**

```typescript
import merchantRoutes from './routes/merchants.js';
app.use('/api/merchants', merchantRoutes);
```

- [ ] **Step 3: Commit**

```bash
git add -A
git commit -m "feat: add public merchant routes (list, detail, menu)"
```

---

### Task 7: User Routes (Profile, Address, Orders, Reviews, Payment)

**Files:**
- Create: `packages/server/src/routes/users.ts`
- Create: `packages/server/src/routes/orders.ts`
- Create: `packages/server/src/routes/reviews.ts`
- Create: `packages/server/src/routes/payment.ts`

- [ ] **Step 1: Implement user routes**

```typescript
// packages/server/src/routes/users.ts
import { Router } from 'express';
import { userAuth, AuthRequest } from '../middleware/auth.js';
import { success, fail } from '../utils/response.js';

const router = Router();
router.use(userAuth);

router.get('/profile', (req: AuthRequest, res) => {
  const { id, phone, nickname, avatar, addresses } = req.user!;
  success(res, { id, phone, nickname, avatar, addresses });
});

router.put('/profile', async (req: AuthRequest, res) => {
  const { nickname, avatar } = req.body;
  await req.user!.update({ nickname, avatar });
  success(res, req.user);
});

router.put('/address', async (req: AuthRequest, res) => {
  const { action, address } = req.body;
  let addresses = [...(req.user!.addresses as any[])];

  if (action === 'add') {
    if (address.isDefault) addresses = addresses.map(a => ({ ...a, isDefault: false }));
    addresses.push({ ...address, id: Date.now().toString() });
  } else if (action === 'delete') {
    addresses = addresses.filter(a => a.id !== address.id);
  } else if (action === 'setDefault') {
    addresses = addresses.map(a => ({ ...a, isDefault: a.id === address.id }));
  }

  await req.user!.update({ addresses });
  success(res, addresses);
});

export default router;
```

```typescript
// packages/server/src/routes/orders.ts
import { Router } from 'express';
import { userAuth, AuthRequest } from '../middleware/auth.js';
import { Order, OrderItem, Merchant } from '../models/index.js';
import { success, fail } from '../utils/response.js';
import { generateOrderNo } from '../utils/orderNo.js';

const router = Router();
router.use(userAuth);

// POST /api/orders
router.post('/', async (req: AuthRequest, res) => {
  const { merchantId, items, address, remark } = req.body;
  if (!merchantId || !items?.length || !address) {
    return fail(res, '参数不完整');
  }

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
```

```typescript
// packages/server/src/routes/reviews.ts
import { Router } from 'express';
import { userAuth, AuthRequest } from '../middleware/auth.js';
import { Review, User } from '../models/index.js';
import { success, fail } from '../utils/response.js';

const router = Router();

// POST /api/reviews (user auth)
router.post('/', userAuth, async (req: AuthRequest, res) => {
  const { orderId, merchantId, rating, content, images } = req.body;
  if (!orderId || !merchantId || !rating) return fail(res, '参数不完整');

  const existing = await Review.findOne({ where: { orderId } });
  if (existing) return fail(res, '已评价');

  const review = await Review.create({
    orderId, userId: req.user!.id, merchantId, rating, content, images: images || [],
  });

  // Update merchant rating
  const { Merchant } = await import('../models/index.js');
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
```

```typescript
// packages/server/src/routes/payment.ts
import { Router } from 'express';
import { userAuth, AuthRequest } from '../middleware/auth.js';
import { Order } from '../models/index.js';
import { success, fail } from '../utils/response.js';

const router = Router();
router.use(userAuth);

// POST /api/payment/create
router.post('/create', async (req: AuthRequest, res) => {
  const { orderId } = req.body;
  const order = await Order.findOne({ where: { id: orderId, userId: req.user!.id } });
  if (!order) return fail(res, '订单不存在');
  if (order.status !== 'pending_payment') return fail(res, '订单状态不正确');

  // Mock payment: simulate a payment ID
  const paymentId = 'PAY' + Date.now();
  success(res, { paymentId, amount: Number(order.totalAmount) + Number(order.deliveryFee) });
});

// POST /api/payment/callback
router.post('/callback', async (req: AuthRequest, res) => {
  const { orderId, paymentId } = req.body;
  const order = await Order.findOne({ where: { id: orderId, userId: req.user!.id } });
  if (!order) return fail(res, '订单不存在');
  if (order.status !== 'pending_payment') return fail(res, '订单状态不正确');

  await order.update({ status: 'paid', paidAt: new Date() });

  // Emit WebSocket event to merchant
  const io = (await import('../config/socket.js')).default;
  io.to(`merchant_${order.merchantId}`).emit('new_order', { orderId: order.id, orderNo: order.orderNo });

  success(res, { status: 'paid' });
});

export default router;
```

- [ ] **Step 2: Register all routes in index.ts**

```typescript
import userRoutes from './routes/users.js';
import orderRoutes from './routes/orders.js';
import reviewRoutes from './routes/reviews.js';
import paymentRoutes from './routes/payment.js';

app.use('/api/users', userRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/payment', paymentRoutes);
```

- [ ] **Step 3: Commit**

```bash
git add -A
git commit -m "feat: add user routes (profile, orders, reviews, payment)"
```

---

### Task 8: Merchant Routes

**Files:**
- Create: `packages/server/src/routes/merchant/profile.ts`
- Create: `packages/server/src/routes/merchant/dishes.ts`
- Create: `packages/server/src/routes/merchant/orders.ts`
- Create: `packages/server/src/routes/merchant/stats.ts`
- Create: `packages/server/src/routes/merchant/index.ts`

- [ ] **Step 1: Implement all merchant routes**

```typescript
// packages/server/src/routes/merchant/profile.ts
import { Router } from 'express';
import { merchantAuth, AuthRequest } from '../../middleware/auth.js';
import { success, fail } from '../../utils/response.js';

const router = Router();
router.use(merchantAuth);

router.get('/profile', (req: AuthRequest, res) => {
  success(res, req.merchant);
});

router.put('/profile', async (req: AuthRequest, res) => {
  const { name, category, description, image, address, phone, openTime, closeTime, deliveryRange, minOrder, deliveryFee, status, password } = req.body;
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
```

```typescript
// packages/server/src/routes/merchant/dishes.ts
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

// POST /api/merchant/dishes (create dish or category)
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
```

```typescript
// packages/server/src/routes/merchant/orders.ts
import { Router } from 'express';
import { merchantAuth, AuthRequest } from '../../middleware/auth.js';
import { Order, OrderItem, User } from '../../models/index.js';
import { success, fail } from '../../utils/response.js';
import { ORDER_STATUS_FLOW } from '@ai-delivery/shared';

const router = Router();
router.use(merchantAuth);

router.get('/', async (req: AuthRequest, res) => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 10;
  const status = req.query.status as string;

  const where: any = { merchantId: req.merchant.id };
  if (status) where.status = status;

  const { rows, count } = await Order.findAndCountAll({
    where, offset: (page - 1) * limit, limit,
    order: [['createdAt', 'DESC']],
    include: [{ model: OrderItem, as: 'items' }, { model: User, as: 'user', attributes: ['nickname', 'phone'] }],
  });

  success(res, { list: rows, total: count, page, limit });
});

router.put('/:id/status', async (req: AuthRequest, res) => {
  const order = await Order.findOne({
    where: { id: req.params.id, merchantId: req.merchant.id },
    include: [{ model: OrderItem, as: 'items' }],
  });
  if (!order) return fail(res, '订单不存在');

  const { status } = req.body;
  const currentStatus = order.status as string;

  const validTransition = ORDER_STATUS_FLOW.some(flow => {
    const fromIdx = flow.indexOf(currentStatus);
    return fromIdx !== -1 && flow[fromIdx + 1] === status;
  });

  if (!validTransition) return fail(res, `不能从 ${currentStatus} 变为 ${status}`);

  const updates: any = { status };
  if (status === 'completed') updates.completedAt = new Date();

  await order.update(updates);

  // Notify user via WebSocket
  const io = (await import('../../config/socket.js')).default;
  io.to(`user_${order.userId}`).emit('order_status_changed', {
    orderId: order.id, orderNo: order.orderNo, status,
  });

  success(res, order);
});

export default router;
```

```typescript
// packages/server/src/routes/merchant/stats.ts
import { Router } from 'express';
import { merchantAuth, AuthRequest } from '../../middleware/auth.js';
import { Op, literal, fn, col } from 'sequelize';
import { Order } from '../../models/index.js';
import { success } from '../../utils/response.js';

const router = Router();
router.use(merchantAuth);

router.get('/', async (req: AuthRequest, res) => {
  const mid = req.merchant.id;
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const todayOrders = await Order.count({ where: { merchantId: mid, createdAt: { [Op.gte]: today } } });
  const todayRevenue = await Order.sum('total_amount', {
    where: { merchantId: mid, status: { [Op.ne]: 'cancelled' }, createdAt: { [Op.gte]: today } },
  }) || 0;

  const pendingOrders = await Order.count({
    where: { merchantId: mid, status: { [Op.in]: ['pending_payment', 'paid'] } },
  });

  // Daily revenue for last 7 days
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
  sevenDaysAgo.setHours(0, 0, 0, 0);

  const dailyRevenue = await Order.findAll({
    attributes: [
      [fn('DATE', col('created_at')), 'date'],
      [fn('SUM', literal('total_amount')), 'revenue'],
      [fn('COUNT', col('id')), 'count'],
    ],
    where: {
      merchantId: mid, status: { [Op.ne]: 'cancelled' }, createdAt: { [Op.gte]: sevenDaysAgo },
    },
    group: [fn('DATE', col('created_at'))],
    raw: true,
  });

  success(res, { todayOrders, todayRevenue, pendingOrders, dailyRevenue });
});

export default router;
```

```typescript
// packages/server/src/routes/merchant/index.ts
import { Router } from 'express';
import profileRoutes from './profile.js';
import dishesRoutes from './dishes.js';
import ordersRoutes from './orders.js';
import statsRoutes from './stats.js';

const router = Router();
router.use('/profile', profileRoutes);
router.use('/dishes', dishesRoutes);
router.use('/orders', ordersRoutes);
router.use('/stats', statsRoutes);

export default router;
```

- [ ] **Step 2: Register merchant routes in index.ts**

```typescript
import merchantRoutes from './routes/merchant/index.js';
app.use('/api/merchant', merchantRoutes);
```

- [ ] **Step 3: Commit**

```bash
git add -A
git commit -m "feat: add merchant routes (profile, dishes CRUD, orders, stats)"
```

---

### Task 9: WebSocket (Socket.IO)

**Files:**
- Create: `packages/server/src/config/socket.ts`

- [ ] **Step 1: Create Socket.IO config and event handlers**

```typescript
// packages/server/src/config/socket.ts
import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';

let io: Server;

export function setupSocket(httpServer: any) {
  io = new Server(httpServer, {
    cors: { origin: '*' },
  });

  io.use((socket, next) => {
    const token = socket.handshake.auth.token;
    if (!token) return next(new Error('No token'));
    try {
      jwt.verify(token, process.env.JWT_SECRET!);
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    console.log(`Socket connected: ${socket.id}`);

    socket.on('join_order', (data: { orderId: number, role: 'user' | 'merchant' }) => {
      const room = `${data.role}_${data.orderId}`;
      socket.join(room);
    });

    socket.on('leave_order', (data: { orderId: number, role: 'user' | 'merchant' }) => {
      const room = `${data.role}_${data.orderId}`;
      socket.leave(room);
    });

    socket.on('disconnect', () => {
      console.log(`Socket disconnected: ${socket.id}`);
    });
  });

  return io;
}

export default io;
```

- [ ] **Step 2: Update index.ts to use HTTP server with Socket.IO**

Update `packages/server/src/index.ts`:
```typescript
import { createServer } from 'http';
import { setupSocket } from './config/socket.js';

// Replace app.listen with:
const server = createServer(app);
setupSocket(server);

async function start() {
  try {
    await sequelize.authenticate();
    console.log('Database connected.');
    await sequelize.sync({ force: false });
    console.log('Models synced.');
    server.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Startup failed:', err);
    process.exit(1);
  }
}
```

- [ ] **Step 3: Commit**

```bash
git add -A
git commit -m "feat: add Socket.IO WebSocket for real-time order notifications"
```

---

### Task 10: Route Registration & Final Server Wiring

**Files:**
- Modify: `packages/server/src/index.ts`

- [ ] **Step 1: Wire all routes into index.ts**

Final `packages/server/src/index.ts` should import and register all routes:
- `/api/auth` → auth routes
- `/api/merchants` → public merchant routes
- `/api/users` → user routes (userAuth)
- `/api/orders` → order routes (userAuth)
- `/api/reviews` → review routes
- `/api/payment` → payment routes (userAuth)
- `/api/merchant` → merchant routes (merchantAuth)
- Global error handler

Verify by starting the server and hitting `GET /api/health`.

- [ ] **Step 2: Commit**

```bash
git add -A
git commit -m "feat: wire all routes into Express server"
```

---

### Task 11: Seed Data

**Files:**
- Create: `packages/server/src/seed.ts`

- [ ] **Step 1: Create seed script with sample merchants, categories, and dishes**

```typescript
// packages/server/src/seed.ts
import bcrypt from 'bcrypt';
import { sequelize } from './config/database.js';
import { Merchant, Category, Dish } from './models/index.js';

async function seed() {
  await sequelize.sync({ force: true });
  console.log('Database reset.');

  const merchants = [
    { name: '汉堡王', category: '快餐', description: '真正的火烤', address: '人民路100号', phone: '13800001111', openTime: '08:00', closeTime: '22:00', deliveryRange: 5, minOrder: 20, deliveryFee: 3, password: await bcrypt.hash('123456', 10) },
    { name: '撸串大师', category: '烧烤', description: '夜宵首选', address: '烧烤街88号', phone: '13800002222', openTime: '16:00', closeTime: '02:00', deliveryRange: 3, minOrder: 50, deliveryFee: 5, password: await bcrypt.hash('123456', 10) },
    { name: '茶百道', category: '奶茶', description: '好喝不贵', address: '步行街55号', phone: '13800003333', openTime: '09:00', closeTime: '22:00', deliveryRange: 5, minOrder: 15, deliveryFee: 2, password: await bcrypt.hash('123456', 10) },
    { name: '海底捞', category: '火锅', description: '服务至上', address: '中心广场1号', phone: '13800004444', openTime: '10:00', closeTime: '次日07:00', deliveryRange: 8, minOrder: 100, deliveryFee: 8, password: await bcrypt.hash('123456', 10) },
    { name: '披萨星球', category: '西餐', description: '现做披萨', address: '美食广场2楼', phone: '13800005555', openTime: '10:00', closeTime: '22:00', deliveryRange: 6, minOrder: 30, deliveryFee: 5, password: await bcrypt.hash('123456', 10) },
  ];

  const createdMerchants = await Merchant.bulkCreate(merchants);

  const menuData: Record<string, { category: string; dishes: { name: string; price: number; description: string }[] }[]> = {
    '汉堡王': [
      { category: '经典汉堡', dishes: [
        { name: '经典皇堡', price: 32, description: '火烤牛肉饼' },
        { name: '双层芝士堡', price: 28, description: '双层芝士双层牛' },
        { name: '辣鸡腿堡', price: 22, description: '香辣鸡腿' },
      ]},
      { category: '小食', dishes: [
        { name: '薯条(大)', price: 12, description: '金黄酥脆' },
        { name: '鸡块(6块)', price: 15, description: '外酥里嫩' },
        { name: '洋葱圈', price: 10, description: '香脆洋葱圈' },
      ]},
      { category: '饮料', dishes: [
        { name: '可口可乐(大)', price: 8, description: '冰爽可乐' },
        { name: '雪碧(大)', price: 8, description: '柠檬味汽水' },
      ]},
    ],
    '撸串大师': [
      { category: '肉类串串', dishes: [
        { name: '羊肉串(10串)', price: 35, description: '正宗新疆风味' },
        { name: '牛肉串(10串)', price: 30, description: '鲜嫩多汁' },
        { name: '鸡翅(5个)', price: 25, description: '蜜汁烤翅' },
      ]},
      { category: '海鲜', dishes: [
        { name: '烤鱿鱼', price: 18, description: '铁板烤鱿鱼' },
        { name: '烤生蚝(6个)', price: 38, description: '蒜蓉生蚝' },
      ]},
    ],
    '茶百道': [
      { category: '奶茶系列', dishes: [
        { name: '杨枝甘露', price: 18, description: '芒果西米椰奶' },
        { name: '珍珠奶茶', price: 12, description: '经典珍珠奶茶' },
        { name: '芋泥波波', price: 16, description: '手工芋泥' },
      ]},
      { category: '果茶系列', dishes: [
        { name: '满杯百香果', price: 16, description: '新鲜百香果' },
        { name: '草莓摇摇乐', price: 18, description: '新鲜草莓' },
      ]},
    ],
    '海底捞': [
      { category: '锅底', dishes: [
        { name: '番茄锅底', price: 68, description: '浓郁番茄' },
        { name: '麻辣锅底', price: 78, description: '正宗川味' },
      ]},
      { category: '肉类', dishes: [
        { name: '精品肥牛', price: 58, description: '雪花肥牛' },
        { name: '鲜切羊肉', price: 62, description: '内蒙羊肉' },
        { name: '虾滑', price: 38, description: '手打虾滑' },
      ]},
      { category: '蔬菜豆制品', dishes: [
        { name: '冻豆腐', price: 12, description: '吸满汤汁' },
        { name: '土豆片', price: 10, description: '薄切土豆' },
        { name: '金针菇', price: 12, description: '必点蔬菜' },
      ]},
    ],
    '披萨星球': [
      { category: '经典披萨', dishes: [
        { name: '玛格丽特披萨(9寸)', price: 58, description: '番茄芝士罗勒' },
        { name: '意式肉酱披萨(9寸)', price: 68, description: '肉酱芝士培根' },
        { name: '海鲜至尊披萨(9寸)', price: 78, description: '虾仁鱿鱼蟹柳' },
      ]},
      { category: '意面', dishes: [
        { name: '奶油培根意面', price: 32, description: '经典奶油培根' },
        { name: '番茄肉酱意面', price: 28, description: '意式肉酱' },
      ]},
    ],
  };

  for (const merchant of createdMerchants) {
    const categories = menuData[merchant.name] || [];
    for (let i = 0; i < categories.length; i++) {
      const cat = await Category.create({
        merchantId: merchant.id,
        name: categories[i].category,
        sortOrder: i,
      });
      for (let j = 0; j < categories[i].dishes.length; j++) {
        const d = categories[i].dishes[j];
        await Dish.create({
          merchantId: merchant.id,
          categoryId: cat.id,
          name: d.name,
          price: d.price,
          description: d.description,
          sortOrder: j,
        });
      }
    }
  }

  console.log('Seed complete! Created 5 merchants with menus.');
  console.log('Merchant login: phone=13800001111, password=123456');
}

seed().then(() => process.exit(0));
```

- [ ] **Step 2: Run seed**

Run: `pnpm --filter @ai-delivery/server seed`
Expected: "Seed complete! Created 5 merchants with menus."

- [ ] **Step 3: Verify all APIs work**

```bash
# Health check
curl http://localhost:3000/api/health

# Merchant list
curl http://localhost:3000/api/merchants

# Merchant detail
curl http://localhost:3000/api/merchants/1/menu

# User login
curl -X POST http://localhost:3000/api/auth/send-code -H "Content-Type: application/json" -d '{"phone":"13800138000"}'
curl -X POST http://localhost:3000/api/auth/login -H "Content-Type: application/json" -d '{"phone":"13800138000","code":"1234"}'

# Merchant login
curl -X POST http://localhost:3000/api/auth/login -H "Content-Type: application/json" -d '{"phone":"13800001111","password":"123456","role":"merchant"}'
```

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat: add seed script with 5 sample merchants and full menus"
```

---

## Summary

| Task | Description | Files |
|------|-------------|-------|
| 1 | Monorepo & shared package | root config, shared types |
| 2 | Server scaffold & DB connection | Express entry, Sequelize config |
| 3 | Database models | 8 models + associations |
| 4 | Auth middleware & utilities | JWT, error handler, helpers |
| 5 | Auth routes | SMS login, merchant login |
| 6 | Public merchant routes | List, detail, menu |
| 7 | User routes | Profile, orders, reviews, payment |
| 8 | Merchant routes | Profile, dishes CRUD, orders, stats |
| 9 | WebSocket | Socket.IO setup & events |
| 10 | Final wiring | All routes connected |
| 11 | Seed data | 5 merchants with menus |

**Next phase:** Phase 2 - Customer Frontend (Vue3)
