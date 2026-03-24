<template>
  <div class="login-page">
    <div class="login-header">
      <h1>AI-Delivery</h1>
      <p>外卖点餐，一键搞定</p>
    </div>
    <div class="login-form">
      <div class="input-group">
        <input
          v-model="phone"
          type="tel"
          maxlength="11"
          placeholder="请输入手机号"
          class="input"
        />
        <button
          class="code-btn"
          :disabled="cooldown > 0 || !isValidPhone"
          @click="handleSendCode"
        >
          {{ cooldown > 0 ? `${cooldown}s` : '获取验证码' }}
        </button>
      </div>
      <input
        v-model="code"
        type="text"
        maxlength="6"
        placeholder="请输入验证码"
        class="input"
      />
      <button
        class="btn-primary"
        :disabled="!isValidPhone || !code"
        @click="handleLogin"
      >
        登录
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'

const router = useRouter()
const authStore = useAuthStore()

const phone = ref('')
const code = ref('')
const cooldown = ref(0)

const isValidPhone = computed(() => /^1\d{10}$/.test(phone.value))

async function handleSendCode() {
  if (!isValidPhone.value || cooldown.value > 0) return
  try {
    await authStore.sendCode(phone.value)
    cooldown.value = 60
    const timer = setInterval(() => {
      cooldown.value--
      if (cooldown.value <= 0) clearInterval(timer)
    }, 1000)
  } catch (e: any) {
    alert(e.message)
  }
}

async function handleLogin() {
  if (!isValidPhone.value || !code.value) return
  try {
    await authStore.login(phone.value, code.value)
    router.replace('/')
  } catch (e: any) {
    alert(e.message)
  }
}
</script>

<style scoped>
.login-page {
  min-height: 100vh;
  padding: 0 32px;
  display: flex;
  flex-direction: column;
}

.login-header {
  padding-top: 80px;
  text-align: center;
  margin-bottom: 48px;
}

.login-header h1 {
  font-size: 28px;
  color: var(--primary);
  margin-bottom: 8px;
}

.login-header p {
  color: var(--text-secondary);
  font-size: 14px;
}

.login-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.input-group {
  display: flex;
  gap: 12px;
}

.input {
  flex: 1;
  height: 48px;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 0 16px;
  font-size: 16px;
  background: var(--white);
}

.code-btn {
  width: 110px;
  height: 48px;
  background: var(--primary);
  color: white;
  border-radius: var(--radius);
  font-size: 14px;
  white-space: nowrap;
}

.code-btn:disabled {
  background: #ccc;
}

.btn-primary {
  margin-top: 24px;
}
</style>
