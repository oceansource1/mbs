# 后端对接计划

这份计划按当前前端版本编写。前端已经把订单、调度、车位和 VIP 优先级的基础联动做成 mock，后端需要把同样的规则落到数据库和接口里。

## 1. 演示登录规则

本项目演示阶段不做 JWT、刷新令牌、登录过期和复杂鉴权。

`POST /auth/login` 只需要校验账号密码，然后返回：

```js
{
  userInfo: {
    id,
    username,
    displayName,
    role,
    phone,
    email
  }
}
```

支持角色：

```txt
admin
customer
vip
staff
```

VIP 用户创建订单时，订单默认 `isVip = true`。

## 2. 建议数据表

建议至少准备这些表：

- `users`：账号、密码、姓名、角色、手机号、邮箱、状态。
- `staff`：员工用户、当前状态、当日任务数、评分或备注。
- `parking_slots`：车位编号、区域、状态、当前车牌、当前订单号、占用时间。
- `orders`：订单号、客户、车牌、车型、服务类型、状态、是否 VIP、优先级、车位、地点、预计取车时间、费用、支付状态。
- `dispatch_tasks`：任务号、订单 ID、任务类型、状态、优先级、员工、目标车位、员工确认、客户确认、请求时间。
- `order_status_history`：订单 ID、状态、修改时间、操作人角色、操作人名称。

## 3. 枚举统一

订单状态、任务状态和时间线统一：

```txt
Waiting
In Progress
Completed
Cancelled
```

服务类型和任务类型统一：

```txt
Parking
Retrieval
Pick Up
```

任务优先级：

```txt
High
Normal
```

车位状态：

```txt
Available
Occupied
Reserved
Maintenance
```

## 4. 创建订单流程

`POST /orders` 创建订单时，后端同时创建调度任务。

处理步骤：

1. 判断用户角色和前端传入的 `isVip`，如果当前用户是 VIP，则订单强制为 VIP Order。
2. `isVip = true` 时，订单和任务的 `priority = High`；否则 `priority = Normal`。
3. 写入订单，初始状态建议为 `Waiting`。
4. 根据 `serviceType` 创建对应调度任务。
5. 如果是 `Parking`，可以给任务预留一个可用车位；员工最终确认后再把车位改为 `Occupied`。
6. 如果是 `Pick Up` 或 `Retrieval`，必须先找到该车牌当前占用的车位，否则应拒绝创建或提示车辆未在场。
7. 查找空闲员工，如果有则分配员工，并把订单和任务改为 `In Progress`。
8. 如果没有空闲员工，订单和任务保持 `Waiting`，等待后续自动分配。
9. 记录 `order_status_history`。

等待队列分配顺序：

1. `High` 优先。
2. 同优先级按请求时间 FIFO。

每次员工释放后，都要重新尝试分配 Waiting 队列。

## 5. 员工确认任务流程

接口：

```http
PATCH /staff/tasks/{id}/staff-confirm
```

前端可能传：

```js
{
  slotCode
}
```

业务规则：

- `Parking`：员工确认后，任务和订单改为 `Completed`，对应车位改为 `Occupied`，员工变为空闲。
- `Pick Up`：员工确认后，订单和任务仍为 `In Progress`，标记 `staffConfirmed = true`，等待客户确认取车。
- `Retrieval`：员工确认后，任务和订单改为 `Completed`，不改变车位占用状态，员工变为空闲。

每次状态改变都要写入 `order_status_history`。

## 6. 客户确认取车流程

接口：

```http
PATCH /customer/orders/{id}/pickup-confirm
```

只针对 `Pick Up`。客户确认后：

1. 订单改为 `Completed`。
2. 对应调度任务改为 `Completed`。
3. `customerConfirmed = true`。
4. 释放当前占用车位，车位改为 `Available`，清空车牌和订单号。
5. 员工变为空闲。
6. 触发 Waiting 队列重新分配。

## 7. 订单详情状态修改

接口：

```http
PATCH /orders/{id}/status
```

管理员或员工可以把订单改为：

```txt
Waiting
In Progress
Completed
Cancelled
```

后端需要同步更新关联的 `dispatch_tasks.status`，并记录：

```js
{
  orderId,
  status,
  time,
  operatorRole,
  operatorName
}
```

后续管理员主页的平均等待时间可以按 `Waiting -> In Progress` 的时间差计算。

## 8. 管理员主页

接口：

```http
GET /admin/dashboard
```

需要返回：

- 今日订单数。
- 当前场内车辆数。
- 可用车位数。
- 平均等待时间。
- 订单状态统计。
- 员工状态统计。
- 最近订单列表。

最近订单需要包含 `isVip`、`priority`、`serviceType`、`status`。

## 9. 客户和员工主页

接口：

```http
GET /customer/dashboard
GET /staff/dashboard
```

客户主页需要当前订单、最近订单、是否需要客户确认取车。

员工主页需要当前员工任务、班次信息、可用车位列表。前端员工页已经有“空闲车位选择”区域，后端需要给出 `Available` 车位。

## 10. 调度中心和停车位

接口：

```http
GET /dispatch/board
GET /parking/slots
```

调度任务字段建议：

```js
{
  id,
  orderId,
  taskNo,
  orderNo,
  plateNumber,
  type,
  isVip,
  priority,
  status,
  selectedSlot,
  staffName,
  requestedAt,
  staffConfirmed,
  customerConfirmed
}
```

停车位字段建议：

```js
{
  id,
  code,
  zone,
  status,
  plateNumber,
  orderNo,
  vehicleType,
  occupiedSince
}
```

## 11. 前端已经对应修改的部分

前端当前已经按以上规则改动：

- 登录和路由增加 `vip` 角色。
- 创建订单增加 `isVip`，VIP 用户默认开启。
- 订单列表、订单详情、客户主页、员工主页、调度中心展示 VIP 和 Priority。
- 订单状态、任务状态统一到 `Waiting`、`In Progress`、`Completed`、`Cancelled`。
- 服务类型统一到 `Parking`、`Retrieval`、`Pick Up`。
- 员工主页增加空闲车位选择，用于 Parking 任务确认。
- mock 数据已经按订单、任务、车位、员工做基础关联，后端可按 `src/mocks` 字段参考。
