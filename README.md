# MBS 前端说明

这是 MBS 代客泊车管理系统的前端部分。当前项目用 Vue 3、Vite、Pinia、Element Plus 编写，代码方向是纯 JavaScript，没有 TypeScript 接口定义。

前端现在保留 mock 数据，方便单独演示页面和基础联动。后端接入时，主要对接 `src/api` 目录下的接口方法；页面里尽量不直接处理接口地址和后端字段。

## 运行方式

Node 建议使用 `20.19+` 或 `22.12+`。

```sh
npm install
npm run dev
```

打包：

```sh
npm run build
```

## mock 和真实接口切换

复制 `.env.example` 为 `.env.local`：

```env
VITE_API_BASE_URL=http://localhost:8080/api
VITE_USE_MOCK=true
```

前端演示时保留：

```env
VITE_USE_MOCK=true
```

后端接口接好后改成：

```env
VITE_USE_MOCK=false
```

`VITE_API_BASE_URL` 填后端接口前缀。

## 页面清单

| 页面 | 路由 | 文件 | 角色 |
|---|---|---|---|
| 登录页 | `/login` | `src/views/auth/LoginView.vue` | 所有人 |
| 管理员主页 | `/admin/home` | `src/views/dashboard/DashboardView.vue` | admin |
| 客户主页 | `/customer/home` | `src/views/home/CustomerHomeView.vue` | customer、vip |
| 普通员工主页 | `/staff/home` | `src/views/home/StaffHomeView.vue` | staff |
| 个人主页 | `/profile` | `src/views/profile/ProfileView.vue` | admin、customer、vip、staff |
| 订单列表 | `/orders` | `src/views/orders/OrderListView.vue` | admin、customer、vip |
| 创建订单 | `/orders/create` | `src/views/orders/CreateOrderView.vue` | admin、customer、vip |
| 订单详情 | `/orders/:id` | `src/views/orders/OrderDetailView.vue` | admin、customer、vip、staff |
| 调度中心 | `/dispatch` | `src/views/dispatch/DispatchView.vue` | admin、staff |
| 停车位管理 | `/parking` | `src/views/parking/ParkingView.vue` | admin、staff |

菜单配置在 `src/components/layout/MainLayout.vue`。

路由权限在 `src/router/index.js`。

登录状态在 `src/stores/auth.js`。

## 当前业务规则

订单状态、调度任务状态、订单详情里的 Service Timeline 统一使用：

```txt
Waiting
In Progress
Completed
Cancelled
```

订单服务类型和调度任务类型统一使用：

```txt
Parking
Retrieval
Pick Up
```

订单新增 `isVip`。如果 `isVip = true`，对应调度任务的 `priority` 为 `High`；否则为 `Normal`。VIP 用户创建订单时默认是 VIP Order。

调度分配规则：

- 创建订单后自动创建对应的 Dispatch task。
- 有空闲员工时自动分配员工，状态进入 `In Progress`。
- 没有空闲员工时订单和任务保持 `Waiting`。
- 等员工释放后，Waiting 队列按 `High` 优先，再按创建时间 FIFO 分配。
- 管理员或员工可以在订单详情页手动把订单状态改成 `Waiting`、`In Progress`、`Completed` 或 `Cancelled`，每次修改会记录时间，用于时间线和后续平均等待时间计算。

车位规则：

- `Parking` 任务需要选择或预分配一个空闲车位，员工确认完成后车位变为占用。
- `Pick Up` 和 `Retrieval` 只能用于当前已经占用车位的车辆。
- `Pick Up` 员工确认送车后，订单仍保持 `In Progress`，等客户确认取到车后才 `Completed`，同时释放车位。
- `Retrieval` 员工确认后订单完成，但不释放车位。

车位状态单独使用：

```txt
Available
Occupied
Reserved
Maintenance
```

## 后端需要对接的接口

接口入口都在 `src/api`：

```txt
src/api/http.js
src/api/auth.js
src/api/users.js
src/api/dashboard.js
src/api/home.js
src/api/orders.js
src/api/dispatch.js
src/api/parking.js
```

后端返回字段如果和页面字段不一样，优先在这些 API 文件里转换，不建议直接改页面。

### 1. 登录

页面：`src/views/auth/LoginView.vue`

接口文件：`src/api/auth.js`

需要：

```http
POST /auth/login
POST /auth/logout
```

为了方便演示，当前计划不做 JWT、登录过期、刷新令牌，也不需要返回鉴权 token。登录成功返回 `userInfo` 即可：

```js
{
  userInfo: {
    id,
    username,
    displayName,
    role, // admin | customer | vip | staff
    phone,
    email
  }
}
```

### 2. 个人主页

页面：`src/views/profile/ProfileView.vue`

接口文件：`src/api/users.js`

需要：

```http
GET /users/me
PUT /users/me
```

需要字段：用户名、显示名称、角色、手机号、邮箱、部门或身份说明、当前状态。

### 3. 管理员主页

页面：`src/views/dashboard/DashboardView.vue`

接口文件：`src/api/dashboard.js`

需要：

```http
GET /admin/dashboard
```

需要返回：今日订单、当前车辆、可用车位、平均等待时间、订单状态统计、员工状态统计、最近订单。最近订单里需要带 `isVip` 和 `priority`，方便展示 VIP 和优先级。

### 4. 客户/VIP 主页

页面：`src/views/home/CustomerHomeView.vue`

接口文件：`src/api/home.js`

需要：

```http
GET /customer/dashboard
PATCH /customer/orders/{id}/pickup-confirm
```

客户主页需要自己的订单统计、当前进行中的订单、最近订单。

如果员工已经完成 `Pick Up` 任务，后端需要返回：

```js
{
  staffConfirmed: true,
  customerConfirmed: false,
  customerConfirmRequired: true
}
```

客户点击确认取车后，后端应把订单和任务改为 `Completed`，并释放对应车位。

### 5. 普通员工主页

页面：`src/views/home/StaffHomeView.vue`

接口文件：`src/api/home.js`

需要：

```http
GET /staff/dashboard
PATCH /staff/tasks/{id}/staff-confirm
```

员工主页需要班次信息、员工任务统计、当前任务列表，以及可用停车位列表。停车任务完成前，员工需要能看到空闲车位并选择一个车位。

员工确认任务时，前端可能提交：

```js
{
  slotCode
}
```

### 6. 订单列表

页面：`src/views/orders/OrderListView.vue`

接口文件：`src/api/orders.js`

需要：

```http
GET /orders
```

查询参数：

```js
{
  keyword,
  status,
  priority,
  startDate,
  endDate,
  page,
  pageSize
}
```

列表需要字段：订单号、客户、手机号、是否 VIP、优先级、车牌、车型、服务类型、创建时间、车位、状态。

### 7. 创建订单

页面：`src/views/orders/CreateOrderView.vue`

接口文件：`src/api/orders.js`

需要：

```http
POST /orders
```

前端提交：

```js
{
  customerName,
  phone,
  isVip,
  plateNumber,
  vehicleType,
  serviceType, // Parking | Retrieval | Pick Up
  dropOffLocation,
  pickupLocation,
  expectedPickupTime,
  remarks
}
```

创建成功后至少返回：

```js
{
  id,
  orderNo
}
```

后端创建订单时，需要同步创建调度任务，并按前面的员工和优先级规则尝试自动分配。

### 8. 订单详情

页面：`src/views/orders/OrderDetailView.vue`

接口文件：`src/api/orders.js`

需要：

```http
GET /orders/{id}
PATCH /orders/{id}/status
```

详情页会展示订单基本信息、客户 VIP 信息、优先级、车位、服务类型、员工、员工确认状态、客户确认状态、支付信息、备注和 Service Timeline。

状态修改接口建议接收：

```js
{
  status // Waiting | In Progress | Completed | Cancelled
}
```

每次状态改变，后端都要记录状态和修改时间：

```js
statusHistory: [
  {
    status,
    time,
    operatorRole,
    operatorName
  }
]
```

`timeline` 可以直接由后端返回，也可以由前端根据 `statusHistory` 显示。

### 9. 调度中心

页面：`src/views/dispatch/DispatchView.vue`

接口文件：`src/api/dispatch.js`

需要：

```http
GET /dispatch/board
```

需要返回调度统计、调度任务列表、员工状态列表。

任务列表字段建议：

```js
{
  id,
  orderId,
  taskNo,
  orderNo,
  plateNumber,
  type, // Parking | Retrieval | Pick Up
  isVip,
  priority, // High | Normal
  status,
  location,
  target,
  selectedSlot,
  staffName,
  requestedAt,
  staffConfirmed,
  customerConfirmed
}
```

### 10. 停车位管理

页面：`src/views/parking/ParkingView.vue`

接口文件：`src/api/parking.js`

需要：

```http
GET /parking/slots
```

查询参数：

```js
{
  zone,
  status
}
```

返回里需要有统计和车位列表：

```js
{
  summary: {
    total,
    available,
    occupied,
    reserved,
    maintenance
  },
  slots: [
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
  ]
}
```

## mock 数据位置

当前演示账号、历史订单、调度任务、停车位和首页数据在：

```txt
src/mocks/users.js
src/mocks/orders.js
src/mocks/dispatch.js
src/mocks/parking.js
src/mocks/home.js
src/mocks/dashboard.js
```

这些数据之间已经按订单、调度任务、车位、员工做了基础关联。后端接好后，可以把这些 mock 当作字段参考。
