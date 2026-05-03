import http from './http'

const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false'

const wait = (data) =>
  new Promise((resolve) => {
    window.setTimeout(() => resolve(data), 200)
  })

export const login = (payload) => {
  if (USE_MOCK) {
    const role = payload.role || 'admin'

    return wait({
      token: `mbs-demo-token-${role}`,
      userInfo: {
        username: payload.username || role,
        displayName: payload.username || role,
        role,
      },
    })
  }

  // TODO backend: POST /auth/login
  // Expected response: { token: string, userInfo: { username: string, role: string } }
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
