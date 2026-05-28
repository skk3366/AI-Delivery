<template>
  <div>
    <div class="stat-grid">
      <div class="stat-card"><div class="stat-value">{{ overview.totalUsers || 0 }}</div><div class="stat-label">总用户数</div></div>
      <div class="stat-card"><div class="stat-value">{{ overview.totalMerchants || 0 }}</div><div class="stat-label">总商家数</div></div>
      <div class="stat-card"><div class="stat-value">{{ overview.totalOrders || 0 }}</div><div class="stat-label">总订单数</div></div>
      <div class="stat-card"><div class="stat-value">¥{{ Number(overview.totalRevenue || 0).toFixed(2) }}</div><div class="stat-label">总营收</div></div>
      <div class="stat-card"><div class="stat-value">{{ overview.todayUsers || 0 }}</div><div class="stat-label">今日新增用户</div></div>
      <div class="stat-card"><div class="stat-value">¥{{ Number(overview.todayRevenue || 0).toFixed(2) }}</div><div class="stat-label">今日营收</div></div>
    </div>

    <div class="charts-row">
      <div class="chart-card"><h3>近7天趋势</h3><div ref="trendChartRef" style="height: 300px"></div></div>
      <div class="chart-card"><h3>商家营收排行</h3><div ref="topChartRef" style="height: 300px"></div></div>
    </div>

    <div class="card">
      <h3>最近订单</h3>
      <table v-if="recentOrders.length">
        <thead><tr><th>订单号</th><th>商家</th><th>用户</th><th>金额</th><th>状态</th><th>时间</th></tr></thead>
        <tbody>
          <tr v-for="order in recentOrders" :key="order.id">
            <td>{{ order.orderNo }}</td>
            <td>{{ order.merchant?.name }}</td>
            <td>{{ order.user?.phone || order.user?.nickname }}</td>
            <td>¥{{ Number(order.totalAmount).toFixed(2) }}</td>
            <td><span :class="statusBadge(order.status)">{{ statusText(order.status) }}</span></td>
            <td>{{ formatTime(order.createdAt) }}</td>
          </tr>
        </tbody>
      </table>
      <p v-else class="empty">暂无订单</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import * as echarts from 'echarts'
import { getOverview, getTrend, getTopMerchants } from '../api/stats'
import { getOrders } from '../api/orders'

const overview = ref<any>({})
const recentOrders = ref<any[]>([])
const trendChartRef = ref<HTMLElement>()
const topChartRef = ref<HTMLElement>()

const statusText: Record<string, string> = {
  pending_payment: '待支付', paid: '已支付', accepted: '已接单',
  preparing: '制作中', delivering: '配送中', completed: '已完成', cancelled: '已取消',
}
const statusBadge = (s: string) => `badge badge-${s === 'completed' ? 'success' : s === 'cancelled' ? 'danger' : 'warning'}`

const formatTime = (t: string) => new Date(t).toLocaleString('zh-CN')

onMounted(async () => {
  try {
    const [ov, trend, top, orders] = await Promise.all([
      getOverview(), getTrend({ period: '7' }), getTopMerchants({ limit: 10 }), getOrders({ limit: 10 }),
    ])
    overview.value = ov
    recentOrders.value = orders.list || []

    // Trend chart
    if (trendChartRef.value) {
      const chart = echarts.init(trendChartRef.value)
      chart.setOption({
        tooltip: { trigger: 'axis' },
        legend: { data: ['订单数', '营收'] },
        xAxis: { type: 'category', data: trend.map((r: any) => r.date) },
        yAxis: [
          { type: 'value', name: '订单数' },
          { type: 'value', name: '营收(¥)' },
        ],
        series: [
          { name: '订单数', type: 'bar', data: trend.map((r: any) => r.orderCount) },
          { name: '营收', type: 'line', yAxisIndex: 1, data: trend.map((r: any) => r.revenue) },
        ],
      })
    }

    // Top merchants chart
    if (topChartRef.value) {
      const chart = echarts.init(topChartRef.value)
      chart.setOption({
        tooltip: { trigger: 'axis' },
        xAxis: { type: 'value', name: '营收(¥)' },
        yAxis: { type: 'category', data: top.map((r: any) => r.merchant?.name).reverse() },
        series: [{ type: 'bar', data: top.map((r: any) => r.revenue).reverse() }],
      })
    }
  } catch (err) {
    console.error('Dashboard load error:', err)
  }
})
</script>

<style scoped>
.stat-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1rem; margin-bottom: 1.5rem; }
.stat-card { background: white; padding: 1.5rem; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }
.stat-value { font-size: 1.75rem; font-weight: bold; color: #333; }
.stat-label { color: #999; margin-top: 0.25rem; font-size: 0.9rem; }
.charts-row { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-bottom: 1.5rem; }
.chart-card { background: white; padding: 1.5rem; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }
.chart-card h3 { margin: 0 0 1rem; color: #333; }
.card { background: white; padding: 1.5rem; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }
.card h3 { margin: 0 0 1rem; color: #333; }
.empty { color: #999; text-align: center; padding: 2rem; }
</style>
