<template>
  <div class="tabbar">
    <router-link to="/" class="tab-item" :class="{ active: route.path === '/' }">
      <span class="tab-icon">{{ route.path === '/' ? '🏠' : '🏠' }}</span>
      <span class="tab-label">首页</span>
    </router-link>
    <router-link to="/orders" class="tab-item" :class="{ active: route.path.startsWith('/order') }">
      <span class="tab-icon">📋</span>
      <span class="tab-label">订单</span>
    </router-link>
    <router-link to="/cart" class="tab-item" :class="{ active: route.path === '/cart' }">
      <span class="tab-icon">🛒</span>
      <span class="tab-label">购物车</span>
      <span v-if="cartCount > 0" class="badge">{{ cartCount }}</span>
    </router-link>
    <router-link to="/profile" class="tab-item" :class="{ active: route.path === '/profile' }">
      <span class="tab-icon">👤</span>
      <span class="tab-label">我的</span>
    </router-link>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useCartStore } from '../stores/cart'

const route = useRoute()
const cartStore = useCartStore()
const cartCount = computed(() => cartStore.totalCount)
</script>

<style scoped>
.tabbar {
  position: fixed;
  bottom: 0;
  left: 50%;
  transform: translateX(-50%);
  width: 100%;
  max-width: 480px;
  display: flex;
  background: var(--white);
  border-top: 1px solid var(--border);
  padding: 6px 0;
  padding-bottom: max(6px, env(safe-area-inset-bottom));
  z-index: 100;
}

.tab-item {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  text-decoration: none;
  color: var(--text-secondary);
  font-size: 10px;
  position: relative;
}

.tab-item.active {
  color: var(--primary);
}

.tab-icon {
  font-size: 20px;
}

.badge {
  position: absolute;
  top: -4px;
  right: 50%;
  margin-right: -18px;
  background: var(--danger);
  color: white;
  font-size: 10px;
  min-width: 16px;
  height: 16px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0 4px;
}
</style>
