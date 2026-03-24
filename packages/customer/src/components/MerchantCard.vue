<template>
  <router-link :to="`/merchant/${merchant.id}`" class="merchant-card">
    <div class="card-header">
      <span class="category-icon">{{ icon }}</span>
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
  }
}>()

const icon = computed(() => CATEGORY_ICONS[props.merchant.category] || '🍽️')
</script>

<style scoped>
.merchant-card {
  display: block;
  padding: 16px;
  border-bottom: 1px solid var(--border);
}

.merchant-card:active {
  background: #f9f9f9;
}

.card-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 6px;
}

.category-icon {
  font-size: 18px;
}

.name {
  font-size: 16px;
  font-weight: 600;
  flex: 1;
}

.rating {
  color: var(--primary);
  font-size: 13px;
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
