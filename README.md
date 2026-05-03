# MBS 前端说明

这是 MBS 代客泊车管理系统的前端部分。前端负责页面展示、表单交互、路由跳转和接口调用；业务数据需要后端提供。

现在项目里已经放了 mock 数据，所以后端没接好之前也能先跑页面。后端接好后，把 mock 关掉就会请求真实接口。

## 一、项目怎么运行

Node 版本建议使用 `20.19+` 或 `22.12+`，否则 Vite 可能会报错。

```sh
npm install
npm run dev
```

打包：

```sh
npm run build
```

## 二、怎么切换后端接口

复制 `.env.example` 为 `.env.local`：

```env
VITE_API_BASE_URL=http://localhost:8080/api
VITE_USE_MOCK=true
```

前端自己开发时：

```env
VITE_USE_MOCK=true
```

后端接口准备好后：

```env
VITE_USE_MOCK=false
```

`VITE_API_BASE_URL` 填后端接口前缀，比如：

```env
VITE_API_BASE_URL=http://localhost:8080/api
```

## 三、前端总共有这些页面

| 页面 | 路由 | 文件 |
|---|---|---|
| 登录页 | `/login` | `src/views/auth/LoginView.vue` |
| 仪表盘 | `/dashboard` | `src/views/dashboard/DashboardView.vue` |
| 订单列表 | `/orders` | `src/views/orders/OrderListView.vue` |
| 创建订单 | `/orders/create` | `src/views/orders/CreateOrderView.vue` |
| 订单详情 | `/orders/:id` | `src/views/orders/OrderDetailView.vue` |
| 调度中心 | `/dispatch` | `src/views/dispatch/DispatchView.vue` |
| 停车位管理 | `/parking` | `src/views/parking/ParkingView.vue` |

页面路由在：

```txt
src/router/index.js
```

登录状态存在：

```txt
src/stores/auth.js
```

## 四、哪些地方需要后端对接

后端主要看 `src/api` 目录。页面不会直接写接口地址，所有请求都集中在这里：

```txt
src/api/http.js
src/api/auth.js
src/api/dashboard.js
src/api/orders.js
src/api/dispatch.js
src/api/parking.js
```

mock 数据放在 `src/mocks`，只是前端演示用，后端不用改这里。

### 1. 通用请求配置

文件：

```txt
src/api/http.js
```

这里统一配置 axios，包括：

- 后端基础地址 `VITE_API_BASE_URL`
- 请求超时时间
- token 请求头
- 接口错误信息处理

目前 token 会从 `localStorage` 里取，然后加到请求头：

```http
Authorization: Bearer <token>
```

如果后端不是这个格式，就改 `src/api/http.js`。

### 2. 登录页需要后端

页面：

```txt
src/views/auth/LoginView.vue
```

接口文件：

```txt
src/api/auth.js
```

需要后端提供：

```http
POST /auth/login
```

前端提交：

```js
{
  username: string,
  password: string
}
```

后端返回：

```js
{
  token: string,
  userInfo: {
    username: string,
    role: string
  }
}
```

还预留了退出登录：

```http
POST /auth/logout
```

### 3. 仪表盘需要后端

页面：

```txt
src/views/dashboard/DashboardView.vue
```

接口文件：

```txt
src/api/dashboard.js
```

需要后端提供：

```http
GET /dashboard/summary
```

这个接口需要给仪表盘提供这些数据：

- 顶部统计卡片，比如今日订单、当前车辆、可用车位、平均等待时间
- 订单状态统计
- 员工状态统计
- 最近订单列表

前端期望大概结构：

```js
{
  kpis: [],
  orderStatusOverview: [],
  staffStatusOverview: [],
  recentOrders: []
}
```

### 4. 订单列表需要后端

页面：

```txt
src/views/orders/OrderListView.vue
```

接口文件：

```txt
src/api/orders.js
```

需要后端提供：

```http
GET /orders
```

前端会传这些查询条件：

```js
{
  keyword: string,
  status: string,
  startDate: string,
  endDate: string,
  page: number,
  pageSize: number
}
```

后端返回：

```js
{
  list: [],
  total: number
}
```

订单列表里需要用到这些字段：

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

### 5. 创建订单需要后端

页面：

```txt
src/views/orders/CreateOrderView.vue
```

接口文件：

```txt
src/api/orders.js
```

需要后端提供：

```http
POST /orders
```

前端会提交：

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

后端创建成功后至少返回：

```js
{
  id,
  orderNo
}
```

前端会根据返回的 `id` 跳转到订单详情页。

### 6. 订单详情需要后端

页面：

```txt
src/views/orders/OrderDetailView.vue
```

接口文件：

```txt
src/api/orders.js
```

需要后端提供：

```http
GET /orders/{id}
```

详情页会展示：

- 订单号
- 订单状态
- 客户姓名和电话
- 车牌号和车型
- 停车位
- 服务类型
- 下车地点
- 取车地点
- 预计取车时间
- 员工
- 支付状态
- 金额
- 备注
- 服务时间线

时间线字段可以类似：

```js
timeline: [
  {
    time: '2026-03-20 09:10',
    title: 'Order created'
  }
]
```

### 7. 调度中心需要后端

页面：

```txt
src/views/dispatch/DispatchView.vue
```

接口文件：

```txt
src/api/dispatch.js
```

需要后端提供：

```http
GET /dispatch/board
```

这个页面需要三块数据：

- 调度统计卡片
- 调度任务列表
- 员工状态列表

前端期望结构：

```js
{
  summary: [],
  tasks: [],
  staff: []
}
```

任务列表里会用到：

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

员工列表里会用到：

```js
{
  id,
  name,
  phone,
  status,
  area,
  currentTask
}
```

### 8. 停车位管理需要后端

页面：

```txt
src/views/parking/ParkingView.vue
```

接口文件：

```txt
src/api/parking.js
```

需要后端提供：

```http
GET /parking/slots
```

前端会传筛选条件：

```js
{
  zone: string,
  status: string
}
```

后端返回：

```js
{
  summary: {
    total: number,
    available: number,
    occupied: number,
    reserved: number,
    maintenance: number
  },
  slots: []
}
```

车位列表里会用到：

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

## 五、目前还没有做的后端动作

现在前端已经做了展示、查询、创建订单、查看详情。

下面这些属于后续可以继续加的操作，目前页面里还没有正式按钮：

- 修改订单状态
- 取消订单
- 分配调度员工
- 修改停车位状态
- 支付或结算

如果后面要做这些功能，建议继续在 `src/api` 里新增方法，不要直接在页面里写接口地址。

## 六、字段不一样怎么办

如果后端字段和前端字段不完全一致，优先在 `src/api/*.js` 里做转换。

例如后端返回 `plate_number`，前端页面用的是 `plateNumber`，可以在 `src/api/orders.js` 里转换，而不是去改所有页面。

这样页面会比较稳定，后端对接也更好改。
