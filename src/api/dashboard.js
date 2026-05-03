import http from './http'
import { mockDashboardSummary } from '../mocks/dashboard'

const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false'

const wait = (data) =>
  new Promise((resolve) => {
    window.setTimeout(() => resolve(data), 200)
  })

const copy = (data) => JSON.parse(JSON.stringify(data))

export const fetchDashboardSummary = () => {
  if (USE_MOCK) {
    return wait(copy(mockDashboardSummary))
  }

  // TODO backend: GET /dashboard/summary
  // Expected response: { kpis, orderStatusOverview, staffStatusOverview, recentOrders }
  return http.get('/dashboard/summary')
}
