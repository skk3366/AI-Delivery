<template>
  <div>
    <div class="filter-bar">
      <select v-model="statusFilter" class="filter-select" @change="search">
        <option value="">全部状态</option>
        <option value="pending_payment">待支付</option>
        <option value="paid">已支付</option>
        <option value="accepted">已接单</option>
        <option value="preparing">制作中</option>
        <option value="delivering">配送中</option>
        <option value="completed">已完成</option>
        <option value="cancelled">已取消</option>
      </select>
      <input v-model="startDate" type="date" class="filter-input" @change="search" />
      <input v-model="endDate" type="date" class="filter-input" @change="search" />
      <button class="btn-primary" @click="search">搜索</button>
    </div>

    <div class="card">
      <table v-if="orders.length">
        <thead><tr><th>订单号</th><th>商家</th><th>用户</th><th>金额</th><th>配送费</th><th>状态</th><th>时间</th><th>操作</th></tr></thead>
        <tbody>
          <tr v-for="o in orders" :key="o.id">
            <td>{{ o.orderNo }}</td>
            <td>{{ o.merchant?.name }}</td>
            <td>{{ o.user?.phone }}</td>
            <td>¥{{ Number(o.totalAmount).toFixed(2) }}</td>
            <td>¥{{ Number(o.deliveryFee).toFixed(2) }}</td>
            <td><span :class="statusBadge(o.status)">{{ statusText(o.status) }}</span></td>
            <td>{{ formatTime(o.createdAt) }}</td>
            <td><button class="btn-link" @click="viewDetail(o)">详情</button></td>
          </tr>
        </tbody>
      </table>
      <p v-else class="empty">暂无订单</p>

      <div class="pagination" v-if="total > limit">
        <button :disabled="page <= 1" @click="page--; loadOrders()">上一页</button>
        <span>第 {{ page }} / {{ Math.ceil(total / limit) }} 页</span>
        <button :disabled="page * limit >= total" @click="page++; loadOrders()">下一页</button>
      </div>
    </div>

    <!-- Order Detail Modal -->
    <div class="modal-overlay" v-if="detailOrder" @click.self="detailOrder = null">
      <div class="modal">
        <h3>订单详情</h3>
        <div class="detail-section">
          <p><strong>订单号:</strong> {{ detailOrder.orderNo }}</p>
          <p><strong>状态:</strong> {{ statusText(detailOrder.status) }}</p>
          <p><strong>商家:</strong> {{ detailOrder.merchant?.name }}</p>
          <p><strong>用户:</strong> {{ detailOrder.user?.phone }} ({{ detailOrder.user?.nickname }})</p>
          <p><strong>地址:</strong> {{ detailOrder.address?.detail }}</p>
          <p><strong>备注:</strong> {{ detailOrder.remark || '-' }}</p>
        </div>
        <h4>商品列表</h4>
        <table>
          <thead><tr><th>名称</th><th>单价</th><th>数量</th></tr></thead>
          <tbody>
            <tr v-for="item in detailOrder.items" :key="item.id">
              <td>{{ item.name }}</td>
              <td>¥{{ Number(item.price).toFixed(2) }}</td>
              <td>{{ item.quantity }}</td>
            </tr>
          </tbody>
        </table>
        <button class="btn-close" @click="detailOrder = null">关闭</button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { getOrders, getOrderDetail } from '../api/orders'

const orders = ref<any[]>([])
const statusFilter = ref('')
const startDate = ref('')
const endDate = ref('')
const page = ref(1)
const limit = 15
const total = ref(0)
const detailOrder = ref<any>(null)

const statusText: Record<string, string> = {
  pending_payment: '待支付', paid: '已支付', accepted: '已接单',
  preparing: '制作中', delivering: '配送中', completed: '已完成', cancelled: '已取消',
}
const statusBadge = (s: string) => `badge badge-${s === 'completed' ? 'success' : s === 'cancelled' ? 'danger' : 'warning'}`
const formatTime = (t: string) => new Date(t).toLocaleString('zh-CN')

async function loadOrders() {
  const data: any = await getOrders({
    page: page.value, limit,
    status: statusFilter.value || undefined,
    startDate: startDate.value || undefined,
    endDate: endDate.value || undefined,
  })
  orders.value = data.list || []
  total.value = data.total || 0
}

function search() {
  page.value = 1
  loadOrders()
}

async function viewDetail(o: any) {
  detailOrder.value = await getOrderDetail(o.id) as any
}

onMounted(loadOrders)
</script>

<style scoped>
.filter-bar { display: flex; gap: 0.5rem; margin-bottom: 1rem; flex-wrap: wrap; }
.filter-select, .filter-input { padding: 0.5rem; border: 1px solid #ddd; border-radius: 4px; font-size: 0.95rem; }
.btn-primary { padding: 0.5rem 1.5rem; background: #e67e22; color: white; border: none; border-radius: 4px; cursor: pointer; }
.btn-link { color: #e67e22; background: none; border: none; cursor: pointer; font-size: 0.9rem; }
.card { background: white; padding: 1.5rem; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }
.empty { color: #999; text-align: center; padding: 2rem; }
.pagination { display: flex; justify-content: center; align-items: center; gap: 1rem; margin-top: 1rem; }
.pagination button { padding: 0.4rem 1rem; border: 1px solid #ddd; border-radius: 4px; cursor: pointer; background: white; }
.pagination button:disabled { opacity: 0.5; cursor: not-allowed; }
.modal-overlay { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.5); display: flex; justify-content: center; align-items: center; z-index: 100; }
.modal { background: white; padding: 2rem; border-radius: 8px; width: 600px; max-height: 80vh; overflow-y: auto; }
.modal h3 { margin: 0 0 1rem; }
.modal h4 { margin: 1rem 0 0.5rem; }
.detail-section p { margin: 0.3rem 0; }
.btn-close { margin-top: 1rem; padding: 0.5rem 2rem; background: #e67e22; color: white; border: none; border-radius: 4px; cursor: pointer; }
</style>
