# 进度日志

## 会话 2026-05-14（第一次）
- 分析前端代码，完成 backend/PLAN.md v1

## 会话 2026-05-14（第二次）
- 根据小组讨论更新 PLAN.md v2（VIP角色、统一状态、Parking预分配逻辑）
- 去掉 JWT，改为 X-User-Id Header 无签名鉴权

## 会话 2026-05-14（第三次）
- 实现后端全部代码（阶段1~7）
- 创建种子数据（13用户、30停车位、15订单）

## 会话 2026-05-14（第四次，联调修复）
- 修复登录跳转（axios 拦截器）
- 修复 count 查询 GROUP BY 错误
- 修复 X-User-Id Header 未发送
- 修复 Pick Up/Retrieval 缺少车辆在场校验
- 修复 updateStatus dispatch 同步（whereIn）
- 修复 slot 状态变更逻辑（Parking/Pick Up Completed）
- 修复 selected_slot 被覆写问题
- 重写种子数据（8名员工，消除数据不一致）
- 实现订单隔离、Pick Up 确认流程、VIP Switch 权限控制
- 登录页去掉角色选择
