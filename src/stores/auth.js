import { defineStore } from 'pinia'

export const useAuthStore = defineStore('auth', {
  state: () => ({
    token: localStorage.getItem('token') || '',
    userInfo: JSON.parse(localStorage.getItem('userInfo') || 'null'),
  }),

  getters: {
    isLoggedIn: (state) => !!state.token,
  },

  actions: {
    login(loginForm) {
      const fakeToken = 'mbs-demo-token'
      const fakeUser = {
        username: loginForm.username,
        role: 'admin',
      }

      this.token = fakeToken
      this.userInfo = fakeUser

      localStorage.setItem('token', fakeToken)
      localStorage.setItem('userInfo', JSON.stringify(fakeUser))
    },

    logout() {
      this.token = ''
      this.userInfo = null

      localStorage.removeItem('token')
      localStorage.removeItem('userInfo')
    },
  },
})