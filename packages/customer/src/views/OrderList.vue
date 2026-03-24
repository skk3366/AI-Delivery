<template>
  <div class="page orders-page">
    <div class="page-title">我的订单</div>
    <div class="tabs">
      <button v-for="tab in tabs" :key="tab.value" class="tab" :class="{ active: activeTab === tab.value }" @click="switchTab(tab.value)">
        {{ tab.label }}
      </button>
    </div>
    <div class="order-list">
      <router-link v-for="order in orders" :key="order.id" :to="`/order/${order.id}`" class="order-card">
        <div class="order-header">
          <span class="merchant-name">{{ order.merchant?.name || '商家' }}</span>
          <span class="status" :class="order.status">{{ STATUS_MAP[order.status] || order.status }}</span>
        </div>
        <div class="order-items">
          <span v-for="item in (order.items || []).slice(0, 3)" :key="item.id" class="order-item">
            {{ item.dishName }} x{{ item.quantity }}
          </span>
          <span v-if="(order.items || []).length > 3" class="more">...</span>
        </div>
        <div class="order-footer">
          <span class="order-total">¥{{ order.totalAmount }}</span>
          <span class="order-time">{{ formatTime(order.createdAt) }}</span>
        </div>
      </router-link>
      <div v-if="orders.length === 0 && !loading" class="empty-state">暂无订单</div>
    </div>
    <TabBar />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, watch } from 'vue'
import { getOrders } from '../api/order'
import TabBar from '../components/TabBar.vue'

const STATUS_MAP: Record<string, string> = {
  pending_payment: '待支付', paid: '已支付', accepted: '已接单',
  preparing: '制作中', delivering: '配送中', completed: '已完成', cancelled: '已取消',
}

const tabs = [
  { label: '全部', value: '' },
  { label: '待支付', value: 'pending_payment' },
  { label: '进行中', value: 'paid' },
  { label: '已完成', value: 'completed' },
]

const activeTab = ref('')
const orders = ref<any[]>([])
const loading = ref(false)

async function loadOrders() {
  loading.value = true
  try {
    const res: any = await getOrders({ page: 1, limit: 50, status: activeTab.value || undefined })
    orders.value = res.list
  } catch (e) { console.error(e) }
  finally { loading.value = false }
}

function switchTab(value: string) {
  activeTab.value = value
}

function formatTime(date: string) {
  return new Date(date).toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
}

watch(activeTab, loadOrders)
onMounted(loadOrders)
</script>

<style scoped>
.orders-page { padding-bottom: 60px; }
.tabs { display: flex; gap: 0; border-bottom: 1px solid var(--border); margin-bottom: 12px; }
.tab {
  flex: 1; padding: 10px 0; font-size: 14px; text-align: center;
  background: transparent; color: var(--text-secondary); border-bottom: 2px solid transparent;
}
.tab.active { color: var(--primary); border-bottom-color: var(--primary); }
.order-card {
  display: block; padding: 14px 0; border-bottom: 1px solid var(--border);
  text-decoration: none; color: inherit;
}
.order-card:active { background: #f9f9f9; }
.order-header { display: flex; justify-content: space-between; margin-bottom: 6px; }
.merchant-name { font-weight: 600; font-size: 15px; }
.status { font-size: 13px; color: var(--text-secondary); }
.status.pending_payment { color: var(--danger); }
.status.completed { color: var(--success); }
.order-items { font-size: 13px; color: var(--text-secondary); margin-bottom: 6px; }
.order-item { margin-right: 8px; }
.more { color: var(--text-secondary); }
.order-footer { display: flex; justify-content: space-between; font-size: 13px; }
.order-total { font-weight: 600; color: var(--primary); }
.order-time { color: var(--text-secondary); }
</style>
