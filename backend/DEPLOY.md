# MBS 智慧停车场 — Render 部署指南

## 总体架构

```
Render Static Site          Render Web Service       Render PostgreSQL
  (frontend)          →API→   (backend)          →SQL→  (mbs-db)
  mbs-frontend              mbs-backend
  *.onrender.com            *.onrender.com
```

> **免费套餐说明**：Web Service 和 PostgreSQL 均使用 Render 免费套餐。Web Service 闲置 15 分钟后会休眠，首次访问需等待约 30 秒冷启动，演示前建议提前访问一次后端接口将其唤醒。

---

## 一、部署前准备

### 1.1 在前端 public 目录添加 SPA 路由重定向文件

Vue Router 使用 HTML5 History 模式，Render Static Site 需要一个 `_redirects` 文件来处理刷新时的 404。

在 `frontend/public/` 下创建 `_redirects`（无扩展名）：

```
/*  /index.html  200
```

### 1.2 确认代码已推送到 GitHub

Render 从 GitHub 仓库拉取代码，确保以下两个目录都在同一仓库中：
```
mbs/
├── frontend/
└── backend/
```

---

## 二、创建 Render PostgreSQL 数据库

1. 登录 [Render Dashboard](https://dashboard.render.com)
2. 点击 **New → PostgreSQL**
3. 填写配置：
   - **Name**：`mbs-db`
   - **Region**：`Singapore (Southeast Asia)`（离用户最近）
   - **Plan**：`Free`
4. 点击 **Create Database**
5. 创建完成后，进入数据库详情页，复制 **Internal Database URL**（格式为 `postgresql://...`），后面配置后端时使用

---

## 三、部署后端（Web Service）

### 3.1 创建服务

1. 点击 **New → Web Service**
2. 连接你的 GitHub 仓库
3. 填写配置：

| 字段 | 值 |
|------|---|
| **Name** | `mbs-backend` |
| **Region** | `Singapore (Southeast Asia)` |
| **Branch** | `main`（或你的主分支） |
| **Root Directory** | `backend` |
| **Runtime** | `Node` |
| **Build Command** | `npm install && npm run db:migrate && npm run db:seed` |
| **Start Command** | `npm start` |
| **Plan** | `Free` |

> **注意**：Build Command 中包含了 `db:seed`，每次重新部署都会重置演示数据，这对演示项目是期望行为。

### 3.2 配置环境变量

在 **Environment** 选项卡中添加以下变量：

| Key | Value | 说明 |
|-----|-------|------|
| `NODE_ENV` | `production` | 生产模式 |
| `DATABASE_URL` | （粘贴第二步复制的 Internal URL） | PostgreSQL 连接串 |
| `FRONTEND_URL` | （暂时留空，部署前端后填写） | CORS 白名单 |

### 3.3 部署

点击 **Create Web Service**，等待构建日志出现：
```
✅ Demo seed complete
   Users: 13 | Slots: 30 | Orders: 15 | Tasks: 8
MBS backend running on port 10000 [production]
```

记录后端服务的 URL，格式为 `https://mbs-backend-xxxx.onrender.com`。

---

## 四、部署前端（Static Site）

### 4.1 创建服务

1. 点击 **New → Static Site**
2. 连接同一个 GitHub 仓库
3. 填写配置：

| 字段 | 值 |
|------|---|
| **Name** | `mbs-frontend` |
| **Branch** | `main` |
| **Root Directory** | `frontend` |
| **Build Command** | `npm install && npm run build` |
| **Publish Directory** | `dist` |

### 4.2 配置环境变量

| Key | Value |
|-----|-------|
| `VITE_API_BASE_URL` | `https://mbs-backend-xxxx.onrender.com/api`（替换为真实后端 URL） |
| `VITE_USE_MOCK` | `false` |

### 4.3 部署

点击 **Create Static Site**，等待构建完成。记录前端 URL，格式为 `https://mbs-frontend-xxxx.onrender.com`。

---

## 五、完善后端 CORS 配置

前端部署完成后，回到后端服务的 **Environment** 选项卡，填写之前留空的变量：

| Key | Value |
|-----|-------|
| `FRONTEND_URL` | `https://mbs-frontend-xxxx.onrender.com`（替换为真实前端 URL） |

填写后点击 **Save Changes**，后端会自动重新部署。

---

## 六、验证部署

按以下步骤逐一验证：

### 6.1 后端健康检查
访问：`https://mbs-backend-xxxx.onrender.com/api/admin/dashboard`

应返回：
```json
{ "code": 0, "message": "ok", "data": { "kpis": [...] } }
```

### 6.2 前端登录
访问前端 URL，使用演示账号登录：

| 账号 | 密码 | 角色 |
|------|------|------|
| admin | admin123 | 管理员 |
| customer1 | demo123 | 普通客户 |
| vip1 | demo123 | VIP客户 |
| staff1 | demo123 | 员工 |
| staff7 | demo123 | 空闲员工（演示自动分配） |

### 6.3 核心流程验证
- [ ] 登录 → 跳转到对应角色首页
- [ ] 管理员查看订单列表
- [ ] 创建 Parking 订单 → 确认 staff7/staff8 被自动分配
- [ ] 员工视角查看调度看板
- [ ] Pick Up 流程：员工确认送达 → 客户确认收车
- [ ] 停车位状态实时反映（Reserved / Occupied / Available）

---

## 七、常见问题

### 前端刷新页面出现 404
`frontend/public/_redirects` 文件未创建或内容有误，参考第一节。

### 后端返回 CORS 错误
检查 `FRONTEND_URL` 环境变量是否填写正确，注意不要带末尾斜杠。

### 数据库连接失败
确认 `DATABASE_URL` 使用的是 **Internal Database URL**（不是 External URL），且数据库和 Web Service 在同一 Region。

### 首次访问很慢（约30秒）
Render 免费套餐 Web Service 会在闲置后休眠，这是正常现象。演示前访问一次后端接口将其唤醒即可。

### 每次部署后数据被重置
这是预期行为（Build Command 包含 `db:seed`）。如需保留数据，将 Build Command 改为：
```
npm install && npm run db:migrate
```
去掉 `&& npm run db:seed` 部分，但首次部署时需要手动运行一次种子。

---

## 八、重新部署流程

后续代码修改后，推送到 GitHub 即可触发自动重新部署：

```bash
git add .
git commit -m "your changes"
git push origin main
```

Render 会自动检测到推送并重新构建，前后端独立触发，互不影响。
