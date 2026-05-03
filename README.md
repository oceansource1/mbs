# MBS 前端说明

这是 MBS 代客泊车管理系统的前端部分。前端主要做页面、路由、表单、菜单权限和接口调用；订单、车位、员工、用户这些业务数据需要后端提供。

项目现在默认使用 mock 数据，所以后端还没接好时也能先看页面。等后端接口完成后，把 mock 关掉就会请求真实后端。

## 运行方式

Node 建议用 `20.19+` 或 `22.12+`。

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

前端自己开发时保留：

```env
VITE_USE_MOCK=true
```

后端接口接好后改成：

```env
VITE_USE_MOCK=false
```

`VITE_API_BASE_URL` 填后端接口前缀。

## 前端页面清单

| 页面 | 路由 | 文件 | 角色 |
|---|---|---|---|
| 登录页 | `/login` | `src/views/auth/LoginView.vue` | 所有人 |
| 管理员主页 | `/admin/home` | `src/views/dashboard/DashboardView.vue` | admin |
| 客户主页 | `/customer/home` | `src/views/home/CustomerHomeView.vue` | customer |
| 普通员工主页 | `/staff/home` | `src/views/home/StaffHomeView.vue` | staff |
| 个人主页 | `/profile` | `src/views/profile/ProfileView.vue` | admin/customer/staff |
| 订单列表 | `/orders` | `src/views/orders/OrderListView.vue` | admin/customer |
| 创建订单 | `/orders/create` | `src/views/orders/CreateOrderView.vue` | admin/customer |
| 订单详情 | `/orders/:id` | `src/views/orders/OrderDetailView.vue` | admin/customer/staff |
| 调度中心 | `/dispatch` | `src/views/dispatch/DispatchView.vue` | admin/staff |
| 停车位管理 | `/parking` | `src/views/parking/ParkingView.vue` | admin/staff |

角色菜单在：

```txt
src/components/layout/MainLayout.vue
```

路由权限在：

```txt
src/router/index.js
```

登录状态在：

```txt
src/stores/auth.js
```

## 后端主要看哪里

接口都集中在 `src/api`，页面不会直接写接口地址。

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

`src/mocks` 只是前端临时数据，后端不用改。

如果后端返回字段和前端字段不一样，优先在 `src/api/*.js` 里转一下字段，不建议直接改页面。

## 每个部分需要后端提供什么

### 1. 登录和角色

页面：`src/views/auth/LoginView.vue`

接口：`src/api/auth.js`

需要：

```http
POST /auth/login
POST /auth/logout
```

登录时前端提交：

```js
{
  username,
  password
}
```

后端返回里一定要有 `role`，因为前端要根据角色跳转不同主页和显示不同菜单：

```js
{
  token,
  userInfo: {
    username,
    displayName,
    role
  }
}
```

目前支持的角色值：

```txt
admin
customer
staff
```

登录页里的 `Demo Role` 是给前端 mock 演示用的。真实后端接入时，前端会忽略这个字段，实际角色以后端返回为准。

### 2. 个人主页

页面：`src/views/profile/ProfileView.vue`

接口：`src/api/users.js`

需要：

```http
GET /users/me
PUT /users/me
```

个人主页需要显示：

- 用户名
- 显示名称
- 角色
- 手机号
- 邮箱
- 部门或身份说明
- 当前状态

修改个人信息时前端主要提交：

```js
{
  displayName,
  phone,
  email
}
```

### 3. 管理员主页

页面：`src/views/dashboard/DashboardView.vue`

接口：`src/api/dashboard.js`

需要：

```http
GET /admin/dashboard
```

管理员主页需要这些数据：

- 顶部统计卡片：今日订单、当前车辆、可用车位、平均等待时间
- 订单状态统计
- 员工状态统计
- 最近订单列表

返回结构大概是：

```js
{
  kpis: [],
  orderStatusOverview: [],
  staffStatusOverview: [],
  recentOrders: []
}
```

### 4. 客户主页

页面：`src/views/home/CustomerHomeView.vue`

接口：`src/api/home.js`

需要：

```http
GET /customer/dashboard
```

客户主页需要这些数据：

- 客户自己的订单统计
- 当前进行中的订单
- 最近订单列表

返回结构大概是：

```js
{
  summary: [],
  activeOrder: {},
  recentOrders: []
}
```

### 5. 普通员工主页

页面：`src/views/home/StaffHomeView.vue`

接口：`src/api/home.js`

需要：

```http
GET /staff/dashboard
```

员工主页需要这些数据：

- 当前班次信息
- 员工自己的任务统计
- 员工自己的任务列表

返回结构大概是：

```js
{
  shift: {},
  summary: [],
  tasks: []
}
```

### 6. 订单列表

页面：`src/views/orders/OrderListView.vue`

接口：`src/api/orders.js`

需要：

```http
GET /orders
```

前端查询参数：

```js
{
  keyword,
  status,
  startDate,
  endDate,
  page,
  pageSize
}
```

后端返回：

```js
{
  list: [],
  total: number
}
```

列表里会用到：

```js
{
  id,
  orderNo,
  customerName,
  phone,
  plateNumber,
  vehicleType,
  checkInTime,
  slot,
  status
}
```

### 7. 创建订单

页面：`src/views/orders/CreateOrderView.vue`

接口：`src/api/orders.js`

需要：

```http
POST /orders
```

前端提交：

```js
{
  customerName,
  phone,
  plateNumber,
  vehicleType,
  serviceType,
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

前端会用 `id` 跳到订单详情。

### 8. 订单详情

页面：`src/views/orders/OrderDetailView.vue`

接口：`src/api/orders.js`

需要：

```http
GET /orders/{id}
```

详情页会展示：

- 订单号、状态、时间
- 客户姓名和电话
- 车牌号、车型
- 停车位
- 服务类型
- 下车地点、取车地点
- 预计取车时间
- 员工
- 支付状态、金额
- 备注
- 服务时间线

时间线格式可以这样：

```js
timeline: [
  {
    time: '2026-03-20 09:10',
    title: 'Order created'
  }
]
```

### 9. 调度中心

页面：`src/views/dispatch/DispatchView.vue`

接口：`src/api/dispatch.js`

需要：

```http
GET /dispatch/board
```

调度中心需要：

- 调度统计卡片
- 调度任务列表
- 员工状态列表

返回结构大概是：

```js
{
  summary: [],
  tasks: [],
  staff: []
}
```

任务列表会用到：

```js
{
  id,
  orderId,
  taskNo,
  orderNo,
  plateNumber,
  taskType,
  priority,
  status,
  location,
  target,
  staffName,
  requestedAt
}
```

### 10. 停车位管理

页面：`src/views/parking/ParkingView.vue`

接口：`src/api/parking.js`

需要：

```http
GET /parking/slots
```

前端筛选参数：

```js
{
  zone,
  status
}
```

后端返回：

```js
{
  summary: {
    total,
    available,
    occupied,
    reserved,
    maintenance
  },
  slots: []
}
```

车位列表会用到：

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

## 目前还没做成按钮的后端动作

现在页面已经有展示、筛选、创建订单、查看详情、个人信息编辑。

下面这些动作后面如果要做，需要再加接口和按钮：

- 修改订单状态
- 取消订单
- 分配调度员工
- 员工更新任务状态
- 修改停车位状态
- 支付或结算
