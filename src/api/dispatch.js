import http from './http'
import { mockDispatchBoard } from '../mocks/dispatch'

const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false'

const wait = (data) =>
  new Promise((resolve) => {
    window.setTimeout(() => resolve(data), 200)
  })

const copy = (data) => JSON.parse(JSON.stringify(data))

export const fetchDispatchBoard = () => {
  if (USE_MOCK) {
    return wait(copy(mockDispatchBoard))
  }

  // TODO backend: GET /dispatch/board
  // Expected response: { summary: SummaryItem[], tasks: DispatchTask[], staff: Staff[] }
  return http.get('/dispatch/board')
}
