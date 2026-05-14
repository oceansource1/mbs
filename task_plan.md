# 任务计划：MBS 智慧停车场后端实现

## 目标
基于 backend/PLAN.md，用 Koa2 + Knex + PostgreSQL 实现完整后端 REST API，替换前端 Mock 层。

## 约束
- 无 JWT/Token 鉴权，用 X-User-Id Header 传递身份
- 演示项目，允许虚构数据
- 技术栈：Koa2 / koa-router / Knex / pg / bcryptjs / joi / cors / dotenv

## 阶段

### 阶段1：项目骨架
状态：`complete`
- [x] package.json + 依赖安装
- [x] docker-compose.yml
- [x] .env.example
- [x] src/app.js（Koa实例，中间件）
- [x] src/server.js（入口）
- [x] src/config/index.js
- [x] src/db/knex.js
- [x] src/middlewares/errorHandler.js
- [x] src/middlewares/currentUser.js
- [x] src/middlewares/validate.js
- [x] src/routes/index.js（路由占位）

### 阶段2：数据库迁移
状态：`complete`
- [x] 001_create_users.js
- [x] 002_create_parking_slots.js
- [x] 003_create_orders.js
- [x] 004_create_order_status_history.js
- [x] 005_create_dispatch_tasks.js

### 阶段3：种子数据
状态：`complete`
- [x] seeds/demo_seed.js（8账号、30停车位、15订单、关联history、调度任务）

### 阶段4：认证 + 用户接口
状态：`complete`
- [x] routes/auth.js + services/authService.js
- [x] routes/users.js + services/usersService.js

### 阶段5：首页 Dashboard
状态：`complete`
- [x] routes/home.js + services/homeService.js
- [x] GET /admin/dashboard（含平均等待时间计算）
- [x] GET /customer/dashboard
- [x] GET /staff/dashboard

### 阶段6：订单核心接口
状态：`complete`
- [x] routes/orders.js + services/orderService.js
- [x] GET /orders（分页+筛选）
- [x] POST /orders（创建+自动分配+队列）
- [x] GET /orders/:id（含timeline拼接）
- [x] PATCH /orders/:id/status
- [x] PATCH /customer/orders/:id/pickup-confirm

### 阶段7：停车位 + 调度接口
状态：`complete`
- [x] routes/parking.js + services/parkingService.js
- [x] routes/dispatch.js + services/dispatchService.js
- [x] GET /parking/slots
- [x] GET /dispatch/board
- [x] PATCH /staff/tasks/:id/staff-confirm

### 阶段8：联调验证
状态：`not_started`
- [ ] 启动 docker-compose + 后端
- [ ] 前端切换 VITE_USE_MOCK=false 联调

## 遇到的错误
| 错误 | 尝试次数 | 解决方案 |
|------|---------|---------|
| - | - | - |

## 关键决策
- 无 JWT，X-User-Id Header 直接信任
- Parking 预分配在"分配员工"时触发，slot→Reserved；完成时→Occupied
- 平均等待时间从 order_status_history Waiting→InProgress 时差计算
- 员工释放后触发队列分配：High priority 优先，然后 FIFO
