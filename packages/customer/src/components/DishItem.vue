<template>
  <div class="dish-item">
    <div v-if="dish.image" class="dish-img-wrap">
      <img :src="dish.image" :alt="dish.name" class="dish-img" />
    </div>
    <div class="dish-info">
      <div class="dish-name">{{ dish.name }}</div>
      <div class="dish-desc">{{ dish.description }}</div>
      <div class="dish-price">¥{{ dish.price }}</div>
    </div>
    <div class="dish-actions">
      <button v-if="quantity > 0" class="qty-btn minus" @click="$emit('update', -1)">-</button>
      <span v-if="quantity > 0" class="qty">{{ quantity }}</span>
      <button class="qty-btn plus" @click="$emit('update', 1)">+</button>
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  dish: { id: number; name: string; description: string; price: number; image?: string }
  quantity: number
}>()

defineEmits<{
  update: [delta: number]
}>()
</script>

<style scoped>
.dish-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 0;
  border-bottom: 1px solid var(--border);
}

.dish-img-wrap {
  width: 72px;
  height: 72px;
  border-radius: 8px;
  overflow: hidden;
  flex-shrink: 0;
  margin-right: 12px;
}

.dish-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.dish-info {
  flex: 1;
  min-width: 0;
}

.dish-name {
  font-size: 15px;
  font-weight: 500;
  margin-bottom: 4px;
}

.dish-desc {
  font-size: 12px;
  color: var(--text-secondary);
  margin-bottom: 4px;
}

.dish-price {
  color: var(--primary);
  font-size: 15px;
  font-weight: 600;
}

.dish-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.qty-btn {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
  background: var(--primary);
  color: white;
}

.qty-btn.minus {
  background: var(--bg);
  color: var(--text);
}

.qty {
  font-size: 14px;
  min-width: 20px;
  text-align: center;
}
</style>
