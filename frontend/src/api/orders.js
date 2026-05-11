import http from './http'
import { mockOrders } from '../mocks/orders'

const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false'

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

export const fetchOrders = (params = {}) => {
  if (USE_MOCK) {
    const keyword = (params.keyword || '').trim().toLowerCase()
    const startTime = getTime(params.startDate)
    const endTime = getEndOfDayTime(params.endDate)

    const list = mockOrders.filter((order) => {
      const orderTime = getTime(order.checkInTime)
      const matchKeyword =
        !keyword ||
        order.customerName.toLowerCase().includes(keyword) ||
        order.plateNumber.toLowerCase().includes(keyword) ||
        order.orderNo.toLowerCase().includes(keyword)
      const matchStatus = !params.status || order.status === params.status
      const matchStartDate = !startTime || orderTime >= startTime
      const matchEndDate = !endTime || orderTime <= endTime

      return matchKeyword && matchStatus && matchStartDate && matchEndDate
    })

    const page = Number(params.page || 1)
    const pageSize = Number(params.pageSize || 10)
    const start = (page - 1) * pageSize

    return wait({
      list: copy(list.slice(start, start + pageSize)),
      total: list.length,
    })
  }

  // TODO backend: GET /orders
  // Query params: keyword, status, startDate, endDate, page, pageSize
  // Expected response: { list: Order[], total: number }
  return http.get('/orders', { params })
}

export const fetchOrderDetail = (id) => {
  if (USE_MOCK) {
    const order = mockOrders.find((item) => item.id === Number(id))
    return wait(copy(order || null))
  }

  // TODO backend: GET /orders/{id}
  return http.get(`/orders/${id}`)
}

export const createOrder = (payload) => {
  if (USE_MOCK) {
    const now = new Date()
    const order = {
      id: now.getTime(),
      orderNo: `MBS${now.getTime()}`,
      checkInTime: formatDateTime(now),
      slot: 'Unassigned',
      status: 'Pending Pickup',
      staffName: 'Unassigned',
      paymentStatus: 'Unpaid',
      fee: 0,
      timeline: [
        {
          time: formatDateTime(now),
          title: 'Order created',
        },
      ],
      ...payload,
    }

    mockOrders.unshift(order)

    return wait(copy(order))
  }

  // TODO backend: POST /orders
  return http.post('/orders', payload)
}
