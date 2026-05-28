<template>
  <div v-if="data">
    <div class="card">
      <h3>商家信息</h3>
      <div class="info-grid">
        <div><strong>名称:</strong> {{ data.merchant.name }}</div>
        <div><strong>分类:</strong> {{ data.merchant.category }}</div>
        <div><strong>描述:</strong> {{ data.merchant.description || '-' }}</div>
        <div><strong>地址:</strong> {{ data.merchant.address || '-' }}</div>
        <div><strong>手机号:</strong> {{ data.merchant.phone }}</div>
        <div><strong>营业时间:</strong> {{ data.merchant.openTime }} - {{ data.merchant.closeTime }}</div>
        <div><strong>评分:</strong> {{ Number(data.merchant.rating).toFixed(1) }}</div>
        <div><strong>状态:</strong> {{ data.merchant.status }}</div>
        <div><strong>配送范围:</strong> {{ data.merchant.deliveryRange }} km</div>
        <div><strong>起送金额:</strong> ¥{{ Number(data.merchant.minOrder).toFixed(2) }}</div>
        <div><strong>配送费:</strong> ¥{{ Number(data.merchant.deliveryFee).toFixed(2) }}</div>
      </div>
      <div style="margin-top: 1rem;">
        <button class="btn-toggle" @click="toggleStatus">
          {{ data.merchant.status === 'open' ? '关闭商家' : '开启商家' }}
        </button>
      </div>
    </div>

    <div class="stat-row">
      <div class="stat-card"><div class="stat-value">{{ data.stats.totalOrders }}</div><div class="stat-label">总订单</div></div>
      <div class="stat-card"><div class="stat-value">¥{{ Number(data.stats.totalRevenue).toFixed(2) }}</div><div class="stat-label">总营收</div></div>
      <div class="stat-card"><div class="stat-value">{{ Number(data.stats.avgRating).toFixed(1) }}</div><div class="stat-label">平均评分</div></div>
    </div>

    <div class="card" style="margin-top: 1rem;">
      <h3>菜品列表</h3>
      <div v-for="cat in data.merchant.categories" :key="cat.id" style="margin-bottom: 1rem;">
        <h4>{{ cat.name }}</h4>
        <table>
          <thead><tr><th>名称</th><th>价格</th><th>库存</th><th>状态</th></tr></thead>
          <tbody>
            <tr v-for="dish in cat.dishes" :key="dish.id">
              <td>{{ dish.name }}</td>
              <td>¥{{ Number(dish.price).toFixed(2) }}</td>
              <td>{{ dish.stock === -1 ? '不限' : dish.stock }}</td>
              <td>{{ dish.status === 'on' ? '上架' : '下架' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div class="card" style="margin-top: 1rem;">
      <h3>最近订单</h3>
      <table v-if="data.recentOrders.length">
        <thead><tr><th>订单号</th><th>用户</th><th>金额</th><th>状态</th><th>时间</th></tr></thead>
        <tbody>
          <tr v-for="o in data.recentOrders" :key="o.id">
            <td>{{ o.orderNo }}</td>
            <td>{{ o.user?.phone }}</td>
            <td>¥{{ Number(o.totalAmount).toFixed(2) }}</td>
            <td>{{ o.status }}</td>
            <td>{{ new Date(o.createdAt).toLocaleString('zh-CN') }}</td>
          </tr>
        </tbody>
      </table>
      <p v-else class="empty">暂无订单</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { getMerchantDetail, updateMerchantStatus } from '../api/merchants'

const route = useRoute()
const data = ref<any>(null)

async function load() {
  data.value = await getMerchantDetail(Number(route.params.id)) as any
}

async function toggleStatus() {
  const newStatus = data.value.merchant.status === 'open' ? 'closed' : 'open'
  await updateMerchantStatus(data.value.merchant.id, newStatus)
  load()
}

onMounted(load)
</script>

<style scoped>
.card { background: white; padding: 1.5rem; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }
.card h3 { margin: 0 0 1rem; color: #333; }
.card h4 { margin: 0.5rem 0; color: #555; }
.info-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 0.5rem; }
.stat-row { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1rem; margin-top: 1rem; }
.stat-card { background: white; padding: 1.5rem; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.1); text-align: center; }
.stat-value { font-size: 1.5rem; font-weight: bold; color: #333; }
.stat-label { color: #999; margin-top: 0.25rem; }
.btn-toggle { padding: 0.5rem 1.5rem; border: 1px solid #ddd; border-radius: 4px; cursor: pointer; background: white; }
.btn-toggle:hover { background: #f5f5f5; }
.empty { color: #999; text-align: center; padding: 2rem; }
</style>
