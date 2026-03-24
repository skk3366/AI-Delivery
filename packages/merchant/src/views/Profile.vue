<template>
  <div class="main-body">
    <div class="card">
      <h2>店铺设置</h2>
      <form @submit.prevent="handleSave">
        <div class="form-group">
          <label class="form-label">店铺名称</label>
          <input v-model="form.name" type="text" class="form-input" required />
        </div>

        <div class="form-group">
          <label class="form-label">分类</label>
          <select v-model="form.category" class="form-input" required>
            <option value="快餐">快餐</option>
            <option value="烧烤">烧烤</option>
            <option value="奶茶">奶茶</option>
            <option value="面食">面食</option>
            <option value="火锅">火锅</option>
            <option value="甜品">甜品</option>
            <option value="其他">其他</option>
          </select>
        </div>

        <div class="form-group">
          <label class="form-label">店铺描述</label>
          <textarea v-model="form.description" class="form-textarea" rows="4"></textarea>
        </div>

        <div class="form-group">
          <label class="form-label">地址</label>
          <input v-model="form.address" type="text" class="form-input" required />
        </div>

        <div class="form-group">
          <label class="form-label">联系电话</label>
          <input v-model="form.phone" type="tel" class="form-input" required />
        </div>

        <div class="form-group">
          <label class="form-label">营业开始时间</label>
          <input v-model="form.openTime" type="time" class="form-input" required />
        </div>

        <div class="form-group">
          <label class="form-label">营业结束时间</label>
          <input v-model="form.closeTime" type="time" class="form-input" required />
        </div>

        <div class="form-group">
          <label class="form-label">配送范围（公里）</label>
          <input v-model.number="form.deliveryRange" type="number" class="form-input" required min="0" step="0.1" />
        </div>

        <div class="form-group">
          <label class="form-label">起送金额</label>
          <input v-model.number="form.minOrder" type="number" class="form-input" required min="0" step="0.01" />
        </div>

        <div class="form-group">
          <label class="form-label">配送费</label>
          <input v-model.number="form.deliveryFee" type="number" class="form-input" required min="0" step="0.01" />
        </div>

        <div class="form-group">
          <label class="form-label">营业状态</label>
          <select v-model="form.status" class="form-input" required>
            <option value="open">营业中</option>
            <option value="closed">已打烊</option>
          </select>
        </div>

        <button type="submit" class="btn btn-primary" :disabled="loading">
          {{ loading ? '保存中...' : '保存' }}
        </button>
      </form>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { useMerchantAuthStore } from '../stores/auth'
import { updateProfile } from '../api/profile'

const authStore = useMerchantAuthStore()
const loading = ref(false)

const form = reactive({
  name: '',
  category: '',
  description: '',
  address: '',
  phone: '',
  openTime: '',
  closeTime: '',
  deliveryRange: 0,
  minOrder: 0,
  deliveryFee: 0,
  status: 'open'
})

function initForm() {
  if (authStore.merchant) {
    Object.assign(form, {
      name: authStore.merchant.name || '',
      category: authStore.merchant.category || '',
      description: authStore.merchant.description || '',
      address: authStore.merchant.address || '',
      phone: authStore.merchant.phone || '',
      openTime: authStore.merchant.openTime || '',
      closeTime: authStore.merchant.closeTime || '',
      deliveryRange: authStore.merchant.deliveryRange || 0,
      minOrder: authStore.merchant.minOrder || 0,
      deliveryFee: authStore.merchant.deliveryFee || 0,
      status: authStore.merchant.status || 'open'
    })
  }
}

async function handleSave() {
  try {
    loading.value = true
    await updateProfile(form)
    alert('保存成功')
    // Update authStore with new data
    if (authStore.merchant) {
      Object.assign(authStore.merchant, form)
    }
  } catch (error: any) {
    alert(error.response?.data?.message || '保存失败')
  } finally {
    loading.value = false
  }
}

onMounted(async () => {
  if (!authStore.merchant) {
    await authStore.loadProfile()
  }
  initForm()
})
</script>
