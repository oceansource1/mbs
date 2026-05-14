# 进度日志

## 会话 2026-05-14

### 已完成（阶段1~7）
- backend/PLAN.md v2 — 技术方案（含 Parking 预分配逻辑修正）
- package.json / docker-compose.yml / .env.example / .gitignore
- src/config, src/db/knex.js, src/db/knexfile.js
- 5个 migrations（users / parking_slots / orders / order_status_history / dispatch_tasks）
- seeds/demo_seed.js（8账号、30停车位、15订单、status history、8调度任务，数据间完整关联）
- middlewares: errorHandler / currentUser / validate
- src/app.js + src/server.js
- routes: index / auth / users / home / orders / parking / dispatch
- services: authService / homeService / orderService / parkingService / dispatchService

### 待完成（阶段8）
- npm install
- docker-compose up -d
- npm run db:migrate && npm run db:seed
- 前端切换 VITE_USE_MOCK=false 联调

### 已知问题
- 无
