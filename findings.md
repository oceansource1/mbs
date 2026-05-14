# 研究发现

## 前端 API 契约（关键字段）
- `isVip`: boolean，camelCase
- `priority`: "High" | "Normal"
- `serviceType` / `type`: "Parking" | "Retrieval" | "Pick Up"（注意 Pick Up 有空格）
- `status`: "Waiting" | "In Progress" | "Completed" | "Cancelled"
- `timeline`: [{ time, title }]，由 order_status_history 拼接
- `staffConfirmed` / `customerConfirmed` / `customerConfirmRequired`: boolean
- 订单列表响应：{ list, total }
- parking slots 响应：{ summary, slots }
- dispatch board 响应：{ summary, tasks, staff }

## 用户角色
admin | customer | vip | staff

## Parking 任务预分配流程
1. 创建订单 → 创建 dispatch_task(Waiting)
2. 分配员工时 → 找员工 area 内 Available slot → slot→Reserved，写 order_no → 任务/订单→In Progress
3. 员工 staff-confirm → slot→Occupied，写 plate/vehicle/时间 → 任务/订单→Completed，释放员工
4. 取消订单 → 若 slot 为 Reserved 且关联此订单 → slot→Available

## 队列分配触发时机
员工从 Busy→Available 时（完成任务、取消任务、pickup-confirm）触发
规则：Waiting 任务按 priority DESC, requested_at ASC 排序取第一条
