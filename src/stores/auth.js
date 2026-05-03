import { defineStore } from 'pinia'
import { login as loginApi, logout as logoutApi } from '../api/auth'

export const useAuthStore = defineStore('auth', {
  state: () => ({
    token: localStorage.getItem('token') || '',
    userInfo: JSON.parse(localStorage.getItem('userInfo') || 'null'),
  }),

  getters: {
    isLoggedIn: (state) => !!state.token,
  },

  actions: {
    async login(loginForm) {
      const { token, userInfo } = await loginApi(loginForm)

      this.token = token
      this.userInfo = userInfo

      localStorage.setItem('token', token)
      localStorage.setItem('userInfo', JSON.stringify(userInfo))
    },

    logout() {
      logoutApi().catch(() => {})

      this.token = ''
      this.userInfo = null

      localStorage.removeItem('token')
      localStorage.removeItem('userInfo')
    },
  },
})
