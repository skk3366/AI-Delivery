import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { login as loginApi } from '../api/auth'
import { getProfile } from '../api/profile'

export const useMerchantAuthStore = defineStore('merchantAuth', () => {
  const token = ref<string | null>(localStorage.getItem('merchant_token'))
  const merchant = ref<any>(null)

  const isLoggedIn = computed(() => !!token.value)

  async function login(phone: string, password: string) {
    const response: any = await loginApi({ phone, password })
    token.value = response.token
    localStorage.setItem('merchant_token', response.token)
    await loadProfile()
  }

  function logout() {
    token.value = null
    merchant.value = null
    localStorage.removeItem('merchant_token')
  }

  async function loadProfile() {
    const profile = await getProfile()
    merchant.value = profile
  }

  return {
    token,
    merchant,
    isLoggedIn,
    login,
    logout,
    loadProfile
  }
})
