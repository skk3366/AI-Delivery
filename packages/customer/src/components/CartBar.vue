<template>
  <div v-if="cartStore.totalCount > 0" class="cart-bar">
    <router-link to="/cart" class="cart-info">
      <span class="cart-icon">🛒</span>
      <span class="cart-count">{{ cartStore.totalCount }}</span>
      <span class="cart-total">¥{{ cartStore.totalPrice }}</span>
    </router-link>
    <router-link to="/checkout" class="checkout-btn">去结算</router-link>
  </div>
</template>

<script setup lang="ts">
import { useCartStore } from '../stores/cart'
const cartStore = useCartStore()
</script>

<style scoped>
.cart-bar {
  position: fixed;
  bottom: 0;
  left: 50%;
  transform: translateX(-50%);
  width: 100%;
  max-width: 480px;
  display: flex;
  align-items: center;
  background: #333;
  padding: 8px 16px;
  padding-bottom: max(8px, env(safe-area-inset-bottom));
  z-index: 100;
}

.cart-info {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 8px;
  color: white;
  text-decoration: none;
}

.cart-icon {
  font-size: 24px;
}

.cart-count {
  background: var(--primary);
  color: white;
  font-size: 11px;
  min-width: 18px;
  height: 18px;
  border-radius: 9px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.cart-total {
  font-size: 18px;
  font-weight: 600;
}

.checkout-btn {
  background: var(--primary);
  color: white;
  padding: 8px 20px;
  border-radius: var(--radius);
  font-size: 15px;
  font-weight: 600;
  text-decoration: none;
}
</style>
