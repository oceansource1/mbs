const db = require('../db/knex')

const FEE_MAP = { Parking: 20, Retrieval: 15, 'Pick Up': 10 }

// ─── 工具函数 ───────────────────────────────────────────────
function fmtTime(d) {
  if (!d) return null
  const dt = new Date(d)
  const pad = n => String(n).padStart(2, '0')
  return `${dt.getFullYear()}-${pad(dt.getMonth()+1)}-${pad(dt.getDate())} ${pad(dt.getHours())}:${pad(dt.getMinutes())}`
}

function genOrderNo() {
  const now = new Date()
  const pad = n => String(n).padStart(2, '0')
  const ts = `${now.getFullYear()}${pad(now.getMonth()+1)}${pad(now.getDate())}${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`
  const rand = String(Math.floor(Math.random() * 1000)).padStart(3, '0')
  return `MBS${ts}${rand}`
}

function genTaskNo() {
  const now = new Date()
  const pad = n => String(n).padStart(2, '0')
  const ts = `${now.getFullYear()}${pad(now.getMonth()+1)}${pad(now.getDate())}${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`
  const rand = String(Math.floor(Math.random() * 1000)).padStart(3, '0')
  return `DSP${ts}${rand}`
}

async function formatOrder(o) {
  // 查询 slot code
  let slotCode = null
  if (o.slot_id) {
    const slot = await db('parking_slots').where({ id: o.slot_id }).first()
    slotCode = slot ? slot.code : null
  }

  // 查询 staff name
  let staffName = 'Unassigned'
  if (o.assigned_staff_id) {
    const staff = await db('users').where({ id: o.assigned_staff_id }).first()
    staffName = staff ? staff.display_name : 'Unassigned'
  }

  // 查询 timeline
  const history = await db('order_status_history')
    .where({ order_id: o.id })
    .orderBy('time', 'asc')

  const timeline = history.map(h => ({
    time: fmtTime(h.time),
    title: `${h.operator_name || 'System'} - ${h.status}`,
  }))

  const customerConfirmRequired =
    o.service_type === 'Pick Up' && o.staff_confirmed && !o.customer_confirmed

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
    expectedPickupTime: fmtTime(o.expected_pickup),
    slot: slotCode,
    status: o.status,
    dropOffLocation: o.drop_off_location,
    pickupLocation: o.pickup_location,
    staffName,
    paymentStatus: o.payment_status,
    fee: parseFloat(o.fee),
    remarks: o.remarks || '',
    staffConfirmed: o.staff_confirmed,
    customerConfirmed: o.customer_confirmed,
    customerConfirmRequired,
    timeline,
  }
}

// ─── 员工释放后触发等待队列分配 ──────────────────────────────
async function tryAssignWaitingTask(staffId) {
  const nextTask = await db('dispatch_tasks')
    .where({ status: 'Waiting' })
    .whereNull('assigned_staff_id')
    .orderByRaw("CASE priority WHEN 'High' THEN 0 ELSE 1 END, requested_at ASC")
    .first()

  if (!nextTask) return

  const now = new Date()
  // 如果是 Parking 任务，预分配员工所属 area 的 slot
  const staff = await db('users').where({ id: staffId }).first()
  let selectedSlot = nextTask.selected_slot

  if (nextTask.type === 'Parking') {
    const area = (staff.department || '').replace('Valet - ', '') || 'A'
    const zone = area.replace('Zone ', '')
    let slot = await db('parking_slots')
      .where({ zone, status: 'Available' })
      .orderBy('code', 'asc')
      .first()
    if (!slot) {
      // 跨 zone 查找
      slot = await db('parking_slots').where({ status: 'Available' }).orderBy('code', 'asc').first()
    }
    if (slot) {
      await db('parking_slots').where({ id: slot.id }).update({
        status: 'Reserved', order_no: nextTask.order_no,
      })
      await db('orders').where({ id: nextTask.order_id }).update({ slot_id: slot.id })
      selectedSlot = slot.code
    }
  }

  await db('dispatch_tasks').where({ id: nextTask.id }).update({
    assigned_staff_id: staffId,
    status: 'In Progress',
    selected_slot: selectedSlot,
    updated_at: now,
  })

  await db('orders').where({ id: nextTask.order_id }).update({
    assigned_staff_id: staffId,
    status: 'In Progress',
    updated_at: now,
  })

  await db('users').where({ id: staffId }).update({ status: 'Busy' })

  await db('order_status_history').insert({
    order_id: nextTask.order_id,
    status: 'In Progress',
    time: now,
    operator_id: staffId,
    operator_role: 'staff',
    operator_name: staff.display_name,
  })
}

// ─── 释放员工 ────────────────────────────────────────────────
async function releaseStaff(staffId) {
  await db('users').where({ id: staffId }).update({ status: 'Available' })
  await tryAssignWaitingTask(staffId)
}

// ─── LIST ────────────────────────────────────────────────────
async function listOrders(query, currentUser) {
  const { keyword, status, priority, isVip, startDate, endDate, page = 1, pageSize = 10 } = query
  let q = db('orders').orderBy('check_in_time', 'desc')

  // customer / vip 只能看自己的订单
  if (currentUser && (currentUser.role === 'customer' || currentUser.role === 'vip')) {
    q = q.where({ customer_id: currentUser.id })
  }

  if (keyword) {
    q = q.where(b => b
      .whereILike('customer_name', `%${keyword}%`)
      .orWhereILike('plate_number', `%${keyword}%`)
      .orWhereILike('order_no', `%${keyword}%`)
    )
  }
  if (status) q = q.where({ status })
  if (priority) q = q.where({ priority })
  if (isVip !== undefined) q = q.where({ is_vip: isVip === 'true' || isVip === true })
  if (startDate) q = q.where('check_in_time', '>=', new Date(startDate))
  if (endDate) {
    const end = new Date(endDate); end.setHours(23, 59, 59, 999)
    q = q.where('check_in_time', '<=', end)
  }

  const [{ count }] = await q.clone().clearOrder().count('id as count')
  const rows = await q.offset((page - 1) * pageSize).limit(pageSize)

  // 批量查询 slot codes 和 staff names
  const slotIds = [...new Set(rows.map(o => o.slot_id).filter(Boolean))]
  const staffIds = [...new Set(rows.map(o => o.assigned_staff_id).filter(Boolean))]
  const slotsMap = {}
  const staffMap = {}
  if (slotIds.length) {
    const slts = await db('parking_slots').whereIn('id', slotIds)
    slts.forEach(s => { slotsMap[s.id] = s.code })
  }
  if (staffIds.length) {
    const stfs = await db('users').whereIn('id', staffIds)
    stfs.forEach(s => { staffMap[s.id] = s.display_name })
  }

  const list = rows.map(o => ({
    id: o.id, orderNo: o.order_no, customerName: o.customer_name, phone: o.phone,
    isVip: o.is_vip, priority: o.priority, plateNumber: o.plate_number,
    vehicleType: o.vehicle_type, serviceType: o.service_type,
    checkInTime: fmtTime(o.check_in_time), expectedPickupTime: fmtTime(o.expected_pickup),
    slot: slotsMap[o.slot_id] || null, status: o.status,
    dropOffLocation: o.drop_off_location, pickupLocation: o.pickup_location,
    staffName: staffMap[o.assigned_staff_id] || 'Unassigned',
    paymentStatus: o.payment_status, fee: parseFloat(o.fee), remarks: o.remarks || '',
    staffConfirmed: o.staff_confirmed, customerConfirmed: o.customer_confirmed,
    customerConfirmRequired: o.service_type === 'Pick Up' && o.staff_confirmed && !o.customer_confirmed,
  }))

  return { list, total: parseInt(count) }
}

// ─── GET ONE ─────────────────────────────────────────────────
async function getOrder(id, currentUser) {
  const o = await db('orders').where({ id }).first()
  if (!o) { const e = new Error('Order not found'); e.status = 404; throw e }
  // customer / vip 只能查看自己的订单
  if (currentUser && (currentUser.role === 'customer' || currentUser.role === 'vip')) {
    if (o.customer_id !== currentUser.id) {
      const e = new Error('Order not found'); e.status = 404; throw e
    }
  }
  return formatOrder(o)
}

// ─── CREATE ──────────────────────────────────────────────────
async function createOrder(body, currentUser) {
  const { customerName, phone, isVip: bodyIsVip, plateNumber, vehicleType,
          serviceType, dropOffLocation, pickupLocation, expectedPickupTime, remarks } = body

  // vip 角色强制为 true；customer 角色忽略前端传值（只有 admin 可手动指定）
  const isVip = currentUser?.role === 'vip'
    ? true
    : currentUser?.role === 'customer'
      ? false
      : Boolean(bodyIsVip)
  const priority = isVip ? 'High' : 'Normal'
  const fee = FEE_MAP[serviceType] || 20
  const orderNo = genOrderNo()
  const now = new Date()

  // Pick Up / Retrieval 必须验证该车牌已占用一个停车位
  let occupiedSlot = null
  if (serviceType === 'Pick Up' || serviceType === 'Retrieval') {
    occupiedSlot = await db('parking_slots')
      .where({ plate_number: plateNumber, status: 'Occupied' })
      .first()
    if (!occupiedSlot) {
      const e = new Error(`No occupied parking slot found for plate number ${plateNumber}. Only vehicles currently parked can request ${serviceType}.`)
      e.status = 400
      throw e
    }
  }

  const [order] = await db('orders').insert({
    order_no: orderNo,
    customer_name: customerName,
    phone,
    customer_id: currentUser ? currentUser.id : null,
    is_vip: isVip,
    priority,
    plate_number: plateNumber,
    vehicle_type: vehicleType,
    service_type: serviceType,
    drop_off_location: dropOffLocation,
    pickup_location: pickupLocation,
    expected_pickup: expectedPickupTime ? new Date(expectedPickupTime) : null,
    slot_id: occupiedSlot ? occupiedSlot.id : null,
    status: 'Waiting',
    payment_status: 'Unpaid',
    fee,
    remarks: remarks || '',
  }).returning('*')

  // 写入 history
  await db('order_status_history').insert({
    order_id: order.id, status: 'Waiting', time: now,
    operator_id: null, operator_role: 'system', operator_name: 'System',
  })

  // 创建 dispatch task
  const taskNo = genTaskNo()
  const [task] = await db('dispatch_tasks').insert({
    task_no: taskNo,
    order_id: order.id,
    order_no: orderNo,
    plate_number: plateNumber,
    is_vip: isVip,
    type: serviceType,
    priority,
    status: 'Waiting',
    location: occupiedSlot ? occupiedSlot.code : dropOffLocation,
    target: serviceType === 'Parking' ? 'Zone A' : pickupLocation,
    selected_slot: occupiedSlot ? occupiedSlot.code : null,
    requested_at: now,
    updated_at: now,
  }).returning('*')

  // 尝试自动分配员工（High priority 先）
  const availableStaff = await db('users')
    .where({ role: 'staff', status: 'Available' })
    .orderByRaw("CASE WHEN ? = 'High' THEN 0 ELSE 1 END, id ASC", [priority])
    .first()

  if (availableStaff) {
    // Parking 任务：预分配员工所属 area 的空闲 slot → Reserved
    let selectedSlot = task.selected_slot  // Pick Up/Retrieval 已在 insert 时写入，保留
    if (serviceType === 'Parking') {
      const area = (availableStaff.department || '').replace('Valet - ', '') || 'A'
      const zone = area.replace('Zone ', '')
      let slot = await db('parking_slots').where({ zone, status: 'Available' }).orderBy('code', 'asc').first()
      if (!slot) slot = await db('parking_slots').where({ status: 'Available' }).orderBy('code', 'asc').first()
      if (slot) {
        await db('parking_slots').where({ id: slot.id }).update({ status: 'Reserved', order_no: orderNo })
        await db('orders').where({ id: order.id }).update({ slot_id: slot.id })
        selectedSlot = slot.code
      }
    }

    await db('dispatch_tasks').where({ id: task.id }).update({
      assigned_staff_id: availableStaff.id, status: 'In Progress',
      selected_slot: selectedSlot, updated_at: now,
    })
    await db('orders').where({ id: order.id }).update({
      assigned_staff_id: availableStaff.id, status: 'In Progress', updated_at: now,
    })
    await db('users').where({ id: availableStaff.id }).update({ status: 'Busy' })
    await db('order_status_history').insert({
      order_id: order.id, status: 'In Progress', time: now,
      operator_id: availableStaff.id, operator_role: 'staff', operator_name: availableStaff.display_name,
    })
  }

  const updated = await db('orders').where({ id: order.id }).first()
  return formatOrder(updated)
}

// ─── UPDATE STATUS ───────────────────────────────────────────
async function updateStatus(id, newStatus, operator) {
  const order = await db('orders').where({ id }).first()
  if (!order) { const e = new Error('Order not found'); e.status = 404; throw e }

  const now = new Date()
  await db('orders').where({ id }).update({ status: newStatus, updated_at: now })

  // 同步 dispatch task（whereIn 才是正确的 IN 查询）
  await db('dispatch_tasks')
    .where({ order_id: id })
    .whereIn('status', ['Waiting', 'In Progress'])
    .update({ status: newStatus, updated_at: now })

  // 记录 history
  await db('order_status_history').insert({
    order_id: id, status: newStatus, time: now,
    operator_id: operator ? operator.id : null,
    operator_role: operator ? operator.role : 'system',
    operator_name: operator ? operator.display_name : 'System',
  })

  // 处理终态（Completed / Cancelled）的 slot 和员工
  if (newStatus === 'Completed' || newStatus === 'Cancelled') {
    if (order.slot_id) {
      const slot = await db('parking_slots').where({ id: order.slot_id }).first()
      if (slot) {
        if (newStatus === 'Completed' && order.service_type === 'Parking' && slot.status === 'Reserved') {
          // Parking 完成：Reserved → Occupied
          await db('parking_slots').where({ id: slot.id }).update({
            status: 'Occupied',
            plate_number: order.plate_number,
            vehicle_type: order.vehicle_type,
            order_no: order.order_no,
            occupied_since: now,
          })
        } else if (newStatus === 'Completed' && order.service_type === 'Pick Up') {
          // Pick Up 完成：释放 slot
          await db('parking_slots').where({ id: slot.id }).update({
            status: 'Available', plate_number: null, order_no: null,
            vehicle_type: null, occupied_since: null,
          })
        } else if (newStatus === 'Cancelled' && order.service_type === 'Parking' && slot.status === 'Reserved') {
          // 取消 Parking：释放预分配的 Reserved slot
          await db('parking_slots').where({ id: slot.id }).update({
            status: 'Available', order_no: null,
          })
          await db('orders').where({ id }).update({ slot_id: null })
        }
        // Retrieval 完成/取消：slot 状态不变
      }
    }

    if (order.assigned_staff_id) {
      await releaseStaff(order.assigned_staff_id)
    }
  }

  return formatOrder(await db('orders').where({ id }).first())
}

// ─── PICKUP CONFIRM (customer) ────────────────────────────────
async function pickupConfirm(id, customer) {
  const order = await db('orders').where({ id }).first()
  if (!order) { const e = new Error('Order not found'); e.status = 404; throw e }
  if (order.service_type !== 'Pick Up') {
    const e = new Error('Only Pick Up orders require customer confirmation'); e.status = 400; throw e
  }

  const now = new Date()
  await db('orders').where({ id }).update({ customer_confirmed: true, status: 'Completed', updated_at: now })
  await db('dispatch_tasks').where({ order_id: id }).update({ customer_confirmed: true, status: 'Completed', updated_at: now })

  // 释放 slot
  if (order.slot_id) {
    await db('parking_slots').where({ id: order.slot_id }).update({
      status: 'Available', plate_number: null, order_no: null, vehicle_type: null, occupied_since: null,
    })
  }

  await db('order_status_history').insert({
    order_id: id, status: 'Completed', time: now,
    operator_id: customer ? customer.id : null,
    operator_role: 'customer', operator_name: customer ? customer.display_name : 'Customer',
  })

  if (order.assigned_staff_id) await releaseStaff(order.assigned_staff_id)

  return formatOrder(await db('orders').where({ id }).first())
}

module.exports = { listOrders, getOrder, createOrder, updateStatus, pickupConfirm, releaseStaff, tryAssignWaitingTask }
