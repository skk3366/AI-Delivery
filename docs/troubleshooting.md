# AI-Delivery 问题排查记录

> 开发过程中遇到的所有问题及解决方案，供后续维护参考。

---

## 目录

- [1. Phase 1 - 后端问题](#1-phase-1---后端问题)
  - [1.1 `@ai-delivery/shared` 模块导入失败](#11-ai-deliveryshared-模块导入失败)
  - [1.2 stats.ts 列名与 SQLite 不兼容](#12-statsts-列名与-sqlite-不兼容)
  - [1.3 pnpm 递归调用失败](#13-pnpm-递归调用失败)
  - [1.4 商家登录接口缺失 (404)](#14-商家登录接口缺失-404)
  - [1.5 profile 路由路径重复 (404)](#15-profile-路由路径重复-404)
  - [1.6 merchantAuth 中间件异步处理问题](#16-merchantauth-中间件异步处理问题)
- [2. Phase 2 - 客户端前端问题](#2-phase-2---客户端前端问题)
  - [2.1 TypeScript 类型错误](#21-typescript-类型错误)
  - [2.2 Vue Router history 模式 404](#22-vue-router-history-模式-404)
- [3. Phase 3 - 商家端前端问题](#3-phase-3---商家端前端问题)
  - [3.1 TypeScript 类型错误](#31-typescript-类型错误)
  - [3.2 Store 导入名不匹配](#32-store-导入名不匹配)
  - [3.3 Dishes.vue API 导入不存在](#33-dishesvue-api-导入不存在)
  - [3.4 Router 引用 Layout 路径错误](#34-router-引用-layout-路径错误)
  - [3.5 Axios 拦截器返回类型与 TS 不一致](#35-axios-拦截器返回类型与-ts-不一致)
- [4. 启动器问题](#4-启动器问题)
  - [4.1 端口被占用 (EADDRINUSE)](#41-端口被占用-eaddrinuse)
  - [4.2 登录报 "Cannot read properties of undefined (reading 'token')"](#42-登录报-cannot-read-properties-of-undefined-reading-token)
  - [4.3 Chrome 扩展报 "runtime.lastError"](#43-chrome-扩展报-runtimeerror)
- [5. 项目配置](#5-项目配置)
  - [5.1 pnpm 在 Git Bash 中找不到](#51-pnpm-在-git-bash-中找不到)
  - [5.2 PowerShell 中文编码乱码](#52-powershell-中文编码乱码)

---

## 1. Phase 1 - 后端问题

### 1.1 `@ai-delivery/shared` 模块导入失败

**错误信息：**
```
SyntaxError: The requested module '@ai-delivery/shared' does not provide an export named 'ORDER_STATUS_FLOW'
```

**原因：** Node.js 无法解析 pnpm workspace 的 TypeScript 导出。即使 `package.json` 配置了 `exports`，运行时也无法直接使用。

**解决方案：** 将 `ORDER_STATUS_FLOW` 常量直接内联到使用它的文件中，不依赖 shared 包。

```typescript
// packages/server/src/routes/merchant/orders.ts
// 不用: import { ORDER_STATUS_FLOW } from '@ai-delivery/shared'
const ORDER_STATUS_FLOW: string[][] = [
  ['pending_payment', 'paid', 'accepted', 'preparing', 'delivering', 'completed'],
  ['pending_payment', 'cancelled'],
  ['paid', 'cancelled'],
];
```

**文件：** `packages/server/src/routes/merchant/orders.ts`

---

### 1.2 stats.ts 列名与 SQLite 不兼容

**错误信息：** 查询结果为空或字段名不对。

**原因：** 设计文档用 MySQL（蛇形命名 `total_amount`），实际用 SQLite（驼峰命名 `totalAmount`）。Sequelize 在 SQLite 下不会自动做列名转换。

**解决方案：** 将所有列名改为驼峰格式：

```typescript
// 修改前
col('created_at')
literal('total_amount')

// 修改后
col('createdAt')
literal('totalAmount')
```

**文件：** `packages/server/src/routes/merchant/stats.ts`

---

### 1.3 pnpm 递归调用失败

**错误信息：** `pnpm: command not found` 或递归调用卡住。

**原因：** pnpm workspace 的 `pnpm --filter` 在 Git Bash 环境中解析路径有问题。

**解决方案：** 直接用 `npx tsx` 启动，不用 pnpm 递归：

```bash
cd packages/server
npx tsx src/index.ts
```

**文件：** 启动方式

---

### 1.4 商家登录接口缺失 (404)

**错误信息：** `Cannot POST /api/merchant/login`

**原因：** 后端 `packages/server/src/routes/merchant/index.ts` 只有 profile/dishes/orders/stats 四个子路由，没有 login 端点。商家前端调用 `/api/merchant/login` 找不到路由。

**解决方案：** 在 merchant/index.ts 中添加 login 路由：

```typescript
router.post('/login', async (req: Request, res: Response) => {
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
});
```

**文件：** `packages/server/src/routes/merchant/index.ts`

---

### 1.5 profile 路由路径重复 (404)

**错误信息：** `Cannot GET /api/merchant/profile`

**原因：** `profile.ts` 中路由定义为 `router.get('/profile')`，但 `index.ts` 挂载时用 `router.use('/profile', profileRoutes)`，导致实际路径变成 `/api/merchant/profile/profile`。

**解决方案：** profile.ts 中的路由改为根路径 `/`：

```typescript
// 修改前
router.get('/profile', ...)
router.put('/profile', ...)

// 修改后
router.get('/', ...)
router.put('/', ...)
```

**规则：** 如果 `index.ts` 用 `router.use('/xxx', routes)` 挂载，子路由文件中不要再加 `/xxx` 前缀。

**文件：** `packages/server/src/routes/merchant/profile.ts`

---

### 1.6 merchantAuth 中间件异步处理问题

**问题：** `merchantAuth` 中间件使用 `(async () => { ... })()` 模式处理异步操作，Express 不会等待这个 IIFE 完成，可能导致请求挂起或返回异常。

**现状：** 当前代码能工作但不是最佳实践。建议改为 `async` 中间件：

```typescript
// 当前（可用但不推荐）
export function merchantAuth(req, res, next) {
  const token = req.headers.authorization?.replace('Bearer ', '');
  try {
    const decoded = jwt.verify(token, secret);
    (async () => {
      const merchant = await Merchant.findByPk(decoded.merchantId);
      req.merchant = merchant;
      next();
    })();
  } catch { ... }
}

// 推荐
export async function merchantAuth(req, res, next) {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) return res.status(401).json({ code: 401, message: '未登录' });
  try {
    const decoded = jwt.verify(token, secret);
    const merchant = await Merchant.findByPk(decoded.merchantId);
    if (!merchant) return res.status(401).json({ code: 401, message: '商家不存在' });
    req.merchant = merchant;
    next();
  } catch { ... }
}
```

**文件：** `packages/server/src/middleware/auth.ts`

---

## 2. Phase 2 - 客户端前端问题

### 2.1 TypeScript 类型错误

**错误信息：**
```
TS2345: Argument of type '{ dishId: ... }' is not assignable to parameter of type '{ id: ... }'
TS2322: Type 'number | null' is not assignable to type 'number'
TS2740: Type 'AxiosResponse' is missing properties from type 'any[]'
```

**原因：**
1. Cart store 的 `addItem` 参数用 `id`，但 CartItem 接口用 `dishId`
2. `cartStore.merchantId` 可能为 `null`，createOrder 期望 `number`
3. Axios 拦截器返回 `data.data`（解包后），但 TS 类型推断仍是 `AxiosResponse`

**解决方案：**
- Cart.vue 中传参时映射字段名：`{ id: item.dishId, name: item.name, ... }`
- 使用非空断言：`cartStore.merchantId!`
- 双重类型转换：`await getMenu(id) as unknown as any[]`

**文件：** `packages/customer/src/views/Cart.vue`、`Checkout.vue`、`MerchantDetail.vue`

---

### 2.2 Vue Router history 模式 404

**错误信息：** `Failed to load resource: the server responded with a status of 404`

**原因：** 使用 `createWebHistory()` 模式时，浏览器直接访问 `/login` 等子路由，Vite dev server 找不到对应文件返回 404。

**解决方案：** Vite 对 SPA 默认支持 history 回退，确保 `vite.config.ts` 中设置了 `appType: 'spa'`。如果仍有问题，从根路径 `/` 进入让 Vue Router 自动重定向。

**文件：** `packages/customer/vite.config.ts`、`packages/merchant/vite.config.ts`

---

## 3. Phase 3 - 商家端前端问题

### 3.1 TypeScript 类型错误

与 Phase 2 相同的 Axios 拦截器类型问题。

**解决方案：** 在 store 和视图中使用 `as any` 或 `as unknown as` 进行类型断言。

---

### 3.2 Store 导入名不匹配

**错误信息：** `useAuthStore is not a function`

**原因：** auth store 导出名是 `useMerchantAuthStore`，但 Layout.vue、Login.vue、Profile.vue 中导入为 `useAuthStore`。

**解决方案：** 统一使用正确的导出名：

```typescript
// 错误
import { useAuthStore } from '../stores/auth'

// 正确
import { useMerchantAuthStore } from '../stores/auth'
```

**文件：** `packages/merchant/src/components/Layout.vue`、`views/Login.vue`、`views/Profile.vue`

---

### 3.3 Dishes.vue API 导入不存在

**错误信息：** 模块未导出 `createCategory`、`updateCategory`、`deleteCategory`

**原因：** 后端用一个 `/dishes` 端点通过 `type` 参数区分分类和菜品操作，不存在单独的分类 API。子代理在生成代码时自行创建了这些不存在的导入。

**解决方案：** 复用现有 API，通过 `type` 参数区分：

```typescript
// 新增分类
await createDish({ type: 'category', name: 'xxx', sortOrder: 0 })

// 更新分类
await updateDish(categoryId, { type: 'category', name: 'xxx' })

// 删除分类
await deleteDishApi(categoryId, 'category')
```

**文件：** `packages/merchant/src/views/Dishes.vue`、`api/dishes.ts`

---

### 3.4 Router 引用 Layout 路径错误

**错误信息：** `Could not resolve "../views/Layout.vue" from "src/router/index.ts"`

**原因：** Layout.vue 组件放在 `components/` 目录下，但 router 引用为 `views/Layout.vue`。

**解决方案：**

```typescript
// 错误
component: () => import('../views/Layout.vue')

// 正确
component: () => import('../components/Layout.vue')
```

**文件：** `packages/merchant/src/router/index.ts`

---

### 3.5 Axios 拦截器返回类型与 TS 不一致

**问题：** Axios 拦截器返回 `data.data`（解包后的数据），但 TypeScript 仍认为返回类型是 `AxiosResponse`，导致 `await apiCall()` 的类型不正确。

**解决方案：** 在需要的地方使用类型断言：

```typescript
const result = await getDishes() as unknown as Category[]
const response: any = await loginApi({ phone, password })
```

**注意：** 这是 Axios 的已知限制，拦截器改变了返回值但 TypeScript 不知道。

---

## 4. 启动器问题

### 4.1 端口被占用 (EADDRINUSE)

**错误信息：**
```
Error: listen EADDRINUSE: address already in use :::3000
```

**原因：** 上次启动的服务没有完全关闭（Ctrl+C 有时杀不干净子进程），端口 3000/5173/5174 被占用。

**解决方案：** 在 `start.js` 启动器中自动检测并杀掉占用端口的进程：

```javascript
function killPort(port) {
  const result = execSync(`netstat -ano | findstr :${port}`, { encoding: 'utf-8' })
  // 解析 PID 并 taskkill /F /PID
}
```

**文件：** `start.js`

---

### 4.2 登录报 "Cannot read properties of undefined (reading 'token')"

**错误信息：** `Cannot read properties of undefined (reading 'token')`

**原因：** 后端服务因端口冲突未启动，Vite 代理请求失败，Axios 返回 undefined。

**解决方案：** 确保所有服务完全启动后再操作。使用修复后的 `start.js` 会自动清理旧进程并等待端口释放。

---

### 4.3 Chrome 扩展报 "runtime.lastError"

**错误信息：** `Unchecked runtime.lastError: The message port closed before a response was received.`

**原因：** 这是 Chrome 浏览器扩展（翻译、广告拦截等）的内部错误，与项目代码无关。

**解决方案：** 直接忽略。如果觉得干扰，可以在 Chrome 设置 → 扩展中逐个禁用排查是哪个扩展。

---

## 5. 项目配置

### 5.1 pnpm 在 Git Bash 中找不到

**错误信息：** `pnpm: command not found`

**原因：** pnpm 安装在非标准路径，Git Bash 的 PATH 中没有包含。

**解决方案：** 使用 PowerShell 并指定完整路径：

```bash
powershell -Command "& 'D:\AppCache\npm-global\pnpm.cmd' install"
```

**当前 pnpm 路径：** `D:\AppCache\npm-global\pnpm.cmd`

---

### 5.2 PowerShell 中文编码乱码

**问题：** 用 PowerShell 的 `-replace` 修改包含中文的文件时，中文字符变成乱码。

**解决方案：** 避免用 PowerShell 处理中文文件内容。改用 Write 工具完整重写文件，或用 Edit 工具做精确字符串替换。

---

## 测试账号

| 端 | 手机号 | 密码/验证码 |
|----|--------|------------|
| 用户端 | 任意手机号 | 验证码 `1234` |
| 商家端 (汉堡王) | 13800001111 | `123456` |
| 商家端 (撸串大师) | 13800002222 | `123456` |
| 商家端 (茶百道) | 13800003333 | `123456` |
| 商家端 (海底捞) | 13800004444 | `123456` |
| 商家端 (披萨星球) | 13800005555 | `123456` |

## 启动方式

```bash
cd E:\AI-Delivery
node start.js
```

访问地址：
- 客户端：http://localhost:5173
- 商家端：http://localhost:5174
- 后端 API：http://localhost:3000
