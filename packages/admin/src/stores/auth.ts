import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { login as loginApi } from '../api/auth'

export const useAdminAuthStore = defineStore('adminAuth', () => {
  const token = ref<string | null>(localStorage.getItem('admin_token'))
  const admin = ref<any>(null)

  const isLoggedIn = computed(() => !!token.value)

  async function login(username: string, password: string) {
    const response: any = await loginApi({ username, password })
    token.value = response.token
    admin.value = response.admin
    localStorage.setItem('admin_token', response.token)
  }

  function logout() {
    token.value = null
    admin.value = null
    localStorage.removeItem('admin_token')
  }

  return { token, admin, isLoggedIn, login, logout }
})
