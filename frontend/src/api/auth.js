import http from './http'

const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false'

const wait = (data) =>
  new Promise((resolve) => {
    window.setTimeout(() => resolve(data), 200)
  })

const roleNameMap = {
  admin: 'Administrator',
  customer: 'Customer',
  vip: 'VIP Customer',
  staff: 'Staff',
}

export const login = (payload) => {
  if (USE_MOCK) {
    const role = payload.role || 'customer'

    return wait({
      userInfo: {
        username: payload.username || role,
        displayName: payload.username || roleNameMap[role],
        role,
      },
    })
  }

  // TODO backend: POST /auth/login
  // Expected response: { userInfo: { username: string, displayName: string, role: string } }
  const { role, ...loginPayload } = payload

  return http.post('/auth/login', loginPayload)
}

export const logout = () => {
  if (USE_MOCK) {
    return wait(null)
  }

  // TODO backend: POST /auth/logout
  return http.post('/auth/logout')
}
