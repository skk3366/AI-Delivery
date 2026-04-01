<template>
  <div class="page order-detail" v-if="order">
    <div class="page-title">订单详情</div>
    <div class="status-banner" :class="order.status">
      {{ STATUS_MAP[order.status] || order.status }}
    </div>
    <div class="section">
      <div class="section-label">订单信息</div>
      <div class="info-row"><span>订单号</span><span>{{ order.orderNo }}</span></div>
      <div class="info-row"><span>下单时间</span><span>{{ formatTime(order.createdAt) }}</span></div>
      <div class="info-row" v-if="order.paidAt"><span>支付时间</span><span>{{ formatTime(order.paidAt) }}</span></div>
    </div>
    <div class="section">
      <div class="section-label">收货地址</div>
      <div class="address-text">{{ order.address?.label }} {{ order.address?.detail }}</div>
      <div class="address-text">{{ order.address?.phone }}</div>
    </div>
    <div class="section">
      <div class="section-label">{{ order.merchant?.name }}</div>
      <div v-for="item in (order.items || [])" :key="item.id" class="detail-item">
        <span>{{ item.dishName }} x{{ item.quantity }}</span>
        <span>¥{{ item.price * item.quantity }}</span>
      </div>
      <div class="detail-total">
        <span>合计</span>
        <span>¥{{ Number(order.totalAmount) + Number(order.deliveryFee) }}</span>
      </div>
    </div>
    <div class="actions">
      <button v-if="order.status === 'pending_payment'" class="btn-primary" @click="handlePay">去支付</button>
      <router-link v-if="order.status === 'completed'" :to="`/review/${order.id}`" class="btn-primary">去评价</router-link>
      <router-link v-if="order.status !== 'pending_payment'" to="/orders" class="btn-back">返回订单列表</router-link>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getOrder } from '../api/order'
import { createPayment, paymentCallback } from '../api/payment'

const route = useRoute()
const router = useRouter()

const STATUS_MAP: Record<string, string> = {
  pending_payment: '待支付', paid: '已支付', accepted: '已接单',
  preparing: '制作中', delivering: '配送中', completed: '已完成', cancelled: '已取消',
}

const order = ref<any>(null)

function formatTime(date: string) {
  return new Date(date).toLocaleString('zh-CN')
}

async function handlePay() {
  try {
    const payment: any = await createPayment(order.value.id)
    await paymentCallback(order.value.id, payment.paymentId)
    order.value = await getOrder(order.value.id)
  } catch (e: any) { alert(e.message) }
}

onMounted(async () => {
  order.value = await getOrder(Number(route.params.id))
})
</script>

<style scoped>
.status-banner {
  padding: 16px; text-align: center; font-size: 18px; font-weight: 600;
  color: white; border-radius: var(--radius); margin-bottom: 16px;
}
.status-banner.pending_payment { background: var(--danger); }
.status-banner.paid, .status-banner.accepted, .status-banner.preparing, .status-banner.delivering { background: var(--primary); }
.status-banner.completed { background: var(--success); }
.status-banner.cancelled { background: #999; }
.section { margin-bottom: 16px; padding: 12px 0; }
.section-label { font-weight: 600; margin-bottom: 8px; }
.info-row { display: flex; justify-content: space-between; padding: 4px 0; font-size: 13px; color: var(--text-secondary); }
.address-text { font-size: 14px; padding: 2px 0; }
.detail-item { display: flex; justify-content: space-between; padding: 4px 0; font-size: 14px; }
.detail-total { display: flex; justify-content: space-between; font-weight: 600; font-size: 16px; margin-top: 8px; padding-top: 8px; border-top: 1px solid var(--border); }
.actions { margin-top: 24px; display: flex; flex-direction: column; gap: 12px; }
.btn-back { display: block; text-align: center; padding: 12px; border-radius: var(--radius); background: var(--bg); color: var(--text); font-size: 15px; }
</style>
