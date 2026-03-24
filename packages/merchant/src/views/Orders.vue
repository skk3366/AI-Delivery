<template>
  <div class="main-body">
    <div class="status-tabs">
      <button
        v-for="tab in statusTabs"
        :key="tab.value"
        :class="['btn', store.status === tab.value ? 'btn-primary' : 'btn-outline']"
        @click="store.changeStatus(tab.value)"
      >
        {{ tab.label }}
      </button>
    </div>

    <div class="table-wrapper card">
      <table>
        <thead>
          <tr>
            <th>订单号</th>
            <th>商品</th>
            <th>金额</th>
            <th>状态</th>
            <th>下单时间</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="order in store.list" :key="order.id">
            <td>{{ order.orderNo }}</td>
            <td>{{ (order.items || []).map((i: any) => i.name).join(', ') }}</td>
            <td>¥{{ order.totalAmount }}</td>
            <td>
              <span :class="['badge', `badge-${order.status}`]">
                {{ statusText[order.status] || order.status }}
              </span>
            </td>
            <td>{{ new Date(order.createdAt).toLocaleString() }}</td>
            <td>
              <button v-if="order.status === 'paid'" class="btn btn-sm btn-success" @click="handleUpdate(order.id, 'accepted')">接单</button>
              <button v-if="order.status === 'accepted'" class="btn btn-sm btn-primary" @click="handleUpdate(order.id, 'preparing')">开始制作</button>
              <button v-if="order.status === 'preparing'" class="btn btn-sm btn-primary" @click="handleUpdate(order.id, 'delivering')">开始配送</button>
              <button v-if="order.status === 'delivering'" class="btn btn-sm btn-success" @click="handleUpdate(order.id, 'completed')">完成</button>
            </td>
          </tr>
          <tr v-if="store.list.length === 0">
            <td colspan="6" style="text-align:center;color:var(--text-secondary);padding:40px;">暂无订单</td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-if="totalPages > 1" class="pagination">
      <button :disabled="store.page <= 1" @click="store.changePage(store.page - 1)">&lt;</button>
      <button v-for="p in totalPages" :key="p" :class="{ active: store.page === p }" @click="store.changePage(p)">{{ p }}</button>
      <button :disabled="store.page >= totalPages" @click="store.changePage(store.page + 1)">&gt;</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useMerchantOrdersStore } from '../stores/orders'
import { updateOrderStatus } from '../api/orders'

const store = useMerchantOrdersStore()

const statusTabs = [
  { label: '全部', value: '' },
  { label: '待接单', value: 'paid' },
  { label: '制作中', value: 'accepted' },
  { label: '配送中', value: 'delivering' },
  { label: '已完成', value: 'completed' },
  { label: '已取消', value: 'cancelled' },
]

const statusText: Record<string, string> = {
  pending_payment: '待支付',
  paid: '待接单',
  accepted: '已接单',
  preparing: '制作中',
  delivering: '配送中',
  completed: '已完成',
  cancelled: '已取消',
}

const totalPages = computed(() => Math.ceil(store.total / store.limit))

const handleUpdate = async (orderId: number, status: string) => {
  try {
    await updateOrderStatus(orderId, status)
    store.refreshOrders()
  } catch (e: any) {
    alert(e.message || '操作失败')
  }
}

onMounted(() => {
  store.fetchOrders()
})
</script>

<style scoped>
.status-tabs {
  display: flex;
  gap: 8px;
  margin-bottom: 16px;
}
</style>
