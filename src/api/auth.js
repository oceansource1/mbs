import http from './http'

const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false'

const wait = (data) =>
  new Promise((resolve) => {
    window.setTimeout(() => resolve(data), 200)
  })

export const login = (payload) => {
  if (USE_MOCK) {
    return wait({
      token: 'mbs-demo-token',
      userInfo: {
        username: payload.username,
        role: 'admin',
      },
    })
  }

  // TODO backend: POST /auth/login
  // Expected response: { token: string, userInfo: { username: string, role: string } }
  return http.post('/auth/login', payload)
}

export const logout = () => {
  if (USE_MOCK) {
    return wait(null)
  }

  // TODO backend: POST /auth/logout
  return http.post('/auth/logout')
}
