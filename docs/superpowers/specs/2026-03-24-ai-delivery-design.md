# AI-Delivery 外卖系统设计文档

## 概述

全栈外卖系统，Monorepo 架构，包含用户端、商家端、服务器端三端，全部连通。

## 技术栈

| 层 | 技术 |
|----|------|
| 用户端 | Vue3 + Vite + Pinia + Vue Router |
| 商家端 | Vue3 + Vite + Pinia + Vue Router |
| 服务器端 | Node.js + Express + Sequelize ORM |
| 数据库 | MySQL |
| 实时通信 | Socket.IO |
| 认证 | JWT |
| 支付 | 模拟支付（可替换为真实支付） |
| 短信 | 阿里云 SMS（开发期用固定验证码 1234） |
| 图表 | ECharts（商家端数据统计） |
| 包管理 | pnpm workspace (Monorepo) |

## 项目结构

```
E:\AI-Delivery\
  ├── package.json
  ├── pnpm-workspace.yaml
  ├── .env.example
  ├── docs/
  │   └── superpowers/specs/
  ├── packages/
  │   ├── shared/           # 共享类型 + 常量
  │   ├── server/           # 服务器端
  │   ├── customer/         # 用户端
  │   └── merchant/         # 商家端
```

## 数据库设计

### users（用户）
| 字段 | 类型 | 说明 |
|------|------|------|
| id | INT PK | 主键 |
| phone | VARCHAR(11) UNIQUE | 手机号 |
| nickname | VARCHAR(50) | 昵称 |
| avatar | VARCHAR(255) | 头像 URL |
| addresses | JSON | 地址列表（含默认地址标记） |
| created_at | DATETIME | 创建时间 |
| updated_at | DATETIME | 更新时间 |

### merchants（商家）
| 字段 | 类型 | 说明 |
|------|------|------|
| id | INT PK | 主键 |
| name | VARCHAR(100) | 店名 |
| category | VARCHAR(50) | 分类（快餐、烧烤、奶茶等） |
| description | TEXT | 店铺描述 |
| image | VARCHAR(255) | 店铺图片 |
| address | VARCHAR(255) | 地址 |
| phone | VARCHAR(11) | 联系电话 |
| open_time | TIME | 营业开始时间 |
| close_time | TIME | 营业结束时间 |
| delivery_range | INT | 配送范围（公里） |
| min_order | DECIMAL(10,2) | 起送金额 |
| delivery_fee | DECIMAL(10,2) | 配送费 |
| rating | DECIMAL(2,1) | 评分 |
| status | ENUM('open','closed') | 营业状态 |
| created_at | DATETIME | 创建时间 |
| updated_at | DATETIME | 更新时间 |

### categories（菜品分类）
| 字段 | 类型 | 说明 |
|------|------|------|
| id | INT PK | 主键 |
| merchant_id | INT FK | 所属商家 |
| name | VARCHAR(50) | 分类名 |
| sort_order | INT | 排序 |
| created_at | DATETIME | 创建时间 |

### dishes（菜品）
| 字段 | 类型 | 说明 |
|------|------|------|
| id | INT PK | 主键 |
| merchant_id | INT FK | 所属商家 |
| category_id | INT FK | 所属分类 |
| name | VARCHAR(100) | 菜品名 |
| description | TEXT | 描述 |
| price | DECIMAL(10,2) | 价格 |
| image | VARCHAR(255) | 图片 URL |
| stock | INT | 库存（-1 表示不限） |
| status | ENUM('on','off') | 上架/下架 |
| sort_order | INT | 排序 |
| created_at | DATETIME | 创建时间 |
| updated_at | DATETIME | 更新时间 |

### orders（订单）
| 字段 | 类型 | 说明 |
|------|------|------|
| id | INT PK | 主键 |
| order_no | VARCHAR(32) UNIQUE | 订单号 |
| user_id | INT FK | 用户 |
| merchant_id | INT FK | 商家 |
| status | ENUM | 订单状态 |
| total_amount | DECIMAL(10,2) | 总金额 |
| delivery_fee | DECIMAL(10,2) | 配送费 |
| address | JSON | 配送地址 |
| remark | VARCHAR(255) | 备注 |
| paid_at | DATETIME | 支付时间 |
| completed_at | DATETIME | 完成时间 |
| created_at | DATETIME | 创建时间 |
| updated_at | DATETIME | 更新时间 |

订单状态枚举：`pending_payment` → `paid` → `accepted` → `preparing` → `delivering` → `completed` / `cancelled`

### order_items（订单明细）
| 字段 | 类型 | 说明 |
|------|------|------|
| id | INT PK | 主键 |
| order_id | INT FK | 订单 |
| dish_id | INT FK | 菜品 |
| dish_name | VARCHAR(100) | 菜品名（冗余） |
| price | DECIMAL(10,2) | 单价（冗余） |
| quantity | INT | 数量 |

### reviews（评价）
| 字段 | 类型 | 说明 |
|------|------|------|
| id | INT PK | 主键 |
| order_id | INT FK | 订单 |
| user_id | INT FK | 用户 |
| merchant_id | INT FK | 商家 |
| rating | INT | 评分 1-5 |
| content | TEXT | 评价内容 |
| images | JSON | 评价图片 |
| created_at | DATETIME | 创建时间 |

### sms_codes（验证码）
| 字段 | 类型 | 说明 |
|------|------|------|
| id | INT PK | 主键 |
| phone | VARCHAR(11) | 手机号 |
| code | VARCHAR(6) | 验证码 |
| expires_at | DATETIME | 过期时间 |
| created_at | DATETIME | 创建时间 |

## 服务器端 API

### 公共 API
```
POST   /api/auth/send-code        发送验证码
POST   /api/auth/login             登录
GET    /api/merchants              商家列表（分页、分类筛选）
GET    /api/merchants/:id          商家详情
GET    /api/merchants/:id/menu     商家菜单
```

### 用户端 API（需用户 JWT）
```
GET    /api/users/profile          个人信息
PUT    /api/users/profile          更新个人信息
PUT    /api/users/address          管理收货地址
POST   /api/orders                 下单
GET    /api/orders                 订单列表
GET    /api/orders/:id             订单详情
POST   /api/reviews                提交评价
GET    /api/reviews/:merchantId    商家评价列表
POST   /api/payment/create         创建模拟支付
POST   /api/payment/callback       支付回调
```

### 商家端 API（需商家 JWT）
```
GET    /api/merchant/profile       商家信息
PUT    /api/merchant/profile       更新商家信息
GET    /api/merchant/dishes        菜品列表
POST   /api/merchant/dishes        新增菜品
PUT    /api/merchant/dishes/:id    更新菜品
DELETE /api/merchant/dishes/:id    删除菜品
GET    /api/merchant/orders        订单列表
PUT    /api/merchant/orders/:id/status  更新订单状态
GET    /api/merchant/stats         营业统计
```

## 实时通信（WebSocket）

事件定义：
- `new_order`：服务端 → 商家端（新订单通知）
- `order_status_changed`：服务端 → 用户端（订单状态更新）
- `join_order`：客户端 → 服务端（加入订单房间）
- `leave_order`：客户端 → 服务端（离开订单房间）

## 用户端页面

```
/                   首页（搜索、分类、推荐商家）
/login              登录
/merchant/:id       商家详情（菜单、购物车）
/cart               购物车
/order/checkout     下单确认
/order/:id          订单详情（状态追踪）
/orders             订单列表
/profile            个人中心
/review/:orderId    评价
```

核心交互：首页分类横滑、商家页左分类右菜品、购物车底部弹出、WebSocket 订单推送。

## 商家端页面

```
/login              商家登录
/dashboard          仪表盘
/orders             订单管理
/dishes             菜品管理
/dishes/add         新增菜品
/profile            店铺设置
/stats              数据统计
```

核心交互：新订单弹窗提醒、一键接单、菜品拖拽排序、ECharts 营收图表。

## 开发顺序

1. **服务器端**：数据库 + API + 认证 + WebSocket
2. **用户端**：登录 + 浏览 + 下单 + 订单追踪
3. **商家端**：登录 + 菜品管理 + 订单处理 + 统计
4. **联调**：三端连通 + 修复 + 种子数据
