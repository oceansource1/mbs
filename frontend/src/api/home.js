import http from './http'
import {
  __orderMockHelpers,
  confirmCustomerPickupByOrderId,
  confirmStaffTaskById,
  fetchOrderDetail,
} from './orders'
import { mockDispatchBoard } from '../mocks/dispatch'
import { mockOrders } from '../mocks/orders'

const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false'

const wait = (data) =>
  new Promise((resolve) => {
    window.setTimeout(() => resolve(data), 200)
  })

const copy = (data) => JSON.parse(JSON.stringify(data))

const buildSummary = (items, labels) => {
  return labels.map((label) => ({
    label,
    value: items.filter((item) => {
      if (label === 'High Priority') return item.priority === 'High'
      if (label === 'VIP Orders') return item.isVip

      return item.status === label
    }).length,
  }))
}

export const fetchCustomerHome = () => {
  if (USE_MOCK) {
    const rawActiveOrder =
      mockOrders.find((order) => order.status === 'In Progress') ||
      mockOrders.find((order) => order.status === 'Waiting') ||
      null
    const activeOrder = rawActiveOrder ? mockOrders.find((order) => order.id === rawActiveOrder.id) : null

    return fetchOrderDetail(activeOrder?.id).then((detail) =>
      wait(copy({
        summary: buildSummary(mockOrders, ['Waiting', 'In Progress', 'Completed', 'High Priority']),
        activeOrder: detail,
        recentOrders: mockOrders.slice(0, 5),
      })),
    )
  }

  // TODO backend: GET /customer/dashboard
  // Expected response: { summary: SummaryItem[], activeOrder: Order | null, recentOrders: Order[] }
  return http.get('/customer/dashboard')
}

export const fetchStaffHome = () => {
  if (USE_MOCK) {
    const sortedTasks = __orderMockHelpers.sortDispatchTasks(mockDispatchBoard.tasks)

    return wait(copy({
      shift: {
        staffName: 'Jason Ng',
        role: 'Valet Staff',
        shiftTime: '08:00 - 17:00',
        area: 'Zone A',
        status: 'Available',
      },
      summary: buildSummary(sortedTasks, ['Waiting', 'In Progress', 'Completed', 'High Priority']),
      tasks: sortedTasks,
    }))
  }

  // TODO backend: GET /staff/dashboard
  // Expected response: { shift: StaffShift, summary: SummaryItem[], tasks: StaffTask[] }
  return http.get('/staff/dashboard')
}

export const confirmStaffTask = (taskId, payload = {}) => {
  if (USE_MOCK) {
    return confirmStaffTaskById(taskId, payload)
  }

  // TODO backend: PATCH /staff/tasks/{id}/staff-confirm
  // Request body: { slotCode?: string }
  return http.patch(`/staff/tasks/${taskId}/staff-confirm`, payload)
}

export const confirmCustomerPickup = (orderId) => {
  if (USE_MOCK) {
    return confirmCustomerPickupByOrderId(orderId)
  }

  // TODO backend: PATCH /customer/orders/{id}/pickup-confirm
  return http.patch(`/customer/orders/${orderId}/pickup-confirm`)
}
