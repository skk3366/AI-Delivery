# AI-Delivery 当前进度

## 已完成
1. Phase 1 全部代码已写完（11个任务）
2. 数据库配置已改为 SQLite（database.ts + .env 已创建）
3. stats.ts 中的 MySQL 列名（created_at, total_amount）已修复为 camelCase

## 待完成
1. **安装依赖** — `pnpm install`（当前 bash 环境找不到 pnpm，需要用 cmd 或 PowerShell 执行）
   - 解决方案：`cmd /c "cd /d E:\AI-Delivery && pnpm install"`
   - 或者 `powershell -Command "cd E:\AI-Delivery; pnpm install"`
2. **运行 seed** — `pnpm --filter @ai-delivery/server seed`
3. **启动服务测试** — `pnpm dev:server`，然后 curl 测试各 API
4. **初始化 git** — `git init` + 首次提交
5. **Phase 2** — 客户端前端（Vue3），还没开始
6. **Phase 3** — 商家端前端，还没开始

## 遗留进程
- PID 9208 是残留 node 僵尸进程，重启电脑后自动消失

## 测试账号
- 用户登录：任意手机号 + 验证码 1234（dev 模式）
- 商家登录：phone=13800001111, password=123456（汉堡王）
