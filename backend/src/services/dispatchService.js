const db = require('../db/knex')
const { releaseStaff } = require('./orderService')

function fmtTime(d) {
  if (!d) return null
  const dt = new Date(d)
  const pad = n => String(n).padStart(2, '0')
  return `${dt.getFullYear()}-${pad(dt.getMonth()+1)}-${pad(dt.getDate())} ${pad(dt.getHours())}:${pad(dt.getMinutes())}`
}

async function getBoard() {
  const tasks = await db('dispatch_tasks').orderByRaw(
    "CASE status WHEN 'In Progress' THEN 0 WHEN 'Waiting' THEN 1 ELSE 2 END, requested_at DESC"
  )
  const staffRows = await db('users').where({ role: 'staff' }).orderBy('display_name')

  // 批量查 staffName
  const staffIds = [...new Set(tasks.map(t => t.assigned_staff_id).filter(Boolean))]
  const staffMap = {}
  if (staffIds.length) {
    const stfs = await db('users').whereIn('id', staffIds)
    stfs.forEach(s => { staffMap[s.id] = s.display_name })
  }

  // 查各员工当前任务描述
  const currentTaskMap = {}
  for (const s of staffRows) {
    const t = await db('dispatch_tasks')
      .where({ assigned_staff_id: s.id, status: 'In Progress' })
      .first()
    currentTaskMap[s.id] = t ? `${t.type} - ${t.order_no}` : '-'
  }

  const waiting    = tasks.filter(t => t.status === 'Waiting').length
  const inProgress = tasks.filter(t => t.status === 'In Progress').length
  const completed  = tasks.filter(t => t.status === 'Completed').length
  const highPri    = tasks.filter(t => t.priority === 'High' && t.status !== 'Completed').length

  const availableStaff = staffRows.filter(s => s.status === 'Available').length

  return {
    summary: [
      { label: 'Waiting Tasks', value: waiting,       type: 'warning' },
      { label: 'In Progress',   value: inProgress,    type: 'primary' },
      { label: 'Available Staff', value: availableStaff, type: 'success' },
      { label: 'High Priority', value: highPri,       type: 'danger' },
    ],
    tasks: tasks.map(t => ({
      id: t.id, orderId: t.order_id, taskNo: t.task_no, orderNo: t.order_no,
      plateNumber: t.plate_number, isVip: t.is_vip, type: t.type,
      priority: t.priority, status: t.status, location: t.location, target: t.target,
      selectedSlot: t.selected_slot,
      staffId: t.assigned_staff_id, staffName: staffMap[t.assigned_staff_id] || 'Unassigned',
      requestedAt: fmtTime(t.requested_at),
      staffConfirmed: t.staff_confirmed, customerConfirmed: t.customer_confirmed,
    })),
    staff: staffRows.map(s => ({
      id: s.id, name: s.display_name, phone: s.phone,
      status: s.status, area: (s.department || '').replace('Valet - ', '') || 'Zone A',
      currentTask: currentTaskMap[s.id] || '-',
    })),
  }
}

async function staffConfirm(taskId, operator) {
  const task = await db('dispatch_tasks').where({ id: taskId }).first()
  if (!task) { const e = new Error('Task not found'); e.status = 404; throw e }

  const order = await db('orders').where({ id: task.order_id }).first()
  const now = new Date()

  if (task.type === 'Parking') {
    // selected_slot 已在分配时写入，slot 当前为 Reserved → 变为 Occupied
    if (task.selected_slot) {
      const slot = await db('parking_slots').where({ code: task.selected_slot }).first()
      if (slot) {
        await db('parking_slots').where({ id: slot.id }).update({
          status: 'Occupied',
          plate_number: order.plate_number,
          vehicle_type: order.vehicle_type,
          occupied_since: now,
          order_no: order.order_no,
        })
        await db('orders').where({ id: order.id }).update({ slot_id: slot.id })
      }
    }
    // 任务/订单 → Completed
    await db('dispatch_tasks').where({ id: taskId }).update({ staff_confirmed: true, status: 'Completed', updated_at: now })
    await db('orders').where({ id: order.id }).update({ staff_confirmed: true, status: 'Completed', updated_at: now })
    await db('order_status_history').insert({
      order_id: order.id, status: 'Completed', time: now,
      operator_id: operator ? operator.id : null,
      operator_role: 'staff', operator_name: operator ? operator.display_name : 'Staff',
    })
    await releaseStaff(task.assigned_staff_id)

  } else if (task.type === 'Pick Up') {
    // staff 确认：标记 staff_confirmed，等待客户确认
    await db('dispatch_tasks').where({ id: taskId }).update({ staff_confirmed: true, updated_at: now })
    await db('orders').where({ id: order.id }).update({ staff_confirmed: true, updated_at: now })
    // 订单保持 In Progress，不释放员工

  } else if (task.type === 'Retrieval') {
    // slot 状态不变，任务/订单 → Completed
    await db('dispatch_tasks').where({ id: taskId }).update({ staff_confirmed: true, status: 'Completed', updated_at: now })
    await db('orders').where({ id: order.id }).update({ staff_confirmed: true, status: 'Completed', updated_at: now })
    await db('order_status_history').insert({
      order_id: order.id, status: 'Completed', time: now,
      operator_id: operator ? operator.id : null,
      operator_role: 'staff', operator_name: operator ? operator.display_name : 'Staff',
    })
    await releaseStaff(task.assigned_staff_id)
  }

  const updated = await db('dispatch_tasks').where({ id: taskId }).first()
  return {
    id: updated.id, taskNo: updated.task_no, orderNo: updated.order_no,
    status: updated.status, staffConfirmed: updated.staff_confirmed,
    customerConfirmed: updated.customer_confirmed, selectedSlot: updated.selected_slot,
  }
}

module.exports = { getBoard, staffConfirm }
