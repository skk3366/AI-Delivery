<template>
  <router-link :to="`/merchant/${merchant.id}`" class="merchant-card">
    <div class="card-cover">
      <img v-if="merchant.image" :src="merchant.image" :alt="merchant.name" class="cover-img" />
      <div v-else class="cover-placeholder">{{ icon }}</div>
    </div>
    <div class="card-body">
      <div class="card-header">
        <span class="name">{{ merchant.name }}</span>
        <span class="rating">★ {{ merchant.rating }}</span>
      </div>
      <div class="card-info">
        <span>{{ merchant.category }}</span>
        <span class="dot">·</span>
        <span>¥{{ merchant.deliveryFee }}配送</span>
        <span class="dot">·</span>
        <span>¥{{ merchant.minOrder }}起送</span>
      </div>
    </div>
  </router-link>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const CATEGORY_ICONS: Record<string, string> = {
  '快餐': '🍔', '烧烤': '🍖', '奶茶': '🧋', '火锅': '🍲',
  '西餐': '🍕', '日料': '🍣', '甜点': '🍰', '其他': '🍽️',
}

const props = defineProps<{
  merchant: {
    id: number
    name: string
    category: string
    rating: number
    deliveryFee: number
    minOrder: number
    image?: string
  }
}>()

const icon = computed(() => CATEGORY_ICONS[props.merchant.category] || '🍽️')
</script>

<style scoped>
.merchant-card {
  display: flex;
  gap: 12px;
  padding: 16px;
  border-bottom: 1px solid var(--border);
}

.merchant-card:active {
  background: #f9f9f9;
}

.card-cover {
  width: 80px;
  height: 80px;
  border-radius: 8px;
  overflow: hidden;
  flex-shrink: 0;
}

.cover-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.cover-placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--bg);
  font-size: 32px;
}

.card-body {
  flex: 1;
  min-width: 0;
}

.card-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 6px;
}

.name {
  font-size: 16px;
  font-weight: 600;
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.rating {
  color: var(--primary);
  font-size: 13px;
  flex-shrink: 0;
}

.card-info {
  display: flex;
  align-items: center;
  gap: 4px;
  color: var(--text-secondary);
  font-size: 12px;
}

.dot {
  margin: 0 2px;
}
</style>
