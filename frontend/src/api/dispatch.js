import http from './http'
import { __orderMockHelpers } from './orders'
import { mockDispatchBoard } from '../mocks/dispatch'

const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false'

const wait = (data) =>
  new Promise((resolve) => {
    window.setTimeout(() => resolve(data), 200)
  })

const copy = (data) => JSON.parse(JSON.stringify(data))

const buildDispatchSummary = (tasks) => {
  return [
    { label: 'Waiting Tasks', value: tasks.filter((task) => task.status === 'Waiting').length, type: 'warning' },
    { label: 'In Progress', value: tasks.filter((task) => task.status === 'In Progress').length, type: 'primary' },
    { label: 'Completed', value: tasks.filter((task) => task.status === 'Completed').length, type: 'success' },
    { label: 'High Priority', value: tasks.filter((task) => task.priority === 'High').length, type: 'danger' },
  ]
}

export const fetchDispatchBoard = () => {
  if (USE_MOCK) {
    const tasks = __orderMockHelpers.sortDispatchTasks(mockDispatchBoard.tasks)

    return wait(copy({
      ...mockDispatchBoard,
      summary: buildDispatchSummary(tasks),
      tasks,
    }))
  }

  // TODO backend: GET /dispatch/board
  // Expected response: { summary: SummaryItem[], tasks: DispatchTask[], staff: Staff[] }
  return http.get('/dispatch/board')
}
