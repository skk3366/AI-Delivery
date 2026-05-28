<template>
  <div class="login-page">
    <div class="login-card">
      <h1>管理后台</h1>
      <p class="subtitle">AI-Delivery 管理员登录</p>
      <form @submit.prevent="handleSubmit">
        <div class="form-group">
          <input v-model="username" type="text" placeholder="用户名" required />
        </div>
        <div class="form-group">
          <input v-model="password" type="password" placeholder="密码" required />
        </div>
        <button type="submit" class="btn-primary" :disabled="loading">
          {{ loading ? '登录中...' : '登录' }}
        </button>
      </form>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAdminAuthStore } from '../stores/auth'

const router = useRouter()
const authStore = useAdminAuthStore()

const username = ref('')
const password = ref('')
const loading = ref(false)

const handleSubmit = async () => {
  loading.value = true
  try {
    await authStore.login(username.value, password.value)
    router.push('/')
  } catch (error: any) {
    alert(error.message || '登录失败')
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.subtitle { color: #666; margin-bottom: 2rem; }
.form-group { margin-bottom: 1rem; }
.form-group input { width: 100%; padding: 0.75rem; border: 1px solid #ddd; border-radius: 4px; font-size: 1rem; box-sizing: border-box; }
.btn-primary { width: 100%; padding: 0.75rem; background: #e67e22; color: white; border: none; border-radius: 4px; font-size: 1rem; cursor: pointer; transition: background 0.3s; }
.btn-primary:hover:not(:disabled) { background: #d35400; }
.btn-primary:disabled { opacity: 0.6; cursor: not-allowed; }
</style>
