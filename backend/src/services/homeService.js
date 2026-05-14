const db = require('../db/knex')

// 平均等待时间（分钟）：Waiting→In Progress 的时差均值
async function calcAvgWaitMinutes() {
  const rows = await db.raw(`
    SELECT
      w.order_id,
      EXTRACT(EPOCH FROM (ip.time - w.time)) / 60 AS wait_minutes
    FROM order_status_history w
    JOIN order_status_history ip
      ON ip.order_id = w.order_id AND ip.status = 'In Progress'
    WHERE w.status = 'Waiting'
  `)
  const vals = rows.rows.map(r => parseFloat(r.wait_minutes)).filter(v => v >= 0)
  if (!vals.length) return 0
  return Math.round(vals.reduce((a, b) => a + b, 0) / vals.length)
}

async function adminDashboard() {
  const [slotSummary] = await db('parking_slots')
    .select(
      db.raw("COUNT(*) FILTER (WHERE status = 'Available') AS available"),
      db.raw("COUNT(*) FILTER (WHERE status = 'Occupied') AS occupied"),
    )

  const today = new Date(); today.setHours(0, 0, 0, 0)
  const [{ count: todayOrders }] = await db('orders')
    .where('check_in_time', '>=', today)
    .count('id as count')

  const avgWait = await calcAvgWaitMinutes()

  const statusOverview = await db('orders')
    .select('status')
    .count('id as count')
    .groupBy('status')

  const staffOverview = await db('users')
    .where({ role: 'staff' })
    .select('status')
    .count('id as count')
    .groupBy('status')

  const recentOrders = await db('orders')
    .orderBy('check_in_time', 'desc')
    .limit(10)
    .select('order_no', 'customer_name', 'plate_number', 'is_vip', 'priority',
            'vehicle_type', 'service_type', 'status', 'check_in_time')

  const STATUS_TYPE = { Waiting: 'warning', 'In Progress': 'primary', Completed: 'success', Cancelled: 'info' }
  const STAFF_TYPE = { Available: 'success', Busy: 'warning', Break: 'info', 'Off Duty': 'danger' }

  return {
    kpis: [
      { label: "Today's Orders",  value: parseInt(todayOrders), extra: '' },
      { label: 'Active Vehicles', value: parseInt(slotSummary.occupied), extra: '' },
      { label: 'Available Slots', value: parseInt(slotSummary.available), extra: '' },
      { label: 'Avg Wait Time',   value: `${avgWait} min`, extra: '' },
    ],
    orderStatusOverview: statusOverview.map(r => ({
      name: r.status, count: parseInt(r.count), type: STATUS_TYPE[r.status] || 'info',
    })),
    staffStatusOverview: staffOverview.map(r => ({
      name: r.status, count: parseInt(r.count), type: STAFF_TYPE[r.status] || 'info',
    })),
    recentOrders: recentOrders.map(formatOrderRow),
  }
}

async function customerDashboard(userId) {
  const orders = await db('orders').where({ customer_id: userId }).orderBy('check_in_time', 'desc')

  const waiting    = orders.filter(o => o.status === 'Waiting').length
  const inProgress = orders.filter(o => o.status === 'In Progress').length
  const completed  = orders.filter(o => o.status === 'Completed').length
  const highPri    = orders.filter(o => o.priority === 'High').length

  const active = orders.find(o => o.status === 'Waiting' || o.status === 'In Progress') || null

  return {
    summary: [
      { label: 'Waiting Orders',  value: waiting },
      { label: 'In Progress',     value: inProgress },
      { label: 'Completed Orders',value: completed },
      { label: 'High Priority',   value: highPri },
    ],
    activeOrder: active ? formatOrderRow(active) : null,
    recentOrders: orders.slice(0, 5).map(formatOrderRow),
  }
}

async function staffDashboard(userId) {
  const user = await db('users').where({ id: userId }).first()
  const tasks = await db('dispatch_tasks')
    .where({ assigned_staff_id: userId })
    .orderBy('requested_at', 'desc')

  const waiting    = tasks.filter(t => t.status === 'Waiting').length
  const inProgress = tasks.filter(t => t.status === 'In Progress').length
  const today = new Date(); today.setHours(0, 0, 0, 0)
  const completedToday = tasks.filter(t => t.status === 'Completed' && new Date(t.updated_at) >= today).length
  const highPri = tasks.filter(t => t.priority === 'High').length

  // 班次信息（虚构固定班次，演示用）
  const shiftMap = { Available: '08:00 - 17:00', Busy: '08:00 - 17:00', Break: '09:00 - 18:00', 'Off Duty': '-' }
  const areaFromDept = (dept = '') => dept.replace('Valet - ', '') || 'Zone A'

  return {
    shift: {
      staffName: user.display_name,
      role: 'Valet Staff',
      shiftTime: shiftMap[user.status] || '08:00 - 17:00',
      area: areaFromDept(user.department),
      status: user.status,
    },
    summary: [
      { label: 'My Tasks',        value: tasks.length },
      { label: 'Waiting',         value: waiting },
      { label: 'In Progress',     value: inProgress },
      { label: 'Completed Today', value: completedToday },
      { label: 'High Priority',   value: highPri },
    ],
    tasks: tasks.slice(0, 20).map(formatTaskRow),
  }
}

function formatOrderRow(o) {
  return {
    id: o.id,
    orderNo: o.order_no,
    customerName: o.customer_name,
    phone: o.phone,
    isVip: o.is_vip,
    priority: o.priority,
    plateNumber: o.plate_number,
    vehicleType: o.vehicle_type,
    serviceType: o.service_type,
    checkInTime: fmtTime(o.check_in_time),
    status: o.status,
  }
}

function formatTaskRow(t) {
  return {
    id: t.id, orderId: t.order_id, taskNo: t.task_no, orderNo: t.order_no,
    plateNumber: t.plate_number, isVip: t.is_vip, type: t.type,
    priority: t.priority, status: t.status, location: t.location,
    target: t.target, selectedSlot: t.selected_slot,
    staffId: t.assigned_staff_id, staffName: null,
    requestedAt: fmtTime(t.requested_at),
    staffConfirmed: t.staff_confirmed, customerConfirmed: t.customer_confirmed,
  }
}

function fmtTime(d) {
  if (!d) return null
  const dt = new Date(d)
  const pad = n => String(n).padStart(2, '0')
  return `${dt.getFullYear()}-${pad(dt.getMonth()+1)}-${pad(dt.getDate())} ${pad(dt.getHours())}:${pad(dt.getMinutes())}`
}

module.exports = { adminDashboard, customerDashboard, staffDashboard }
