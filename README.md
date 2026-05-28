# AI-Delivery

AI-powered food delivery platform built with a modern full-stack architecture.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | Express + Sequelize + MySQL + Socket.IO + JWT |
| Customer | Vue 3 + Pinia + Vite |
| Merchant | Vue 3 + Pinia + ECharts |
| Admin | Vue 3 + Pinia (Dashboard, User/Merchant/Order management) |
| Shared | TypeScript types and constants |
| Architecture | pnpm monorepo |

## Features

- **Customer端**: 浏览商家、菜品下单、订单追踪、评价系统
- **Merchant端**: 菜品管理、订单处理、营业数据可视化 (ECharts)
- **Admin端**: 平台管理仪表盘、用户/商家/订单管理、系统设置
- **实时通信**: Socket.IO 支持订单状态实时推送
- **安全**: JWT 认证、请求校验、速率限制、安全响应头
- **API文档**: Swagger 集成

## Project Structure

```
AI-Delivery/
├── packages/
│   ├── server/       # Express backend (port 3000)
│   ├── customer/     # Customer frontend (port 5173)
│   ├── merchant/     # Merchant frontend (port 5174)
│   ├── admin/        # Admin dashboard (port 5175)
│   └── shared/       # Shared TypeScript types
├── docs/             # Design specs & plans
└── start.js          # One-click dev startup script
```

## Getting Started

### Prerequisites

- Node.js 18+
- MySQL 8.0+
- pnpm

### Install

```bash
pnpm install
```

### Configure

Copy `.env.example` to `.env` and update database credentials:

```bash
cp .env.example .env
```

### Run

Start all services at once:

```bash
node start.js
```

Or start individually:

```bash
pnpm dev:server    # Backend (port 3000)
pnpm dev:customer  # Customer frontend (port 5173)
pnpm dev:merchant  # Merchant frontend (port 5174)
```

## License

MIT
