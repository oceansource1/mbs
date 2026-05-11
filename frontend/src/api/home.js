import http from './http'
import { mockCustomerHome, mockStaffHome } from '../mocks/home'

const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false'

const wait = (data) =>
  new Promise((resolve) => {
    window.setTimeout(() => resolve(data), 200)
  })

const copy = (data) => JSON.parse(JSON.stringify(data))

export const fetchCustomerHome = () => {
  if (USE_MOCK) {
    return wait(copy(mockCustomerHome))
  }

  // TODO backend: GET /customer/dashboard
  // Expected response: { summary: SummaryItem[], activeOrder: Order | null, recentOrders: Order[] }
  return http.get('/customer/dashboard')
}

export const fetchStaffHome = () => {
  if (USE_MOCK) {
    return wait(copy(mockStaffHome))
  }

  // TODO backend: GET /staff/dashboard
  // Expected response: { shift: StaffShift, summary: SummaryItem[], tasks: StaffTask[] }
  return http.get('/staff/dashboard')
}
