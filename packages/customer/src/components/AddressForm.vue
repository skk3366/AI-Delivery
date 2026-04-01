<template>
  <div class="modal-overlay" @click.self="$emit('close')">
    <div class="modal-content">
      <h3>添加收货地址</h3>
      <input v-model="form.label" placeholder="标签（如：家、公司）" class="form-input" />
      <input v-model="form.detail" placeholder="详细地址" class="form-input" />
      <input v-model="form.phone" placeholder="联系电话" class="form-input" />
      <label class="checkbox-label">
        <input type="checkbox" v-model="form.isDefault" /> 设为默认地址
      </label>
      <div class="modal-actions">
        <button class="cancel-btn" @click="$emit('close')">取消</button>
        <button class="btn-primary save-btn" @click="handleSave">保存</button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { reactive } from 'vue'
import { manageAddress } from '../api/user'

const emit = defineEmits<{ close: [], save: [address: any] }>()

const form = reactive({
  label: '', detail: '', phone: '', isDefault: true,
})

async function handleSave() {
  if (!form.label || !form.detail || !form.phone) { alert('请填写完整'); return }
  try {
    await manageAddress({ action: 'add', address: { ...form, id: Date.now().toString() } })
    emit('save', { ...form })
    emit('close')
  } catch (e: any) {
    alert(e.message || '保存失败')
  }
}
</script>

<style scoped>
.modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.5); display: flex; align-items: flex-end; z-index: 200; }
.modal-content { width: 100%; max-width: 480px; background: white; border-radius: 16px 16px 0 0; padding: 24px 16px; }
.modal-content h3 { margin-bottom: 16px; text-align: center; }
.form-input { width: 100%; height: 44px; padding: 0 12px; border: 1px solid var(--border); border-radius: var(--radius); font-size: 14px; margin-bottom: 12px; }
.checkbox-label { display: flex; align-items: center; gap: 6px; font-size: 14px; margin-bottom: 16px; }
.modal-actions { display: flex; gap: 12px; }
.cancel-btn { flex: 1; height: 44px; background: var(--bg); border-radius: var(--radius); font-size: 15px; }
.save-btn { flex: 1; }
</style>
