# MBS 智慧停车场 — 后端技术方案与开发计划

> 项目定位：面向评委的演示系统，允许虚构数据。后端提供真实 REST API，替换前端现有 Mock 层。

---

## 一、技术栈

| 层次 | 选型 | 说明 |
|------|------|------|
| 运行时 | Node.js 20 LTS | 稳定、与前端同语言 |
| Web 框架 | Koa 2 + koa-router | 轻量、中间件可组合 |
| 数据库 | PostgreSQL 16 | 关系型，适合订单/停车位场景 |
| 缓存 | Redis 7 | 存储 JWT 黑名单、会话、热点查询缓存 |
| ORM | Knex.js | SQL 构建器，方便迁移管理，比 Sequelize 更轻 |
| 认证 | jsonwebtoken (JWT) | Bearer Token，无状态 |
| 参数校验 | joi | 声明式 schema 校验 |
| 本地开发 | docker-compose | 一键拉起 Postgres + Redis |
| 线上部署 | Render.com | Web Service + Managed Postgres + Redis (free tier) |
| 环境配置 | dotenv | `.env` 管理各环境变量 |

---

## 二、目录结构

```
backend/
├── src/
│   ├── app.js               # Koa 实例，挂载中间件
│   ├── server.js            # 入口，监听端口
│   ├── config/
│   │   └── index.js         # 读取 env，导出配置常量
│   ├── db/
│   │   ├── knex.js          # Knex 实例
│   │   └── migrations/      # 数据库表结构迁移文件
│   ├── redis/
│   │   └── client.js        # Redis 连接
│   ├── middlewares/
│   │   ├── auth.js          # JWT 验证中间件
│   │   ├── errorHandler.js  # 全局错误捕获
│   │   └── validate.js      # joi 校验工厂
│   ├── routes/
│   │   ├── index.js         # 汇总路由
│   │   ├── auth.js
│   │   ├── users.js
│   │   ├── orders.js
│   │   ├── parking.js
│   │   ├── dispatch.js
│   │   └── home.js
│   └── services/            # 业务逻辑层（路由只做参数处理）
│       ├── authService.js
│       ├── orderService.js
│       ├── parkingService.js
│       ├── dispatchService.js
│       └── homeService.js
├── seeds/                   # 种子数据（虚构演示数据）★
│   └── demo_seed.js
├── docker-compose.yml
├── .env.example
├── package.json
└── PLAN.md                  # 本文件
```

---

## 三、数据库设计

### 3.1 表结构

#### `users`
```sql
id          SERIAL PRIMARY KEY
username    VARCHAR(50) UNIQUE NOT NULL
password    VARCHAR(255) NOT NULL          -- bcrypt hash
display_name VARCHAR(100)
role        VARCHAR(20) NOT NULL           -- admin | customer | staff
email       VARCHAR(100)
phone       VARCHAR(30)
department  VARCHAR(100)
status      VARCHAR(30) DEFAULT 'Active'   -- Active | On Duty | Off Duty
created_at  TIMESTAMPTZ DEFAULT NOW()
```

#### `parking_slots`
```sql
id          SERIAL PRIMARY KEY
code        VARCHAR(20) UNIQUE NOT NULL    -- 'A-01' 格式
zone        CHAR(1) NOT NULL               -- A | B | C
status      VARCHAR(20) DEFAULT 'Available'  -- Available | Occupied | Reserved | Maintenance
created_at  TIMESTAMPTZ DEFAULT NOW()
```

#### `orders`
```sql
id              SERIAL PRIMARY KEY
order_no        VARCHAR(30) UNIQUE NOT NULL   -- MBS20260320001
customer_name   VARCHAR(100) NOT NULL
phone           VARCHAR(30) NOT NULL
plate_number    VARCHAR(20) NOT NULL
vehicle_type    VARCHAR(100)
check_in_time   TIMESTAMPTZ DEFAULT NOW()
expected_pickup TIMESTAMPTZ
slot_id         INTEGER REFERENCES parking_slots(id)
status          VARCHAR(30) DEFAULT 'Pending Pickup'
service_type    VARCHAR(50)
drop_off_location VARCHAR(50)
pickup_location   VARCHAR(50)
assigned_staff_id INTEGER REFERENCES users(id)
payment_status  VARCHAR(20) DEFAULT 'Unpaid'
fee             NUMERIC(10,2) DEFAULT 0
remarks         TEXT
created_at      TIMESTAMPTZ DEFAULT NOW()
updated_at      TIMESTAMPTZ DEFAULT NOW()
customer_id     INTEGER REFERENCES users(id)
```

#### `order_timeline`
```sql
id         SERIAL PRIMARY KEY
order_id   INTEGER REFERENCES orders(id) ON DELETE CASCADE
title      VARCHAR(200) NOT NULL
time       TIMESTAMPTZ DEFAULT NOW()
```

#### `dispatch_tasks`
```sql
id           SERIAL PRIMARY KEY
task_no      VARCHAR(30) UNIQUE NOT NULL    -- DSP20260320001
order_id     INTEGER REFERENCES orders(id)
task_type    VARCHAR(20) NOT NULL           -- Pickup | Parking | Retrieval | Return
priority     VARCHAR(10) DEFAULT 'Normal'   -- High | Normal
status       VARCHAR(20) DEFAULT 'Waiting'  -- Waiting | In Progress | Completed
location     VARCHAR(100)
target       VARCHAR(100)
assigned_staff_id INTEGER REFERENCES users(id)
requested_at TIMESTAMPTZ DEFAULT NOW()
updated_at   TIMESTAMPTZ DEFAULT NOW()
```

---

## 四、API 接口规范

### 统一响应格式
```json
{ "code": 0, "message": "ok", "data": { ... } }
```
错误时：`code` 非 0，`message` 描述错误，`data` 为 null。

前端 axios 拦截器已处理 `.data` 字段提取，与此格式完全兼容。

### 4.1 认证

| Method | Path | 说明 |
|--------|------|------|
| POST | `/api/auth/login` | 登录，返回 token + userInfo |
| POST | `/api/auth/logout` | 登出（将 token 加入 Redis 黑名单） |

**POST /api/auth/login**
- Request: `{ username, password, role }`
- 校验用户表中 role 是否匹配（防止用错角色登录）
- Response: `{ token, userInfo: { username, displayName, role } }`
- Token 有效期：8 小时

### 4.2 用户

| Method | Path | 权限 | 说明 |
|--------|------|------|------|
| GET | `/api/users/me` | 已登录 | 获取当前用户资料 |
| PUT | `/api/users/me` | 已登录 | 更新 displayName / phone / email |

### 4.3 订单

| Method | Path | 权限 | 说明 |
|--------|------|------|------|
| GET | `/api/orders` | admin/staff | 订单列表，支持分页和筛选 |
| POST | `/api/orders` | admin/customer | 创建订单 |
| GET | `/api/orders/:id` | 已登录 | 订单详情（含 timeline） |

**GET /api/orders** 查询参数：`keyword, status, startDate, endDate, page(默认1), pageSize(默认5)`

**POST /api/orders** 创建逻辑：
1. 自动生成 `order_no`（格式 `MBS` + 日期 + 4位序号）
2. 自动分配一个 `Available` 停车位（按 zone A 优先）★ 虚构分配逻辑
3. 自动计算 `fee`（Standard=20, Express=50, VIP=100）★ 虚构价格
4. 写入 timeline 首条记录："Order Created"
5. 自动创建对应的 `Pickup` 类型 dispatch task

### 4.4 停车位

| Method | Path | 权限 | 说明 |
|--------|------|------|------|
| GET | `/api/parking/slots` | admin/staff | 停车位列表 + summary |

查询参数：`zone, status`

### 4.5 调度

| Method | Path | 权限 | 说明 |
|--------|------|------|------|
| GET | `/api/dispatch/board` | admin/staff | 调度看板（任务 + 员工列表 + summary） |

### 4.6 首页/Dashboard

| Method | Path | 权限 | 说明 |
|--------|------|------|------|
| GET | `/api/admin/dashboard` | admin | 管理员 KPI + 图表数据 |
| GET | `/api/customer/dashboard` | customer | 客户首页数据 |
| GET | `/api/staff/dashboard` | staff | 员工班次 + 任务列表 |

---

## 五、虚构数据说明 ★

> 以下数据在种子文件 `seeds/demo_seed.js` 中硬编码，演示时直接呈现，无需真实业务逻辑触发。

### 5.1 演示账号（6 个）

| username | password | role | 说明 |
|----------|----------|------|------|
| admin | admin123 | admin | 管理员 |
| customer1 | demo123 | customer | 普通客户（有历史订单） |
| customer2 | demo123 | customer | 普通客户（无订单，空状态演示） |
| staff1 | demo123 | staff | 在班员工（有进行中任务） |
| staff2 | demo123 | staff | 休息中员工 |
| staff3 | demo123 | staff | 空闲员工 |

### 5.2 停车位（30 个）

- Zone A：A-01 ~ A-10，其中 6 辆已占用，1 个维修中
- Zone B：B-01 ~ B-10，其中 4 辆已占用，1 个预留
- Zone C：C-01 ~ C-10，全部空闲

占用中的车位硬编码绑定虚构订单，包含车牌号、车型、入场时间。

### 5.3 历史订单（15 条）

覆盖所有状态：`Pending Pickup / Parked / Retrieval Requested / Completed / Cancelled`

每条订单包含完整 timeline（3-5 个时间节点），虚构合理的时间戳（近 7 天内）。

费用按服务类型固定：Standard=20 SGD，Express=50 SGD，VIP=100 SGD。★

### 5.4 调度任务（8 条）

覆盖 `Waiting / In Progress / Completed` 状态，包含高优先级任务 2 条。

### 5.5 KPI 数据（admin dashboard）

- 今日订单：12（虚构当日种子订单数）
- 活跃车辆：10（已占用停车位数）
- 平均等待时间：8 min★（硬编码字符串，不实时计算）
- 可用车位：实时从 parking_slots 表查询（真实）

---

## 六、本地开发环境

### docker-compose.yml（关键配置）

```yaml
services:
  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_DB: mbs_db
      POSTGRES_USER: mbs
      POSTGRES_PASSWORD: mbs_pass
    ports: ["5432:5432"]
    volumes: [pgdata:/var/lib/postgresql/data]

  redis:
    image: redis:7-alpine
    ports: ["6379:6379"]

volumes:
  pgdata:
```

### 启动流程

```bash
# 1. 启动数据库
docker-compose up -d

# 2. 安装依赖
npm install

# 3. 执行迁移 + 种子
npm run db:migrate
npm run db:seed

# 4. 启动后端（开发模式，nodemon 热重载）
npm run dev

# 前端配置 .env.local：VITE_API_BASE_URL=http://localhost:3000/api
# 前端关闭 mock：VITE_USE_MOCK=false
```

### package.json scripts

```json
{
  "dev": "nodemon src/server.js",
  "start": "node src/server.js",
  "db:migrate": "knex migrate:latest",
  "db:seed": "knex seed:run",
  "db:reset": "knex migrate:rollback --all && knex migrate:latest && knex seed:run"
}
```

---

## 七、线上部署（Render）

### 服务清单

| Render 服务类型 | 名称 | 说明 |
|----------------|------|------|
| Web Service | mbs-backend | Node.js，`npm start` |
| PostgreSQL | mbs-db | Free tier，1 GB |
| Redis | mbs-redis | Free tier（Render Redis） |

### 环境变量（Render Dashboard 配置）

```
DATABASE_URL=（Render 自动注入）
REDIS_URL=（Render 自动注入）
JWT_SECRET=（随机字符串，手动填写）
PORT=3000
NODE_ENV=production
```

### 部署注意

- `npm run db:migrate` 在 Render 的 Build Command 中执行
- 前端部署为 Render Static Site，`VITE_API_BASE_URL` 设为后端 Web Service URL
- CORS 白名单加入前端域名

---

## 八、开发任务拆解

> 建议按顺序开发，每个模块可独立测试。

### Phase 1 — 项目骨架（预计 2h）
- [ ] 初始化 `package.json`，安装依赖
- [ ] 创建 `docker-compose.yml`
- [ ] 搭建 Koa app：errorHandler、CORS、bodyParser、路由挂载
- [ ] 配置 Knex 连接 Postgres
- [ ] 配置 Redis 客户端
- [ ] 统一响应格式中间件

### Phase 2 — 数据库迁移 + 种子（预计 2h）
- [ ] 编写 5 张表的 migration 文件
- [ ] 编写 `demo_seed.js`，录入所有虚构演示数据

### Phase 3 — 认证模块（预计 1h）
- [ ] `POST /api/auth/login`：查库、bcrypt 对比、签发 JWT
- [ ] `POST /api/auth/logout`：Redis 黑名单
- [ ] `auth` 中间件：验证 token、注入 `ctx.user`

### Phase 4 — 用户 & 首页接口（预计 1.5h）
- [ ] `GET/PUT /api/users/me`
- [ ] `GET /api/admin/dashboard`
- [ ] `GET /api/customer/dashboard`
- [ ] `GET /api/staff/dashboard`

### Phase 5 — 订单接口（预计 2h）
- [ ] `GET /api/orders`（分页 + 筛选）
- [ ] `POST /api/orders`（创建 + 自动分配车位 + 生成任务）
- [ ] `GET /api/orders/:id`（含 timeline）

### Phase 6 — 停车位 & 调度接口（预计 1.5h）
- [ ] `GET /api/parking/slots`
- [ ] `GET /api/dispatch/board`

### Phase 7 — 联调 & 部署（预计 1h）
- [ ] 前端切换 `VITE_USE_MOCK=false`，全流程联调
- [ ] 推送到 Render，配置环境变量，验证线上可用

**总预计开发时间：约 11 小时**

---

## 九、接口与前端 Mock 对照核验

开发完成后，对照 `frontend/src/mocks/` 中每个文件的响应结构逐一验证字段名和数据类型，确保前端零改动即可切换到真实 API。

关键对照点：
- 响应根字段为 `data`，后端统一包裹后前端 axios 拦截器自动解包 ✓
- 订单列表响应为 `{ list, total }`，非 `{ items, count }` ✓
- parking slots 响应含顶层 `summary` 对象 ✓
- dispatch board 含 `summary / tasks / staff` 三个顶层字段 ✓
- dashboard KPI 字段名需与 mock 中的 key 完全一致（camelCase）✓
