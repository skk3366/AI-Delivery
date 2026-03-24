<template>
  <div class="page profile-page">
    <div class="page-title">个人中心</div>
    <div class="user-card">
      <div class="avatar">{{ authStore.user?.nickname?.[0] || '👤' }}</div>
      <div class="user-info">
        <div class="nickname">{{ authStore.user?.nickname || '用户' }}</div>
        <div class="phone">{{ authStore.user?.phone }}</div>
      </div>
    </div>
    <div class="section">
      <div class="section-label">收货地址</div>
      <div v-for="addr in addresses" :key="addr.id" class="address-item">
        <div>
          <span class="addr-label">{{ addr.label }}</span>
          <span v-if="addr.isDefault" class="default-tag">默认</span>
        </div>
        <div class="addr-detail">{{ addr.detail }}</div>
        <div class="addr-phone">{{ addr.phone }}</div>
        <button class="delete-btn" @click="handleDeleteAddress(addr.id)">删除</button>
      </div>
      <button class="add-btn" @click="showAddressForm = true">+ 添加地址</button>
    </div>
    <button class="logout-btn" @click="handleLogout">退出登录</button>
    <TabBar />
    <AddressForm v-if="showAddressForm" @close="showAddressForm = false" @save="handleSaveAddress" />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { manageAddress } from '../api/user'
import TabBar from '../components/TabBar.vue'
import AddressForm from '../components/AddressForm.vue'

const router = useRouter()
const authStore = useAuthStore()
const showAddressForm = ref(false)

const addresses = computed(() => authStore.user?.addresses || [])

onMounted(() => {
  if (authStore.isLoggedIn) authStore.loadProfile()
})

function handleSaveAddress() {
  showAddressForm.value = false
  authStore.loadProfile()
}

async function handleDeleteAddress(id: string) {
  await manageAddress({ action: 'delete', address: { id } })
  authStore.loadProfile()
}

function handleLogout() {
  authStore.logout()
  router.replace('/login')
}
</script>

<style scoped>
.profile-page { padding-bottom: 60px; }
.user-card { display: flex; align-items: center; gap: 12px; padding: 16px 0; margin-bottom: 16px; }
.avatar { width: 48px; height: 48px; border-radius: 50%; background: var(--primary); color: white; display: flex; align-items: center; justify-content: center; font-size: 20px; }
.nickname { font-size: 16px; font-weight: 600; }
.phone { font-size: 13px; color: var(--text-secondary); }
.section { margin-bottom: 16px; }
.section-label { font-weight: 600; margin-bottom: 8px; }
.address-item { padding: 10px 0; border-bottom: 1px solid var(--border); position: relative; }
.addr-label { font-weight: 500; margin-right: 8px; }
.default-tag { background: var(--primary); color: white; font-size: 11px; padding: 1px 6px; border-radius: 4px; }
.addr-detail { font-size: 13px; margin-top: 4px; }
.addr-phone { font-size: 12px; color: var(--text-secondary); margin-top: 2px; }
.delete-btn { position: absolute; right: 0; top: 10px; color: var(--danger); font-size: 13px; background: none; }
.add-btn { width: 100%; padding: 12px; background: var(--bg); border-radius: var(--radius); color: var(--text-secondary); font-size: 14px; margin-top: 8px; }
.logout-btn { margin-top: 32px; padding: 12px; background: transparent; border: 1px solid var(--danger); color: var(--danger); border-radius: var(--radius); font-size: 15px; }
</style>
