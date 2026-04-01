<template>
  <div class="login-page">
    <div class="login-card">
      <h1>商家后台</h1>
      <p class="subtitle">AI-Delivery 商家管理系统</p>

      <form @submit.prevent="handleSubmit">
        <div class="form-group">
          <input
            v-model="phone"
            type="tel"
            placeholder="手机号"
            required
            @input="phone = phone.replace(/\D/g, '')"
          />
        </div>

        <div class="form-group">
          <input
            v-model="password"
            type="password"
            placeholder="密码"
            required
            @input="password = password.replace(/[^a-zA-Z0-9]/g, '')"
          />
        </div>

        <button
          type="submit"
          class="btn-primary"
          :disabled="loading"
        >
          {{ loading ? '登录中...' : '登录' }}
        </button>
      </form>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useMerchantAuthStore } from '../stores/auth'

const router = useRouter()
const authStore = useMerchantAuthStore()

const phone = ref('')
const password = ref('')
const loading = ref(false)

const handleSubmit = async () => {
  loading.value = true
  try {
    await authStore.login(phone.value, password.value)
    router.push('/')
  } catch (error: any) {
    alert(error.message || '登录失败')
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.subtitle {
  color: #666;
  margin-bottom: 2rem;
}

.form-group {
  margin-bottom: 1rem;
}

.form-group input {
  width: 100%;
  padding: 0.75rem;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 1rem;
}

.btn-primary {
  width: 100%;
  padding: 0.75rem;
  background: #4CAF50;
  color: white;
  border: none;
  border-radius: 4px;
  font-size: 1rem;
  cursor: pointer;
  transition: background 0.3s;
}

.btn-primary:hover:not(:disabled) {
  background: #45a049;
}

.btn-primary:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
</style>
