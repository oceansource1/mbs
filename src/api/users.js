import http from './http'
import { mockUsers } from '../mocks/users'

const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false'

const wait = (data) =>
  new Promise((resolve) => {
    window.setTimeout(() => resolve(data), 200)
  })

const copy = (data) => JSON.parse(JSON.stringify(data))

const getStoredUser = () => JSON.parse(localStorage.getItem('userInfo') || 'null')

export const fetchCurrentUser = () => {
  if (USE_MOCK) {
    const storedUser = getStoredUser()
    const role = storedUser?.role || 'admin'

    return wait({
      ...copy(mockUsers[role] || mockUsers.admin),
      ...storedUser,
    })
  }

  // TODO backend: GET /users/me
  // Expected response: current login user profile and role information.
  return http.get('/users/me')
}

export const updateCurrentUser = (payload) => {
  if (USE_MOCK) {
    const storedUser = getStoredUser()
    const role = storedUser?.role || payload.role || 'admin'
    const updatedUser = {
      ...copy(mockUsers[role] || mockUsers.admin),
      ...storedUser,
      ...payload,
      role,
    }

    return wait(updatedUser)
  }

  // TODO backend: PUT /users/me
  // Request body: editable profile fields such as displayName, phone, email.
  return http.put('/users/me', payload)
}
