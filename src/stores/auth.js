import { defineStore } from 'pinia'
import { login as loginApi, logout as logoutApi } from '../api/auth'

const roleHomeMap = {
  admin: '/admin/home',
  customer: '/customer/home',
  staff: '/staff/home',
}

const roleNameMap = {
  admin: 'Administrator',
  customer: 'Customer',
  staff: 'Staff',
}

export const useAuthStore = defineStore('auth', {
  state: () => ({
    token: localStorage.getItem('token') || '',
    userInfo: JSON.parse(localStorage.getItem('userInfo') || 'null'),
  }),

  getters: {
    isLoggedIn: (state) => !!state.token,
    userRole: (state) => String(state.userInfo?.role || 'admin').toLowerCase(),
    roleName() {
      return roleNameMap[this.userRole] || 'User'
    },
    homePath() {
      return roleHomeMap[this.userRole] || '/profile'
    },
  },

  actions: {
    async login(loginForm) {
      const { token, userInfo } = await loginApi(loginForm)

      this.token = token
      this.userInfo = userInfo

      localStorage.setItem('token', token)
      localStorage.setItem('userInfo', JSON.stringify(userInfo))
    },

    setUserInfo(userInfo) {
      this.userInfo = userInfo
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
