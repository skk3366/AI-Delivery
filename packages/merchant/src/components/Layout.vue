<template>
  <div class="layout">
    <aside class="sidebar">
      <div class="sidebar-logo">AI-Delivery 商家端</div>
      <nav class="sidebar-menu">
        <router-link
          v-for="item in menuItems"
          :key="item.path"
          :to="item.path"
          class="menu-item"
          :class="{ active: route.path.startsWith(item.path) }"
        >
          <span class="menu-icon">{{ item.icon }}</span>
          <span class="menu-name">{{ item.name }}</span>
        </router-link>
      </nav>
    </aside>

    <div class="main-content">
      <header class="header">
        <h1>{{ currentPageTitle }}</h1>
        <div class="header-right">
          <span class="merchant-name">{{ authStore.merchant?.name }}</span>
          <button @click="handleLogout" class="btn-logout">退出登录</button>
        </div>
      </header>

      <main class="main-body">
        <router-view />
      </main>
    </div>

    <div id="notification-area"></div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useMerchantAuthStore } from '../stores/auth'

const route = useRoute()
const router = useRouter()
const authStore = useMerchantAuthStore()

const menuItems = [
  { name: 'Dashboard', path: '/dashboard', icon: '📊' },
  { name: 'Orders', path: '/orders', icon: '📋' },
  { name: 'Dishes', path: '/dishes', icon: '🍜' },
  { name: 'Profile', path: '/profile', icon: '⚙️' }
]

const currentPageTitle = computed(() => {
  const currentItem = menuItems.find(item => route.path.startsWith(item.path))
  return currentItem?.name || '商家后台'
})

const handleLogout = () => {
  authStore.logout()
  router.push('/login')
}
</script>

<style scoped>
.layout {
  display: flex;
  height: 100vh;
}

.sidebar {
  width: 240px;
  background: #2c3e50;
  color: white;
  display: flex;
  flex-direction: column;
}

.sidebar-logo {
  padding: 1.5rem;
  font-size: 1.25rem;
  font-weight: bold;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.sidebar-menu {
  flex: 1;
  padding: 1rem 0;
}

.menu-item {
  display: flex;
  align-items: center;
  padding: 1rem 1.5rem;
  color: rgba(255, 255, 255, 0.7);
  text-decoration: none;
  transition: all 0.3s;
}

.menu-item:hover {
  background: rgba(255, 255, 255, 0.1);
  color: white;
}

.menu-item.active {
  background: #3498db;
  color: white;
}

.menu-icon {
  margin-right: 0.75rem;
  font-size: 1.25rem;
}

.menu-name {
  font-size: 0.95rem;
}

.main-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem 2rem;
  background: white;
  border-bottom: 1px solid #eee;
}

.header h1 {
  margin: 0;
  font-size: 1.5rem;
  color: #333;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.merchant-name {
  color: #666;
  font-size: 0.95rem;
}

.btn-logout {
  padding: 0.5rem 1rem;
  background: #e74c3c;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 0.9rem;
  transition: background 0.3s;
}

.btn-logout:hover {
  background: #c0392b;
}

.main-body {
  flex: 1;
  overflow-y: auto;
  padding: 2rem;
}

#notification-area {
  position: fixed;
  top: 20px;
  right: 20px;
  z-index: 9999;
}
</style>
