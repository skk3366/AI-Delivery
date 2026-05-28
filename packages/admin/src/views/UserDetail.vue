<template>
  <div>
    <div class="card" v-if="user">
      <h3>用户信息</h3>
      <div class="info-grid">
        <div><strong>ID:</strong> {{ user.id }}</div>
        <div><strong>手机号:</strong> {{ user.phone }}</div>
        <div><strong>昵称:</strong> {{ user.nickname }}</div>
        <div><strong>注册时间:</strong> {{ formatTime(user.createdAt) }}</div>
      </div>
    </div>

    <div class="card" style="margin-top: 1rem;">
      <h3>最近订单</h3>
      <table v-if="orders.length">
        <thead><tr><th>订单号</th><th>商家</th><th>金额</th><th>状态</th><th>时间</th></tr></thead>
        <tbody>
          <tr v-for="o in orders" :key="o.id">
            <td>{{ o.orderNo }}</td>
            <td>{{ o.merchant?.name }}</td>
            <td>¥{{ Number(o.totalAmount).toFixed(2) }}</td>
            <td>{{ statusText(o.status) }}</td>
            <td>{{ formatTime(o.createdAt) }}</td>
          </tr>
        </tbody>
      </table>
      <p v-else class="empty">暂无订单</p>
    </div>

    <div class="card" style="margin-top: 1rem;">
      <h3>评价记录</h3>
      <table v-if="reviews.length">
        <thead><tr><th>商家</th><th>评分</th><th>内容</th><th>时间</th></tr></thead>
        <tbody>
          <tr v-for="r in reviews" :key="r.id">
            <td>{{ r.merchant?.name }}</td>
            <td>{{ r.rating }} 分</td>
            <td>{{ r.content || '-' }}</td>
            <td>{{ formatTime(r.createdAt) }}</td>
          </tr>
        </tbody>
      </table>
      <p v-else class="empty">暂无评价</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { getUserDetail } from '../api/users'

const route = useRoute()
const user = ref<any>(null)
const orders = ref<any[]>([])
const reviews = ref<any[]>([])

const statusText: Record<string, string> = {
  pending_payment: '待支付', paid: '已支付', accepted: '已接单',
  preparing: '制作中', delivering: '配送中', completed: '已完成', cancelled: '已取消',
}
const formatTime = (t: string) => new Date(t).toLocaleString('zh-CN')

onMounted(async () => {
  const id = Number(route.params.id)
  const data: any = await getUserDetail(id)
  user.value = data.user
  orders.value = data.recentOrders || []
  reviews.value = data.reviews || []
})
</script>

<style scoped>
.card { background: white; padding: 1.5rem; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }
.card h3 { margin: 0 0 1rem; color: #333; }
.info-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 0.5rem; }
.empty { color: #999; text-align: center; padding: 2rem; }
</style>
