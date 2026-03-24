<template>
  <div class="merchant-detail" v-if="merchant">
    <div class="merchant-header">
      <button class="back-btn" @click="$router.back()">←</button>
      <div class="header-info">
        <h2>{{ merchant.name }}</h2>
        <div class="header-meta">
          <span>★ {{ merchant.rating }}</span>
          <span>¥{{ merchant.deliveryFee }}配送</span>
          <span>¥{{ merchant.minOrder }}起送</span>
        </div>
      </div>
    </div>
    <div class="menu-layout">
      <div class="category-sidebar">
        <button
          v-for="(cat, idx) in menu"
          :key="cat.id"
          class="cat-item"
          :class="{ active: activeCatIdx === idx }"
          @click="scrollToCategory(idx)"
        >
          {{ cat.name }}
        </button>
      </div>
      <div class="dish-list" ref="dishListRef">
        <div v-for="(cat, idx) in menu" :key="cat.id" :ref="el => setCatRef(el, idx)" class="cat-section">
          <h3 class="cat-title">{{ cat.name }}</h3>
          <DishItem
            v-for="dish in cat.dishes"
            :key="dish.id"
            :dish="dish"
            :quantity="getQuantity(dish.id)"
            @update="(delta) => handleUpdateDish(dish, delta)"
          />
        </div>
      </div>
    </div>
    <CartBar />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { getMerchant, getMenu } from '../api/merchant'
import { useCartStore } from '../stores/cart'
import DishItem from '../components/DishItem.vue'
import CartBar from '../components/CartBar.vue'

const route = useRoute()
const cartStore = useCartStore()

const merchant = ref<any>(null)
const menu = ref<any[]>([])
const activeCatIdx = ref(0)
const dishListRef = ref<HTMLElement | null>(null)
const catRefs: (HTMLElement | null)[] = []

function setCatRef(el: any, idx: number) {
  catRefs[idx] = el as HTMLElement | null
}

function getQuantity(dishId: number) {
  return cartStore.items.find(i => i.dishId === dishId)?.quantity || 0
}

function handleUpdateDish(dish: any, delta: number) {
  if (delta > 0) {
    cartStore.addItem({
      id: dish.id,
      name: dish.name,
      price: dish.price,
      merchantId: merchant.value.id,
      merchantName: merchant.value.name,
    })
  } else {
    const item = cartStore.items.find(i => i.dishId === dish.id)
    if (item && item.quantity <= 1) {
      cartStore.removeItem(dish.id)
    } else {
      cartStore.updateQuantity(dish.id, getQuantity(dish.id) - 1)
    }
  }
}

function scrollToCategory(idx: number) {
  activeCatIdx.value = idx
  catRefs[idx]?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

onMounted(async () => {
  const id = Number(route.params.id)
  merchant.value = await getMerchant(id)
  menu.value = await getMenu(id) as unknown as any[]
})
</script>

<style scoped>
.merchant-header {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  border-bottom: 1px solid var(--border);
  position: sticky;
  top: 0;
  background: var(--white);
  z-index: 10;
}

.back-btn {
  width: 32px;
  height: 32px;
  font-size: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--bg);
  border-radius: 50%;
}

.header-info h2 {
  font-size: 18px;
  margin-bottom: 2px;
}

.header-meta {
  display: flex;
  gap: 8px;
  font-size: 12px;
  color: var(--text-secondary);
}

.menu-layout {
  display: flex;
  height: calc(100vh - 60px);
}

.category-sidebar {
  width: 80px;
  flex-shrink: 0;
  background: var(--bg);
  overflow-y: auto;
}

.cat-item {
  display: block;
  width: 100%;
  padding: 12px 8px;
  font-size: 13px;
  text-align: center;
  background: transparent;
  color: var(--text);
  border-left: 3px solid transparent;
}

.cat-item.active {
  background: var(--white);
  color: var(--primary);
  border-left-color: var(--primary);
  font-weight: 600;
}

.dish-list {
  flex: 1;
  overflow-y: auto;
  padding: 0 16px;
  padding-bottom: 60px;
}

.cat-title {
  font-size: 15px;
  font-weight: 600;
  padding: 12px 0 4px;
  position: sticky;
  top: 0;
  background: var(--white);
}

.cat-section {
  padding-bottom: 0;
}
</style>
