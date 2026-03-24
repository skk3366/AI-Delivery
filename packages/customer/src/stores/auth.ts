import { defineStore } from 'pinia'
import { login as loginApi, sendCode as sendCodeApi } from '../api/auth'
import { getProfile } from '../api/user'

interface User {
  id: number
  phone: string
  nickname: string
  avatar: string
  addresses: any[]
}

export const useAuthStore = defineStore('auth', {
  state: () => ({
    token: localStorage.getItem('token') || '',
    user: null as User | null,
  }),
  getters: {
    isLoggedIn: (state) => !!state.token,
  },
  actions: {
    async sendCode(phone: string) {
      await sendCodeApi(phone)
    },
    async login(phone: string, code: string) {
      const res: any = await loginApi(phone, code)
      this.token = res.token
      this.user = res.user
      localStorage.setItem('token', res.token)
    },
    logout() {
      this.token = ''
      this.user = null
      localStorage.removeItem('token')
    },
    async loadProfile() {
      const res: any = await getProfile()
      this.user = res
    },
  },
})
