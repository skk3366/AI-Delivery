# AI-Delivery 企业级改造设计文档

> 日期: 2026-04-01
> 范围: 核心基建（MySQL 迁移 + 高优先级 8 项）
> 方案: 逐层加固（方案 A）

## 项目背景

AI-Delivery 是一个外卖平台（pnpm monorepo），当前技术栈：
- **server**: Express + Sequelize + SQLite3 + Socket.IO + JWT
- **customer**: Vue3 + Pinia + Vite (端口 5173)
- **merchant**: Vue3 + Pinia + ECharts (端口 5174)
- **shared**: TypeScript 类型定义和常量

用途：学习练手 / 作品集展示

## 改造目标

将项目从"能跑的 demo"提升到"企业级标准"，聚焦：
1. SQLite → MySQL 迁移
2. 高优先级 8 项完善（安全、验证、错误处理、业务、文档、测试）

## 整体架构

改造后架构不变（仍然是 Express + Sequelize + Vue3 monorepo），但后端增加：
- MySQL 连接池
- 分层错误处理
- zod 请求验证
- 请求限流
- JWT 双 token 机制
- Swagger API 文档
- vitest 测试框架

## 5 阶段 15 任务

### 阶段 1：基础设施（MySQL + 配置）

#### T1: 安装 MySQL
- 安装 MySQL 8.0 社区版到 `E:\MySQL\`
- 创建数据库 `ai_delivery`，字符集 utf8mb4
- 创建测试数据库 `ai_delivery_test`
- 开发环境：root 用户，密码为空

#### T2: 项目依赖迁移
- 移除 `sqlite3`，安装 `mysql2`
- 修改 `database.ts`：dialect 改为 mysql，配置连接参数
- 连接池：min 2, max 10, acquire 30000ms, idle 10000ms
- 更新 `.env` 添加 MySQL 连接参数
- 更新 `pnpm-workspace.yaml` 的 onlyBuiltDependencies（移除 sqlite3）

#### T3: Sequelize 模型适配
- 检查所有模型的 DataTypes 是否兼容 MySQL
- SQLite 的 `DataTypes.JSON` 在 MySQL 8.0 中原生支持，无需修改
- 确保 `sequelize.sync()` 正确创建所有表
- 添加适当的索引（userId、merchantId、orderNo 等）

#### T4: 数据迁移与验证
- 运行 seed 脚本填充测试数据
- 启动项目，用 Playwright MCP 测试客户端和商家端基本流程
- 验证：登录 → 浏览商家 → 下单 → 商家接单 → 完成

### 阶段 2：错误处理 + 输入验证

#### T5: 全局错误处理重构
- 创建 `src/utils/AppError.ts` 自定义错误类
- 错误分类：
  - `ValidationError` (400)
  - `AuthenticationError` (401)
  - `ForbiddenError` (403)
  - `NotFoundError` (404)
  - `ConflictError` (409)
  - `RateLimitError` (429)
  - `InternalError` (500)
- 统一响应格式：`{ success: false, code, message, errors? }`
- 生产环境不暴露堆栈
- 重构 `errorHandler` 中间件

#### T6: 请求验证中间件
- 安装 `zod`
- 创建 `src/middleware/validate.ts` 通用验证中间件
- 为所有 POST/PUT 路由编写 zod schema：
  - 登录/注册：手机号格式、密码长度
  - 创建订单：必填字段、金额校验
  - 商家菜品：名称、价格、库存
  - 用户地址：必填字段
  - 评价：评分范围、内容长度
- 验证失败返回 `{ code: 400, message, errors: [字段级错误] }`

#### T7: 环境变量管理
- 完善 `.env` 和 `.env.example`
- 添加 `zod` 环境变量校验（启动时验证必填项）
- 变量清单：
  - `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`
  - `JWT_SECRET` (32+ 字符), `JWT_EXPIRES_IN`, `JWT_REFRESH_EXPIRES_IN`
  - `PORT`, `NODE_ENV`, `SMS_MODE`

### 阶段 3：安全加固

#### T8: 请求限流
- 安装 `express-rate-limit`
- 全局限流：100 次/15 分钟/IP
- 登录接口：5 次/15 分钟（防暴力破解）
- 创建订单：10 次/分钟
- 限流响应：`{ code: 429, message: "请求过于频繁，请稍后再试" }`

#### T9: JWT 安全增强
- Access Token：15 分钟过期
- Refresh Token：7 天过期
- 登录时返回双 token
- 添加 `/api/auth/refresh` 刷新接口
- Refresh Token 存储在 httpOnly cookie
- 密钥从 .env 读取，启动时校验长度

#### T10: HTTP 安全头
- 安装 `helmet`
- 配置合适的 CSP（允许前端 localhost 开发）
- 收紧 CORS（从 `*` 改为指定 origin）
- 添加 `X-Content-Type-Options: nosniff`
- 添加 `X-Frame-Options: DENY`

### 阶段 4：业务完善

#### T11: 订单取消功能
- 用户可取消 `pending_payment` 和 `paid` 状态的订单
- `paid` 状态取消时模拟退款
- 添加 `POST /api/orders/:id/cancel` 接口
- 前端添加取消按钮（带确认弹窗）
- Socket.IO 推送取消通知给商家

#### T12: 订单状态流转完善
- 完善状态流转规则：
  - `pending_payment` → `paid` / `cancelled`
  - `paid` → `accepted` / `cancelled`（超时 30 分钟自动取消）
  - `accepted` → `preparing`
  - `preparing` → `delivering`
  - `delivering` → `completed`
- 实现超时自动取消（定时检查 paid 状态订单）
- 后端校验每次状态变更是否合法
- 返回 400 如果状态流转不合法

### 阶段 5：文档 + 测试

#### T13: Swagger API 文档
- 安装 `swagger-ui-express` + `swagger-jsdoc`
- 在 `http://localhost:3000/api-docs` 提供交互式文档
- 为所有 API 路由添加 JSDoc 注释（tags、summary、parameters、responses）
- 配置 API 基本信息（title、version、description）

#### T14: 单元测试
- 安装 `vitest` + `supertest`
- 配置测试环境（使用 `ai_delivery_test` 数据库）
- 编写测试用例：
  - 认证模块：登录成功/失败、token 验证
  - 订单模块：创建订单、状态流转、取消订单
  - 商家模块：菜品 CRUD
  - 验证中间件：无效输入返回 400

#### T15: 集成测试
- 测试完整订单流程：
  - 用户注册 → 登录 → 浏览商家 → 下单 → 支付 → 商家接单 → 制作 → 配送 → 完成 → 评价
- 测试错误场景：
  - 未登录访问受保护路由
  - 重复下单
  - 非法状态流转
- 测试限流：
  - 超过限流阈值返回 429

## 技术选型

| 需求 | 选型 | 理由 |
|------|------|------|
| MySQL 驱动 | mysql2 | Sequelize 官方推荐，支持 Promise |
| 输入验证 | zod | 类型安全，与 TypeScript 完美配合 |
| 请求限流 | express-rate-limit | Express 生态标准 |
| HTTP 安全 | helmet | Express 安全头标准中间件 |
| API 文档 | swagger-ui-express + swagger-jsdoc | 从注释自动生成，维护成本低 |
| 测试 | vitest + supertest | vitest 比 jest 快，supertest 是 HTTP 测试标准 |
| 环境变量校验 | zod | 复用 zod，无需额外依赖 |

## 成功标准

1. MySQL 数据库正常连接，所有表正确创建
2. 所有 API 请求都经过验证，非法输入返回 400
3. 限流生效，超限返回 429
4. JWT 双 token 机制正常工作
5. 订单可取消，状态流转合法
6. Swagger 文档可访问，覆盖所有 API
7. 测试通过率 100%
8. 项目可正常启动，客户端和商家端功能正常
