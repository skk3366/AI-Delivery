<template>
  <div class="card">
    <h3>平台设置</h3>
    <form @submit.prevent="saveSettings">
      <div class="form-group">
        <label>平台名称</label>
        <input v-model="settings.platformName" type="text" placeholder="AI-Delivery" />
      </div>
      <div class="form-group">
        <label>默认配送费 (¥)</label>
        <input v-model="settings.defaultDeliveryFee" type="number" step="0.01" />
      </div>
      <div class="form-group">
        <label>默认起送金额 (¥)</label>
        <input v-model="settings.defaultMinOrder" type="number" step="0.01" />
      </div>
      <div class="form-group">
        <label>平台公告</label>
        <textarea v-model="settings.announcement" rows="3" placeholder="系统公告内容..."></textarea>
      </div>
      <button type="submit" class="btn-primary" :disabled="saving">
        {{ saving ? '保存中...' : '保存设置' }}
      </button>
    </form>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { getSettings, updateSettings } from '../api/settings'

const settings = ref<any>({
  platformName: 'AI-Delivery',
  defaultDeliveryFee: 5,
  defaultMinOrder: 20,
  announcement: '',
})
const saving = ref(false)

onMounted(async () => {
  try {
    const data = await getSettings() as any
    if (data) {
      Object.assign(settings.value, data)
    }
  } catch {}
})

async function saveSettings() {
  saving.value = true
  try {
    await updateSettings(settings.value)
    alert('设置已保存')
  } catch (err: any) {
    alert(err.message || '保存失败')
  } finally {
    saving.value = false
  }
}
</script>

<style scoped>
.card { background: white; padding: 1.5rem; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.1); max-width: 600px; }
.card h3 { margin: 0 0 1.5rem; color: #333; }
.form-group { margin-bottom: 1rem; }
.form-group label { display: block; margin-bottom: 0.3rem; font-weight: 500; color: #555; }
.form-group input, .form-group textarea { width: 100%; padding: 0.6rem; border: 1px solid #ddd; border-radius: 4px; font-size: 0.95rem; box-sizing: border-box; }
.btn-primary { padding: 0.6rem 2rem; background: #e67e22; color: white; border: none; border-radius: 4px; cursor: pointer; font-size: 0.95rem; }
.btn-primary:disabled { opacity: 0.6; cursor: not-allowed; }
</style>
