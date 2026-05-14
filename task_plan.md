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

### 阶段2：数据库迁移（5张表）
状态：`complete`

### 阶段3：种子数据
状态：`complete`
- 13个演示账号（1admin/2customer/2vip/8staff）
- 30个停车位（Zone A/B/C）
- 15条订单（6进行中/7完成/2取消）
- 对应的 order_status_history 和 dispatch_tasks

### 阶段4：认证 + 用户接口
状态：`complete`

### 阶段5：首页 Dashboard
状态：`complete`

### 阶段6：订单核心接口
状态：`complete`

### 阶段7：停车位 + 调度接口
状态：`complete`

### 阶段8：联调 + Bug修复
状态：`complete`
已修复的 Bug：
- [x] 登录成功后页面不跳转（axios 响应拦截器未解包 data 层）
- [x] GET /orders count 查询报 GROUP BY 错误（clearOrder() 修复）
- [x] GET /users/me 401（前端未发送 X-User-Id Header，补充 request 拦截器）
- [x] Pick Up / Retrieval 创建时缺少车辆在场校验
- [x] updateStatus 中 dispatch task 同步失效（where+array → whereIn）
- [x] Parking Completed 时 slot 未从 Reserved→Occupied
- [x] Pick Up 手动 Completed 时 slot 未释放
- [x] 自动分配员工时覆写 Pick Up/Retrieval 已有的 selected_slot
- [x] 种子数据中一个员工负责多个进行中任务（重写为8名员工，每人最多1个任务）
- [x] 种子数据中有空闲员工同时有 Waiting 任务（消除此矛盾）

### 阶段9：业务规则完善
状态：`complete`
- [x] 客户订单隔离（customer/vip 只能看自己的订单）
- [x] Pick Up 确认流程（前端加 Staff Confirm / Customer Confirm 按钮）
- [x] admin 也可触发 staff-confirm 和 customer-confirm
- [x] 普通 customer 不能手动指定 VIP，vip 角色自动设为 true，仅 admin 可手动切换
- [x] 登录页去掉角色选择下拉框（角色由账户决定）

### 阶段10：部署准备
状态：`complete`
- [x] 生成 backend/DEPLOY.md 部署指南
- [x] 创建 frontend/public/_redirects（解决 SPA 刷新 404）
- [x] 确认 Build/Start Command 和环境变量清单
- [x] 确认 CORS FRONTEND_URL 配置流程

## 遇到的错误记录
| 错误 | 解决方案 |
|------|---------|
| axios 拦截器 response.data 未解包内层 data | 改为 response.data?.data |
| count 查询带 orderBy 报 GROUP BY 错误 | 加 .clearOrder() |
| dispatch task 同步：where({status:[...]}) 无效 | 改为 .whereIn('status', [...]) |
| 员工自动分配覆写 selected_slot | 初始值改为 task.selected_slot，仅 Parking 时覆写 |

## 关键决策
- 无 JWT，X-User-Id Header 直接信任
- Parking 预分配在"分配员工"时触发，slot→Reserved；完成时→Occupied
- 平均等待时间从 order_status_history Waiting→InProgress 时差计算
- 员工释放后触发队列分配：High priority 优先，然后 FIFO
- customer/vip 查询订单时后端强制加 customer_id 过滤
- 新增路由 PATCH /staff/orders/:orderId/staff-confirm 供订单详情页使用
