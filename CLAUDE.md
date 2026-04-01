# AI-Delivery - 企业级改造 Agent 工作流

## 项目上下文

AI-Delivery 是一个外卖平台，pnpm monorepo 架构：
- **server**: Express + Sequelize + MySQL + Socket.IO + JWT（端口 3000）
- **customer**: Vue3 + Pinia + Vite（端口 5173）
- **merchant**: Vue3 + Pinia + ECharts（端口 5174）
- **shared**: TypeScript 类型定义和常量

## 强制工作流

每个 Agent 会话必须遵循以下步骤：

### Step 1: 启动环境

```bash
node E:/AI-Delivery/start.js
```

或分别启动：
```bash
pnpm dev:server    # 后端
pnpm dev:customer  # 客户端
pnpm dev:merchant  # 商家端
```

### Step 2: 选择任务

读取 `task.json`，选择一个 `passes: false` 的任务。优先级：
1. 按阶段顺序（阶段 1 → 2 → 3 → 4 → 5）
2. 同阶段内按 id 顺序

### Step 3: 实现任务

- 仔细阅读任务描述和步骤
- 遵循现有代码模式和约定
- 每完成一个步骤，确保能编译通过

### Step 4: 测试验证

**强制测试要求：**

1. **后端修改**：
   - 确保后端能正常启动（`pnpm dev:server`）
   - 如有 Swagger，访问 `http://localhost:3000/api-docs` 验证
   - 运行 `npx vitest run` 确保测试通过

2. **前端修改**：
   - 必须用 Playwright MCP 在浏览器中测试
   - 验证页面能正确加载
   - 验证交互功能正常

3. **数据库修改**：
   - 验证表结构正确
   - 验证 seed 数据正确
   - 验证 API 返回正确数据

**测试清单：**
- [ ] 后端正常启动，无报错
- [ ] 前端正常启动，无报错
- [ ] 相关功能在浏览器中正常工作
- [ ] 测试通过（如有）
- [ ] 无 TypeScript 错误

### Step 5: 更新进度

将工作记录到 `progress.txt`：

```
## [Date] - Task T[id]: [title]

### What was done:
- [具体修改]

### Testing:
- [如何测试的]

### Notes:
- [给后续 Agent 的备注]
```

### Step 6: 提交更改

**所有更改必须在同一个 commit 中提交，包括 task.json 更新！**

```bash
git add .
git commit -m "T[id]: [title] - completed"
```

## 阻塞处理

需要人工介入时：
- 禁止提交 commit
- 禁止标记任务为完成
- 在 progress.txt 记录阻塞原因
- 输出阻塞信息等待人工处理

## 项目结构

```
E:/AI-Delivery/
├── CLAUDE.md          # 本文件 - Agent 工作流
├── task.json          # 任务定义（真相来源）
├── progress.txt       # 进度日志
├── start.js           # 一键启动脚本
├── packages/
│   ├── server/        # 后端
│   ├── customer/      # 客户端前端
│   ├── merchant/      # 商家端前端
│   └── shared/        # 共享类型
└── docs/
    └── superpowers/specs/  # 设计文档
```

## 关键规则

1. **一次一个任务** - 专注于完成一个任务
2. **测试后标记完成** - 所有步骤必须通过
3. **UI 修改必须浏览器测试** - 用 Playwright MCP
4. **记录到 progress.txt** - 帮助后续 Agent 理解
5. **一个 commit 一个任务** - 代码 + progress.txt + task.json 在同一个 commit
6. **不删除任务** - 只将 `passes: false` 改为 `true`
7. **阻塞时停止** - 需要人工介入时停止并记录

## 测试账号

- 用户登录：任意手机号 + 验证码 1234（dev 模式）
- 商家登录：phone=13800001111, password=123456（汉堡王）

## 常用命令

```bash
# 在 E:/AI-Delivery/
node start.js              # 启动所有服务
pnpm dev:server            # 仅后端
pnpm dev:customer          # 仅客户端
pnpm dev:merchant          # 仅商家端

# 在 packages/server/
npx vitest run             # 运行测试
npx vitest watch           # 监听测试
```
