import http from './http'
import { mockDispatchBoard } from '../mocks/dispatch'
import { mockOrders } from '../mocks/orders'
import { mockParkingSlots } from '../mocks/parking'

const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false'

const ORDER_STATUSES = ['Waiting', 'In Progress', 'Completed', 'Cancelled']
const SERVICE_TYPES = ['Parking', 'Retrieval', 'Pick Up']

const wait = (data) =>
  new Promise((resolve) => {
    window.setTimeout(() => resolve(data), 200)
  })

const copy = (data) => JSON.parse(JSON.stringify(data))

const formatDateTime = (value = new Date()) => {
  const date = value instanceof Date ? value : new Date(value)
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')

  return `${date.getFullYear()}-${month}-${day} ${hours}:${minutes}`
}

const parseDate = (value) => {
  if (!value) return null

  if (value instanceof Date) return value

  return new Date(String(value).replace(' ', 'T'))
}

const getTime = (value) => {
  const date = parseDate(value)

  return date ? date.getTime() : null
}

const getEndOfDayTime = (value) => {
  const date = parseDate(value)

  if (!date) return null

  date.setHours(23, 59, 59, 999)

  return date.getTime()
}

const statusRankMap = {
  Waiting: 0,
  'In Progress': 1,
  Completed: 2,
  Cancelled: 3,
}

const getPriorityRank = (priority) => (priority === 'High' ? 1 : 0)

const getTaskPriorityRank = (task) => getPriorityRank(task.priority)

const findOrderTask = (orderId) => {
  return mockDispatchBoard.tasks.find((task) => task.orderId === Number(orderId))
}

const enrichOrder = (order) => {
  if (!order) return null

  const task = findOrderTask(order.id)

  return {
    ...order,
    staffConfirmed: Boolean(task?.staffConfirmed),
    customerConfirmed: Boolean(task?.customerConfirmed),
    customerConfirmRequired:
      task?.type === 'Pick Up' &&
      Boolean(task?.staffConfirmed) &&
      !task?.customerConfirmed,
  }
}

const sortOrders = (orders) => {
  return [...orders].sort((a, b) => {
    const statusRank = (statusRankMap[a.status] ?? 99) - (statusRankMap[b.status] ?? 99)

    if (statusRank !== 0) return statusRank

    const priorityRank = getPriorityRank(b.priority) - getPriorityRank(a.priority)

    if (priorityRank !== 0) return priorityRank

    return getTime(a.checkInTime) - getTime(b.checkInTime)
  })
}

const sortDispatchTasks = (tasks) => {
  return [...tasks].sort((a, b) => {
    const statusRank = (statusRankMap[a.status] ?? 99) - (statusRankMap[b.status] ?? 99)

    if (statusRank !== 0) return statusRank

    const priorityRank = getTaskPriorityRank(b) - getTaskPriorityRank(a)

    if (priorityRank !== 0) return priorityRank

    return getTime(a.requestedAt) - getTime(b.requestedAt)
  })
}

const getAvailableStaff = () => {
  return mockDispatchBoard.staff.find((staff) => staff.status === 'Available')
}

const getAvailableSlot = () => {
  return mockParkingSlots.find((slot) => slot.status === 'Available')
}

const findOccupiedSlotByPlate = (plateNumber) => {
  return mockParkingSlots.find(
    (slot) => slot.status === 'Occupied' && slot.plateNumber === plateNumber,
  )
}

const reserveTaskSlot = (serviceType, plateNumber) => {
  if (serviceType === 'Parking') {
    return getAvailableSlot()?.code || ''
  }

  if (['Pick Up', 'Retrieval'].includes(serviceType)) {
    return findOccupiedSlotByPlate(plateNumber)?.code || ''
  }

  return ''
}

const updateTaskSummary = () => {
  const summaryMap = {
    Waiting: 0,
    'In Progress': 0,
    Completed: 0,
    'High Priority': 0,
  }

  mockDispatchBoard.tasks.forEach((task) => {
    if (summaryMap[task.status] !== undefined) {
      summaryMap[task.status] += 1
    }

    if (task.priority === 'High') {
      summaryMap['High Priority'] += 1
    }
  })

  mockDispatchBoard.summary = [
    { label: 'Waiting Tasks', value: summaryMap.Waiting, type: 'warning' },
    { label: 'In Progress', value: summaryMap['In Progress'], type: 'primary' },
    { label: 'Completed', value: summaryMap.Completed, type: 'success' },
    { label: 'High Priority', value: summaryMap['High Priority'], type: 'danger' },
  ]
}

const assignTask = (task, staff) => {
  const order = mockOrders.find((item) => item.id === task.orderId)

  task.status = 'In Progress'
  task.staffId = staff.id
  task.staffName = staff.name

  staff.status = 'Busy'
  staff.currentTask = `${task.type} ${task.orderNo}`

  if (order) {
    order.status = 'In Progress'
    order.staffName = staff.name
    order.statusHistory.push({
      status: 'In Progress',
      time: formatDateTime(),
    })
    order.timeline.push({
      time: formatDateTime(),
      title: `Assigned to ${staff.name}`,
    })
  }
}

const isTaskAssignable = (task) => {
  if (task.status !== 'Waiting') return false

  return Boolean(task.selectedSlot)
}

const assignWaitingTasks = () => {
  const waitingTasks = sortDispatchTasks(
    mockDispatchBoard.tasks.filter((task) => isTaskAssignable(task)),
  )

  waitingTasks.forEach((task) => {
    const staff = getAvailableStaff()

    if (!staff) return

    assignTask(task, staff)
  })

  updateTaskSummary()
}

const releaseStaff = (staffId) => {
  const staff = mockDispatchBoard.staff.find((item) => item.id === staffId)

  if (!staff) return

  staff.status = 'Available'
  staff.currentTask = 'Standby'
}

const createDispatchTask = (order) => {
  const now = formatDateTime()
  const selectedSlot = reserveTaskSlot(order.serviceType, order.plateNumber)
  const task = {
    id: Date.now(),
    orderId: order.id,
    taskNo: `DSP${Date.now()}`,
    orderNo: order.orderNo,
    plateNumber: order.plateNumber,
    isVip: order.isVip,
    type: order.serviceType,
    priority: order.priority,
    status: 'Waiting',
    location: order.serviceType === 'Parking' ? order.dropOffLocation : selectedSlot || order.dropOffLocation,
    target: order.serviceType === 'Parking' ? selectedSlot || 'No available slot' : order.pickupLocation,
    staffId: null,
    staffName: 'Unassigned',
    requestedAt: now,
    selectedSlot,
    staffConfirmed: false,
    customerConfirmed: false,
  }

  mockDispatchBoard.tasks.push(task)
  assignWaitingTasks()

  return task
}

const occupySlot = (slotCode, order, time) => {
  const slot = mockParkingSlots.find((item) => item.code === slotCode)

  if (!slot) return

  slot.status = 'Occupied'
  slot.plateNumber = order.plateNumber
  slot.orderNo = order.orderNo
  slot.vehicleType = order.vehicleType
  slot.occupiedSince = time
}

const releaseSlot = (slotCode) => {
  const slot = mockParkingSlots.find((item) => item.code === slotCode)

  if (!slot) return

  slot.status = 'Available'
  slot.plateNumber = ''
  slot.orderNo = ''
  slot.vehicleType = ''
  slot.occupiedSince = ''
}

export const fetchOrders = (params = {}) => {
  if (USE_MOCK) {
    const keyword = (params.keyword || '').trim().toLowerCase()
    const startTime = getTime(params.startDate)
    const endTime = getEndOfDayTime(params.endDate)
    const isVip =
      params.isVip === true ||
      params.isVip === 'true' ||
      params.isVip === 'High'

    const list = mockOrders.filter((order) => {
      const orderTime = getTime(order.checkInTime)
      const matchKeyword =
        !keyword ||
        order.customerName.toLowerCase().includes(keyword) ||
        order.plateNumber.toLowerCase().includes(keyword) ||
        order.orderNo.toLowerCase().includes(keyword)
      const matchStatus = !params.status || order.status === params.status
      const matchPriority = !params.priority || order.priority === params.priority
      const matchVip = !params.isVip || order.isVip === isVip
      const matchStartDate = !startTime || orderTime >= startTime
      const matchEndDate = !endTime || orderTime <= endTime

      return matchKeyword && matchStatus && matchPriority && matchVip && matchStartDate && matchEndDate
    })

    const sortedList = sortOrders(list).map((order) => enrichOrder(order))
    const page = Number(params.page || 1)
    const pageSize = Number(params.pageSize || 10)
    const start = (page - 1) * pageSize

    return wait({
      list: copy(sortedList.slice(start, start + pageSize)),
      total: sortedList.length,
    })
  }

  // TODO backend: GET /orders
  // Query params: keyword, status, priority, isVip, startDate, endDate, page, pageSize
  // Expected response: { list: Order[], total: number }
  return http.get('/orders', { params })
}

export const fetchOrderDetail = (id) => {
  if (USE_MOCK) {
    const order = mockOrders.find((item) => item.id === Number(id))
    return wait(copy(enrichOrder(order)))
  }

  // TODO backend: GET /orders/{id}
  return http.get(`/orders/${id}`)
}

export const createOrder = (payload) => {
  if (USE_MOCK) {
    const now = formatDateTime()
    const isVip = Boolean(payload.isVip)
    const serviceType = SERVICE_TYPES.includes(payload.serviceType) ? payload.serviceType : 'Parking'
    const order = {
      id: Date.now(),
      orderNo: `MBS${Date.now()}`,
      customerName: payload.customerName,
      phone: payload.phone,
      isVip,
      plateNumber: payload.plateNumber,
      vehicleType: payload.vehicleType,
      serviceType,
      checkInTime: now,
      slot: reserveTaskSlot(serviceType, payload.plateNumber) || 'Unassigned',
      status: 'Waiting',
      priority: isVip ? 'High' : 'Normal',
      dropOffLocation: payload.dropOffLocation,
      pickupLocation: payload.pickupLocation,
      expectedPickupTime: payload.expectedPickupTime,
      staffName: 'Unassigned',
      paymentStatus: 'Unpaid',
      fee: 0,
      remarks: payload.remarks || '',
      statusHistory: [
        {
          status: 'Waiting',
          time: now,
        },
      ],
      timeline: [
        {
          time: now,
          title: 'Order created',
        },
      ],
    }

    mockOrders.unshift(order)
    createDispatchTask(order)

    return wait(copy(enrichOrder(order)))
  }

  // TODO backend: POST /orders
  // Backend should create the order, create a dispatch task, and auto assign available staff.
  return http.post('/orders', payload)
}

export const updateOrderStatus = (id, status) => {
  if (USE_MOCK) {
    if (!ORDER_STATUSES.includes(status)) {
      return Promise.reject(new Error('Invalid order status'))
    }

    const now = formatDateTime()
    const order = mockOrders.find((item) => item.id === Number(id))

    if (!order) {
      return wait(null)
    }

    order.status = status
    order.statusHistory.push({ status, time: now })
    order.timeline.push({
      time: now,
      title: `Order status changed to ${status}`,
    })

    mockDispatchBoard.tasks
      .filter((task) => task.orderId === order.id)
      .forEach((task) => {
        task.status = status
        if (['Completed', 'Cancelled'].includes(status)) {
          task.staffConfirmed = status === 'Completed'
          releaseStaff(task.staffId)
        }
      })

    if (status === 'Cancelled') {
      order.paymentStatus = 'Voided'
    }

    assignWaitingTasks()

    return wait(copy(enrichOrder(order)))
  }

  // TODO backend: PATCH /orders/{id}/status
  // Request body: { status: 'Waiting' | 'In Progress' | 'Completed' | 'Cancelled' }
  return http.patch(`/orders/${id}/status`, { status })
}

export const confirmStaffTaskById = (taskId, payload = {}) => {
  if (USE_MOCK) {
    const now = formatDateTime()
    const task = mockDispatchBoard.tasks.find((item) => item.id === Number(taskId))

    if (!task) return wait(null)

    const order = mockOrders.find((item) => item.id === task.orderId)

    if (!order) return wait(null)

    task.staffConfirmed = true

    if (payload.slotCode) {
      task.selectedSlot = payload.slotCode
      task.target = payload.slotCode
      order.slot = payload.slotCode
    }

    if (task.type === 'Parking') {
      task.status = 'Completed'
      order.status = 'Completed'
      occupySlot(task.selectedSlot, order, now)
      releaseStaff(task.staffId)
      order.timeline.push({ time: now, title: `Parking completed at ${task.selectedSlot}` })
      order.statusHistory.push({ status: 'Completed', time: now })
    } else if (task.type === 'Pick Up') {
      task.status = 'In Progress'
      order.status = 'In Progress'
      order.timeline.push({ time: now, title: 'Vehicle delivered. Waiting for customer confirmation.' })
    } else if (task.type === 'Retrieval') {
      task.status = 'Completed'
      order.status = 'Completed'
      releaseStaff(task.staffId)
      order.timeline.push({ time: now, title: 'Retrieval completed. Parking slot unchanged.' })
      order.statusHistory.push({ status: 'Completed', time: now })
    }

    assignWaitingTasks()

    return wait(copy(task))
  }

  // TODO backend: PATCH /staff/tasks/{id}/staff-confirm
  return http.patch(`/staff/tasks/${taskId}/staff-confirm`, payload)
}

export const confirmCustomerPickupByOrderId = (orderId) => {
  if (USE_MOCK) {
    const now = formatDateTime()
    const order = mockOrders.find((item) => item.id === Number(orderId))

    if (!order) return wait(null)

    const tasks = mockDispatchBoard.tasks.filter((item) => item.orderId === order.id)
    tasks.forEach((task) => {
      task.customerConfirmed = true
      task.status = 'Completed'
      releaseStaff(task.staffId)
    })

    order.status = 'Completed'
    order.statusHistory.push({ status: 'Completed', time: now })
    order.timeline.push({ time: now, title: 'Customer confirmed vehicle received' })

    if (order.serviceType === 'Pick Up') {
      releaseSlot(order.slot)
    }

    assignWaitingTasks()

    return wait(copy(enrichOrder(order)))
  }

  // TODO backend: PATCH /customer/orders/{id}/pickup-confirm
  return http.patch(`/customer/orders/${orderId}/pickup-confirm`)
}

export const __orderMockHelpers = {
  sortDispatchTasks,
  assignWaitingTasks,
}
