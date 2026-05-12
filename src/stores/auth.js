import { defineStore } from 'pinia'
import { login as loginApi, logout as logoutApi } from '../api/auth'

const roleHomeMap = {
  admin: '/admin/home',
  customer: '/customer/home',
  vip: '/customer/home',
  staff: '/staff/home',
}

const roleNameMap = {
  admin: 'Administrator',
  customer: 'Customer',
  vip: 'VIP Customer',
  staff: 'Staff',
}

export const useAuthStore = defineStore('auth', {
  state: () => ({
    userInfo: JSON.parse(localStorage.getItem('userInfo') || 'null'),
  }),

  getters: {
    isLoggedIn: (state) => !!state.userInfo,
    userRole: (state) => String(state.userInfo?.role || 'customer').toLowerCase(),
    roleName() {
      return roleNameMap[this.userRole] || 'User'
    },
    homePath() {
      return roleHomeMap[this.userRole] || '/profile'
    },
  },

  actions: {
    async login(loginForm) {
      const { userInfo } = await loginApi(loginForm)

      this.userInfo = userInfo
      localStorage.setItem('userInfo', JSON.stringify(userInfo))
    },

    setUserInfo(userInfo) {
      this.userInfo = userInfo
      localStorage.setItem('userInfo', JSON.stringify(userInfo))
    },

    logout() {
      logoutApi().catch(() => {})

      this.userInfo = null
      localStorage.removeItem('userInfo')
    },
  },
})
