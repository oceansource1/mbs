# MBS 智慧停车场 — 后端技术方案与开发计划 v2

> 项目定位：面向评委的演示系统，允许虚构数据。后端提供真实 REST API，替换前端现有 Mock 层。
> 认证方式：**无 Token / 无鉴权**，登录仅返回用户信息，后续请求直接从 body/query 传入 userId，方便演示。

---

## 一、技术栈

| 层次 | 选型 | 说明 |
|------|------|------|
| 运行时 | Node.js 20 LTS | 稳定，与前端同语言 |
| Web 框架 | Koa 2 + koa-router | 轻量，中间件可组合 |
| 数据库 | PostgreSQL 16 | 关系型，适合订单/停车位场景 |
| 缓存 | Redis 7 | 任务队列辅助（可选，演示可降级为内存） |
| ORM | Knex.js | SQL 构建器 + 迁移管理 |
| 参数校验 | joi | 声明式 schema 校验 |
| 本地开发 | docker-compose | 一键拉起 Postgres + Redis |
| 线上部署 | Render.com | Web Service + Managed Postgres |
| 环境配置 | dotenv | `.env` 管理各环境变量 |

> **无 JWT**：不引入 jsonwebtoken。登录接口仅验证账号密码并返回用户信息，前端存入 localStorage，后续请求在 Header 中携带 `X-User-Id`（或前端发请求时在 body/query 中附带），后端直接信任，不做签名验证。

---

## 二、目录结构

```
backend/
├── src/
│   ├── app.js                  # Koa 实例，挂载中间件
│   ├── server.js               # 入口，监听端口
│   ├── config/
│   │   └── index.js            # 读取 env，导出配置常量
│   ├── db/
│   │   ├── knex.js             # Knex 实例
│   │   └── migrations/         # 数据库表结构迁移文件
│   ├── middlewares/
│   │   ├── currentUser.js      # 从 Header X-User-Id 注入 ctx.user（无签名验证）
│   │   ├── errorHandler.js     # 全局错误捕获
│   │   └── validate.js         # joi 校验工厂
│   ├── routes/
│   │   ├── index.js            # 汇总路由
│   │   ├── auth.js
│   │   ├── users.js
│   │   ├── orders.js
│   │   ├── parking.js
│   │   ├── dispatch.js
│   │   └── home.js
│   └── services/               # 业务逻辑层
│       ├── authService.js
│       ├── orderService.js
│       ├── parkingService.js
│       ├── dispatchService.js
│       └── homeService.js
├── seeds/
│   └── demo_seed.js            # 虚构演示数据 ★
├── docker-compose.yml
├── .env.example
├── package.json
└── PLAN.md
```

---

## 三、数据库设计

### 3.1 枚举常量（与前端完全对齐）

```
角色 (role):         admin | customer | vip | staff
订单/任务状态:        Waiting | In Progress | Completed | Cancelled
服务类型/任务类型:    Parking | Retrieval | Pick Up
优先级 (priority):   High | Normal
停车位状态:          Available | Occupied | Reserved | Maintenance
员工状态:            Available | Busy | Break | Off Duty
付款状态:            Unpaid | Paid | Voided
```

### 3.2 表结构

#### `users`
```sql
id            SERIAL PRIMARY KEY
username      VARCHAR(50) UNIQUE NOT NULL
password      VARCHAR(255) NOT NULL          -- bcrypt hash
display_name  VARCHAR(100)
role          VARCHAR(20) NOT NULL           -- admin | customer | vip | staff
email         VARCHAR(100)
phone         VARCHAR(30)
department    VARCHAR(100)
status        VARCHAR(30) DEFAULT 'Active'   -- Active | On Duty | Off Duty | Busy | Break
created_at    TIMESTAMPTZ DEFAULT NOW()
```

#### `parking_slots`
```sql
id            SERIAL PRIMARY KEY
code          VARCHAR(20) UNIQUE NOT NULL    -- 'A-01' 格式
zone          CHAR(1) NOT NULL               -- A | B | C
status        VARCHAR(20) DEFAULT 'Available'
plate_number  VARCHAR(20)                    -- 当前占用车辆（Occupied 时有值）
order_no      VARCHAR(30)                    -- 关联订单号（冗余，方便查询）
vehicle_type  VARCHAR(100)
occupied_since TIMESTAMPTZ
created_at    TIMESTAMPTZ DEFAULT NOW()
```

#### `orders`
```sql
id                 SERIAL PRIMARY KEY
order_no           VARCHAR(30) UNIQUE NOT NULL   -- MBS + YYYYMMDDHHmmss + 随机3位
customer_name      VARCHAR(100) NOT NULL
phone              VARCHAR(30) NOT NULL
customer_id        INTEGER REFERENCES users(id)
is_vip             BOOLEAN DEFAULT FALSE          -- VIP订单标志
priority           VARCHAR(10) DEFAULT 'Normal'   -- 由 is_vip 决定
plate_number       VARCHAR(20) NOT NULL
vehicle_type       VARCHAR(100)
service_type       VARCHAR(20) NOT NULL           -- Parking | Retrieval | Pick Up
check_in_time      TIMESTAMPTZ DEFAULT NOW()
expected_pickup    TIMESTAMPTZ
slot_id            INTEGER REFERENCES parking_slots(id)
status             VARCHAR(20) DEFAULT 'Waiting'
drop_off_location  VARCHAR(50)
pickup_location    VARCHAR(50)
assigned_staff_id  INTEGER REFERENCES users(id)
staff_confirmed    BOOLEAN DEFAULT FALSE
customer_confirmed BOOLEAN DEFAULT FALSE
payment_status     VARCHAR(20) DEFAULT 'Unpaid'
fee                NUMERIC(10,2) DEFAULT 0
remarks            TEXT
created_at         TIMESTAMPTZ DEFAULT NOW()
updated_at         TIMESTAMPTZ DEFAULT NOW()
```

#### `order_status_history`
> 取代原 `order_timeline`，每次状态变更记录一行，是 Service Timeline 的数据源，也用于计算平均等待时间。

```sql
id             SERIAL PRIMARY KEY
order_id       INTEGER REFERENCES orders(id) ON DELETE CASCADE
status         VARCHAR(20) NOT NULL           -- 变更后的状态
time           TIMESTAMPTZ DEFAULT NOW()
operator_id    INTEGER REFERENCES users(id)   -- 操作人（NULL 表示系统自动）
operator_role  VARCHAR(20)
operator_name  VARCHAR(100)
```

#### `dispatch_tasks`
```sql
id                 SERIAL PRIMARY KEY
task_no            VARCHAR(30) UNIQUE NOT NULL    -- DSP + YYYYMMDDHHmmss + 随机3位
order_id           INTEGER REFERENCES orders(id)
order_no           VARCHAR(30)
plate_number       VARCHAR(20)
is_vip             BOOLEAN DEFAULT FALSE
type               VARCHAR(20) NOT NULL           -- Parking | Retrieval | Pick Up
priority           VARCHAR(10) DEFAULT 'Normal'
status             VARCHAR(20) DEFAULT 'Waiting'
location           VARCHAR(100)
target             VARCHAR(100)
selected_slot      VARCHAR(20)                    -- Parking 任务分配员工时预分配并写入（Reserved），完成时转为 Occupied
assigned_staff_id  INTEGER REFERENCES users(id)
staff_confirmed    BOOLEAN DEFAULT FALSE
customer_confirmed BOOLEAN DEFAULT FALSE
requested_at       TIMESTAMPTZ DEFAULT NOW()
updated_at         TIMESTAMPTZ DEFAULT NOW()
```

---

## 四、业务逻辑规则

### 4.1 创建订单（POST /api/orders）

1. 生成 `order_no`：`MBS` + `YYYYMMDDHHmmss` + 随机3位数字
2. 若当前用户 role 为 `vip`，则 `is_vip = true`；前端也可显式传 `isVip`
3. `priority = is_vip ? 'High' : 'Normal'`
4. 按 `service_type` 计算 `fee`（虚构）★：Parking=20 SGD，Retrieval=15 SGD，Pick Up=10 SGD
5. 写入 `order_status_history` 首条记录：status=`Waiting`，operator=系统
6. 创建对应 `dispatch_tasks` 记录，type 与 service_type 相同，status=`Waiting`
7. **自动分配员工**：查询 `status='Available'` 的 staff，优先分配给 High priority 任务
   - 有空闲员工 → 指派，任务状态→ `In Progress`，订单状态→ `In Progress`，员工状态→ `Busy`，记录 history
   - 无空闲员工 → 任务/订单保持 `Waiting`，进入等待队列

### 4.2 服务类型 × 停车位逻辑

| 服务类型 | 创建时 | 分配员工时 | 员工确认完成时 |
|----------|--------|------------|----------------|
| **Parking** | slot=null | 自动在该员工所属 Area 内找一个 `Available` slot，写入 `dispatch_tasks.selected_slot`，slot 状态→ `Reserved`，订单关联该 slot | slot 状态→ `Occupied`（写入 plate_number / order_no / vehicle_type / occupied_since），任务/订单→ `Completed`，员工释放 |
| **Pick Up** | 验证订单对应车辆已有关联 slot（Occupied） | 无需操作 slot | 员工确认后 `staff_confirmed=true`，等待客户确认；客户确认后 slot→ `Available`（清空关联字段），订单→ `Completed`，员工释放 |
| **Retrieval** | 验证订单对应车辆已有关联 slot（Occupied） | 无需操作 slot | 任务/订单→ `Completed`，slot 状态不变，员工释放 |

**Parking 预分配说明**：
- 分配员工时（任务进入 `In Progress`）同步执行预分配，不需要员工手动选择 slot
- 预分配逻辑：从 `parking_slots` 中按 `zone = 员工所属 area`、`status = 'Available'` 查找，取 code 字典序最小的一个
- 若员工所属 area 无可用 slot，则跨 zone 查找任意 Available slot（演示场景下不太可能出现）
- 预分配的 slot 标记为 `Reserved`，`order_no` 字段写入关联订单号，防止被其他任务重复分配

**注意**：slot 也可由外部流程独立标记为 `Reserved`（与 Parking 任务无关），种子数据中保留此类独立 Reserved slot 符合预期，后端不对其来源做区分。

### 4.3 状态变更（PATCH /api/orders/:id/status）

操作权限：admin 或 staff（无签名验证，信任 Header X-User-Id）

执行步骤：
1. 更新 `orders.status`
2. 同步更新对应 `dispatch_tasks.status`（同 order 关联的未完成任务）
3. 向 `order_status_history` 写入新记录（含操作人信息）
4. 若新状态为 `Completed` 或 `Cancelled`：将员工 status→ `Available`，触发队列分配（见 4.4）
5. 若新状态为 `Cancelled` 且任务类型为 Parking（slot 已预分配为 `Reserved`）：slot 状态→ `Available`，清空 order_no

### 4.4 员工队列分配（触发时机：员工释放时）

```
查询所有 status='Waiting' 的 dispatch_tasks
按 priority 降序（High 先），再按 requested_at 升序（FIFO）
取第一条，分配给刚释放的员工
→ 任务 status→'In Progress'，订单 status→'In Progress'，员工 status→'Busy'
→ 记录 order_status_history
```

### 4.5 平均等待时间计算（admin dashboard）

```
对 Completed 状态的订单，从 order_status_history 中找：
  - 最早的 status='Waiting' 记录的 time（t1）
  - 最早的 status='In Progress' 记录的 time（t2）
平均等待时间 = AVG(t2 - t1) across all completed orders（分钟）
```

---

## 五、API 接口规范

### 统一响应格式
```json
{ "code": 0, "message": "ok", "data": { ... } }
```
错误时：`code` 非 0，`message` 描述错误，`data` 为 null。

### 用户身份传递（无 Token）
前端在每个请求 Header 中携带：
```
X-User-Id: 3
```
后端 `currentUser` 中间件从 Header 读取，查询 users 表注入 `ctx.user`，不验证签名。

---

### 5.1 认证

| Method | Path | 说明 |
|--------|------|------|
| POST | `/api/auth/login` | 登录，返回用户信息（无 token） |
| POST | `/api/auth/logout` | 登出（前端清 localStorage，后端返回 ok 即可） |

**POST /api/auth/login**
- Request: `{ username, password, role? }`
- 验证：查 users 表，bcrypt 比对密码，可选验证 role 是否匹配
- Response data: `{ userInfo: { id, username, displayName, role, phone, email } }`

---

### 5.2 用户

| Method | Path | 说明 |
|--------|------|------|
| GET | `/api/users/me` | 获取当前用户资料（依赖 X-User-Id） |
| PUT | `/api/users/me` | 更新 displayName / phone / email |

---

### 5.3 订单

| Method | Path | 说明 |
|--------|------|------|
| GET | `/api/orders` | 订单列表，分页+筛选 |
| POST | `/api/orders` | 创建订单（触发自动分配逻辑） |
| GET | `/api/orders/:id` | 订单详情（含 timeline + 富化字段） |
| PATCH | `/api/orders/:id/status` | 修改订单状态（admin/staff） |

**GET /api/orders** 查询参数：
`keyword, status, priority, isVip, startDate, endDate, page(默认1), pageSize(默认10)`

**POST /api/orders** Request body：
```json
{
  "customerName": "string",
  "phone": "string",
  "isVip": false,
  "plateNumber": "string",
  "vehicleType": "string",
  "serviceType": "Parking | Retrieval | Pick Up",
  "dropOffLocation": "string",
  "pickupLocation": "string",
  "expectedPickupTime": "ISO string",
  "remarks": "string"
}
```

**GET /api/orders/:id** Response data（Order 对象）：
```json
{
  "id": 1,
  "orderNo": "MBS20260514120001",
  "customerName": "Alice Tan",
  "phone": "91234567",
  "isVip": true,
  "priority": "High",
  "plateNumber": "SBA1234X",
  "vehicleType": "BMW 5 Series",
  "serviceType": "Parking",
  "checkInTime": "2026-05-14 10:00",
  "slot": "A-03",
  "status": "In Progress",
  "dropOffLocation": "Main Entrance",
  "pickupLocation": "Lobby A",
  "expectedPickupTime": "2026-05-14 18:00",
  "staffName": "Bob Lim",
  "paymentStatus": "Unpaid",
  "fee": 20,
  "remarks": "",
  "staffConfirmed": false,
  "customerConfirmed": false,
  "customerConfirmRequired": false,
  "timeline": [
    { "time": "2026-05-14 10:00", "title": "Order Created - Waiting" },
    { "time": "2026-05-14 10:02", "title": "Assigned to Bob Lim - In Progress" }
  ]
}
```

> `timeline` 由 `order_status_history` 拼接，格式为 `"{operatorName || '系统'} - {status}"`。
> `customerConfirmRequired = serviceType==='Pick Up' && staffConfirmed && !customerConfirmed`

**PATCH /api/orders/:id/status** Request body：
```json
{ "status": "Waiting | In Progress | Completed | Cancelled" }
```

---

### 5.4 调度

| Method | Path | 说明 |
|--------|------|------|
| GET | `/api/dispatch/board` | 调度看板 |
| PATCH | `/api/staff/tasks/:id/staff-confirm` | 员工确认任务完成 |

**GET /api/dispatch/board** Response data：
```json
{
  "summary": [
    { "label": "Waiting Tasks", "value": 3, "type": "warning" },
    { "label": "In Progress", "value": 4, "type": "primary" },
    { "label": "Completed", "value": 10, "type": "success" },
    { "label": "High Priority", "value": 2, "type": "danger" }
  ],
  "tasks": [ ...DispatchTask[] ],
  "staff": [ ...Staff[] ]
}
```

**PATCH /api/staff/tasks/:id/staff-confirm** Request body：空（无需传参）

逻辑：见 4.2。Parking 任务的目标 slot 已在分配员工时写入 `dispatch_tasks.selected_slot`，员工确认时后端直接读取该字段，无需员工再次传入。

---

### 5.5 客户确认取车

| Method | Path | 说明 |
|--------|------|------|
| PATCH | `/api/customer/orders/:id/pickup-confirm` | 客户确认取车（仅 Pick Up 类型） |

逻辑：slot→ `Available`，订单→ `Completed`，记录 history，释放员工并触发队列分配。

---

### 5.6 停车位

| Method | Path | 说明 |
|--------|------|------|
| GET | `/api/parking/slots` | 停车位列表 + summary |

查询参数：`zone, status`

Response data：
```json
{
  "summary": { "total": 30, "available": 16, "occupied": 10, "reserved": 2, "maintenance": 2 },
  "slots": [ ...ParkingSlot[] ]
}
```

---

### 5.7 首页 Dashboard

| Method | Path | 说明 |
|--------|------|------|
| GET | `/api/admin/dashboard` | 管理员 KPI + 图表 + 近期订单 |
| GET | `/api/customer/dashboard` | 客户首页（依赖 X-User-Id） |
| GET | `/api/staff/dashboard` | 员工首页（依赖 X-User-Id） |

**GET /api/admin/dashboard** Response data：
```json
{
  "kpis": [
    { "label": "Today's Orders", "value": 12, "extra": "" },
    { "label": "Active Vehicles", "value": 10, "extra": "" },
    { "label": "Available Slots", "value": 16, "extra": "" },
    { "label": "Avg Wait Time", "value": "8 min", "extra": "" }
  ],
  "orderStatusOverview": [
    { "name": "Waiting", "count": 3, "type": "warning" },
    { "name": "In Progress", "count": 4, "type": "primary" },
    { "name": "Completed", "count": 10, "type": "success" },
    { "name": "Cancelled", "count": 1, "type": "info" }
  ],
  "staffStatusOverview": [
    { "name": "Available", "count": 2, "type": "success" },
    { "name": "Busy", "count": 3, "type": "warning" },
    { "name": "Break", "count": 1, "type": "info" }
  ],
  "recentOrders": [
    {
      "orderNo": "MBS20260514120001",
      "customerName": "Alice Tan",
      "plateNumber": "SBA1234X",
      "isVip": true,
      "priority": "High",
      "vehicleType": "BMW 5 Series",
      "serviceType": "Parking",
      "status": "In Progress",
      "checkInTime": "2026-05-14 10:00"
    }
  ]
}
```

> `Avg Wait Time`：从 `order_status_history` 实时计算（见 4.5）。
> `Active Vehicles`：`parking_slots` 中 status=`Occupied` 的数量。
> `Available Slots`：`parking_slots` 中 status=`Available` 的数量。

---

## 六、虚构演示数据 ★

> 全部在 `seeds/demo_seed.js` 中硬编码，数据间具有真实关联。

### 6.1 演示账号（8 个）

| username | password | role | display_name | status | 说明 |
|----------|----------|------|-------------|--------|------|
| admin | admin123 | admin | Admin Manager | Active | 管理员 |
| customer1 | demo123 | customer | Alice Tan | Active | 普通客户，有多条历史订单 |
| customer2 | demo123 | customer | Bob Chen | Active | 普通客户，有进行中订单 |
| vip1 | demo123 | vip | David Lim | Active | VIP客户，默认高优先级 |
| vip2 | demo123 | vip | Sarah Wong | Active | VIP客户，有已完成订单 |
| staff1 | demo123 | staff | Mike Tan | Busy | 在班，当前有进行中任务 |
| staff2 | demo123 | staff | Jenny Liu | Available | 空闲，等待分配 |
| staff3 | demo123 | staff | Ray Kumar | Break | 休息中 |

### 6.2 停车位（30 个，Zone A/B/C 各 10 个）

| Zone | 编号 | 状态 | 说明 |
|------|------|------|------|
| A | A-01 | Occupied | 关联 MBS20260514001（Alice Tan, Parking 已完成） |
| A | A-02 | Reserved | 关联 MBS20260514002（David Lim VIP, Parking 进行中，已预分配） |
| A | A-03 | Occupied | 关联 MBS20260514003（Bob Chen, Pick Up 进行中，staff 已确认等客户） |
| A | A-04 | Occupied | 关联 MBS20260514004（Sarah Wong VIP, Retrieval 进行中） |
| A | A-05 | Reserved | 关联 MBS20260514006（vip1, Parking 等待中，分配员工后预分配）★ 仅当队列任务被分配后才变为此状态，种子数据中此 slot 可设为 Available，分配演示时实时变化 |
| A | A-06 | Maintenance | 无（维修中，独立状态）|
| A | A-07 ~ A-10 | Available | 无 |
| B | B-01 ~ B-03 | Occupied | 关联已完成的历史订单（车辆仍在场）|
| B | B-04 | Reserved | **外部流程独立预留**，与任何 Parking 任务无关，演示 slot 可被外部预留的场景 ★ |
| B | B-05 ~ B-10 | Available | 无 |
| C | C-01 ~ C-10 | Available | 无 |

**汇总**：总30，可用17，占用6，预留3（2个任务预分配+1个独立预留），维修1，空闲 A-05 预留状态视演示时队列分配情况而定

> **注意**：B-04 为独立 Reserved slot（外部流程写入），后端不对 Reserved 来源做区分，任何 Available slot 均可被 Parking 任务预分配或外部流程预留。

### 6.3 历史订单（15 条，含关联关系）

#### 进行中订单（4 条，关联真实 slot 和 staff）

| order_no | customer | plate | service_type | is_vip | status | slot | staff | 说明 |
|----------|----------|-------|-------------|--------|--------|------|-------|------|
| MBS20260514001 | Alice Tan | SBA1234X | Parking | false | In Progress | A-01 | Mike Tan | 普通停车中 |
| MBS20260514002 | David Lim | SGX8888Y | Parking | true | In Progress | A-02 | Jenny Liu | VIP停车中 |
| MBS20260514003 | Bob Chen | SBC5678Z | Pick Up | false | In Progress | A-03 | Mike Tan | staff已确认，等待客户确认 |
| MBS20260514004 | Sarah Wong | SGP9999A | Retrieval | true | In Progress | A-04 | Jenny Liu | VIP取文件中 |

#### 等待中订单（2 条，无 staff，进入队列）

| order_no | customer | plate | service_type | is_vip | status | 说明 |
|----------|----------|-------|-------------|--------|--------|------|
| MBS20260514005 | customer2 | SBD2233B | Parking | false | Waiting | 普通等待 |
| MBS20260514006 | vip1 | SGX7777C | Parking | true | Waiting | VIP等待，应插队到前面 |

#### 已完成订单（7 条，覆盖各 service_type 与用户）

每条含完整 `order_status_history`（Waiting→In Progress→Completed），时间戳分布在近7天内。

#### 已取消订单（2 条）

含 Waiting→Cancelled 或 In Progress→Cancelled 的 history 记录。

### 6.4 调度任务（对应上方订单）

每条订单对应1条 dispatch_tasks，status/priority/type 与订单完全对齐。

对应进行中的4条订单：2条 Parking In Progress（A-01/A-02 已写入 selected_slot），1条 Pick Up In Progress（staff_confirmed=true），1条 Retrieval In Progress。

对应等待中的2条订单：2条 Waiting 任务，MBS20260514006（VIP）的 requested_at 比 MBS20260514005 更晚但 priority=High，演示插队效果。

### 6.5 关键数据关联图

```
vip1(David Lim) → 订单 MBS20260514002 (VIP, High, Parking, In Progress)
                 → 任务 DSP20260514002 (High, Parking, In Progress)
                 → 停车位 A-02 (Occupied, plate=SGX8888Y)
                 → 员工 Jenny Liu (Busy)

vip1(David Lim) → 订单 MBS20260514006 (VIP, High, Parking, Waiting)
                 → 任务 DSP20260514006 (High, Parking, Waiting) ← 队列中排在 005 前面

staff1(Mike Tan) → Busy，负责 001(Parking) + 003(Pick Up, 等待客户确认)
staff2(Jenny Liu)→ Busy，负责 002(Parking VIP) + 004(Retrieval VIP)
staff3(Ray Kumar) → Break，无任务

订单 003 (Pick Up): staff_confirmed=true, customer_confirmed=false
                   → customerConfirmRequired=true（前端显示"确认取车"按钮）
```

---

## 七、本地开发环境

### docker-compose.yml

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

# 4. 启动后端（nodemon 热重载）
npm run dev

# 前端配置 .env.local：
# VITE_API_BASE_URL=http://localhost:3000/api
# VITE_USE_MOCK=false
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

## 八、线上部署（Render）

| Render 服务类型 | 名称 |
|----------------|------|
| Web Service | mbs-backend（`npm start`） |
| PostgreSQL | mbs-db（Free tier） |

Build Command: `npm install && npm run db:migrate && npm run db:seed`

环境变量（Render Dashboard 手动填写）：
```
DATABASE_URL=（Render 自动注入）
PORT=3000
NODE_ENV=production
FRONTEND_URL=（前端 Static Site URL，用于 CORS 白名单）
```

---

## 九、开发任务拆解

### Phase 1 — 项目骨架（约 2h）
- [ ] 初始化 `package.json`，安装 koa/koa-router/knex/pg/bcrypt/joi/cors/dotenv
- [ ] 创建 `docker-compose.yml` 和 `.env.example`
- [ ] 搭建 Koa app：errorHandler、CORS、bodyParser、统一响应格式、路由挂载
- [ ] 配置 Knex 连接 Postgres
- [ ] `currentUser` 中间件（从 Header X-User-Id 注入 ctx.user，无签名）

### Phase 2 — 数据库迁移（约 1.5h）
- [ ] `users` 表 migration
- [ ] `parking_slots` 表 migration
- [ ] `orders` 表 migration（含 is_vip, priority, staff_confirmed, customer_confirmed）
- [ ] `order_status_history` 表 migration
- [ ] `dispatch_tasks` 表 migration（含 is_vip, priority, selected_slot, staff_confirmed, customer_confirmed）

### Phase 3 — 种子数据（约 2h）
- [ ] 8 个演示账号（bcrypt 加密密码）
- [ ] 30 个停车位（含已占用车位的关联数据）
- [ ] 15 条历史订单（含 is_vip、关联 slot、关联 staff）
- [ ] 对应的 order_status_history 记录（Waiting→In Progress→Completed 各节点）
- [ ] 对应的 dispatch_tasks 记录（含 VIP 插队演示数据）
- [ ] 验证数据间关联一致性

### Phase 4 — 认证 + 用户接口（约 1h）
- [ ] `POST /api/auth/login`（bcrypt 验证，返回用户信息，无 token）
- [ ] `POST /api/auth/logout`（返回 ok）
- [ ] `GET/PUT /api/users/me`

### Phase 5 — 首页 Dashboard（约 1.5h）
- [ ] `GET /api/admin/dashboard`（KPI 含平均等待时间计算）
- [ ] `GET /api/customer/dashboard`
- [ ] `GET /api/staff/dashboard`

### Phase 6 — 订单核心接口（约 2.5h）
- [ ] `GET /api/orders`（分页 + 多条件筛选）
- [ ] `POST /api/orders`（创建 + 自动分配员工 + 队列逻辑）
- [ ] `GET /api/orders/:id`（含 timeline 拼接 + 富化字段）
- [ ] `PATCH /api/orders/:id/status`（状态变更 + 同步任务 + 记录 history + 触发队列）
- [ ] `PATCH /api/customer/orders/:id/pickup-confirm`

### Phase 7 — 停车位 + 调度接口（约 1.5h）
- [ ] `GET /api/parking/slots`
- [ ] `GET /api/dispatch/board`
- [ ] `PATCH /api/staff/tasks/:id/staff-confirm`（含 Parking/Pick Up/Retrieval 分支逻辑）

### Phase 8 — 联调 + 部署（约 1h）
- [ ] 前端切换 `VITE_USE_MOCK=false`，全流程走通
- [ ] 推送至 Render，配置环境变量，验证线上

**总预计开发时间：约 13 小时**

---

## 十、前端 Mock 对照核验要点

开发完成后逐一对照 `frontend/src/mocks/` 验证字段名和数据类型：

- `isVip`（camelCase，boolean）✓
- `priority`: `"High"` / `"Normal"`（大写首字母）✓
- `serviceType` / `type`: `"Parking"` / `"Retrieval"` / `"Pick Up"`（注意 Pick Up 有空格）✓
- `status`: `"Waiting"` / `"In Progress"` / `"Completed"` / `"Cancelled"` ✓
- `timeline` 字段为数组 `[{ time, title }]`，由后端从 `order_status_history` 拼接 ✓
- `staffConfirmed` / `customerConfirmed` / `customerConfirmRequired` 为 boolean ✓
- 订单列表响应为 `{ list, total }` ✓
- parking slots 响应顶层含 `summary` 对象 ✓
- dispatch board 含 `summary / tasks / staff` 三个顶层字段 ✓
