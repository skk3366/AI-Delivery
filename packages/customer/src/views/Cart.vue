<template>
  <div class="page cart-page">
    <div class="page-title">购物车</div>
    <div v-if="cartStore.items.length === 0" class="empty-state">
      购物车是空的
      <router-link to="/" class="go-shop">去逛逛</router-link>
    </div>
    <div v-else>
      <div class="merchant-name">{{ cartStore.merchantName }}</div>
      <div v-for="item in cartStore.items" :key="item.dishId" class="cart-item">
        <div class="item-info">
          <div class="item-name">{{ item.name }}</div>
          <div class="item-price">¥{{ item.price }}</div>
        </div>
        <div class="item-actions">
          <button class="qty-btn" @click="cartStore.updateQuantity(item.dishId, item.quantity - 1)">-</button>
          <span class="qty">{{ item.quantity }}</span>
          <button class="qty-btn" @click="cartStore.addItem({ id: item.dishId, name: item.name, price: item.price, merchantId: item.merchantId, merchantName: item.merchantName })">+</button>
        </div>
      </div>
      <div class="cart-footer">
        <div class="total">合计: <span class="total-price">¥{{ cartStore.totalPrice }}</span></div>
        <router-link to="/checkout" class="checkout-btn">去结算</router-link>
      </div>
    </div>
    <TabBar />
  </div>
</template>

<script setup lang="ts">
import { useCartStore } from '../stores/cart'
import TabBar from '../components/TabBar.vue'
const cartStore = useCartStore()
</script>

<style scoped>
.cart-page { padding-bottom: 60px; }
.go-shop { color: var(--primary); margin-top: 12px; display: block; }
.merchant-name { font-size: 13px; color: var(--text-secondary); margin-bottom: 8px; }
.cart-item {
  display: flex; justify-content: space-between; align-items: center;
  padding: 14px 0; border-bottom: 1px solid var(--border);
}
.item-name { font-size: 15px; margin-bottom: 4px; }
.item-price { color: var(--primary); font-weight: 600; }
.item-actions { display: flex; align-items: center; gap: 8px; }
.qty-btn {
  width: 28px; height: 28px; border-radius: 50%; background: var(--bg);
  font-size: 16px; display: flex; align-items: center; justify-content: center;
}
.qty { min-width: 20px; text-align: center; }
.cart-footer {
  position: fixed; bottom: 50px; left: 50%; transform: translateX(-50%);
  width: 100%; max-width: 480px; display: flex; align-items: center;
  justify-content: space-between; padding: 12px 16px; background: var(--white);
  border-top: 1px solid var(--border);
}
.total { font-size: 14px; }
.total-price { color: var(--primary); font-size: 18px; font-weight: 600; }
.checkout-btn {
  background: var(--primary); color: white; padding: 10px 24px;
  border-radius: var(--radius); font-size: 15px; text-decoration: none;
}
</style>
