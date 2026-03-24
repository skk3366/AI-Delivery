<template>
  <div class="main-body">
    <div class="stat-grid">
      <div class="stat-card">
        <div class="stat-label">今日订单</div>
        <div class="stat-value primary">{{ stats.todayOrders }}</div>
      </div>

      <div class="stat-card">
        <div class="stat-label">今日营收</div>
        <div class="stat-value primary">¥{{ stats.todayRevenue }}</div>
      </div>

      <div class="stat-card">
        <div class="stat-label">待处理订单</div>
        <div class="stat-value warning">{{ stats.pendingOrders }}</div>
      </div>

      <div class="stat-card">
        <div class="stat-label">总订单数</div>
        <div class="stat-value">{{ stats.totalOrders }}</div>
      </div>
    </div>

    <div class="card">
      <div class="card-title">营收趋势</div>
      <div id="revenueChart" style="height: 350px"></div>
    </div>

    <div class="card">
      <div class="card-title">最近订单</div>
      <table class="orders-table">
        <thead>
          <tr>
            <th>订单号</th>
            <th>金额</th>
            <th>状态</th>
            <th>时间</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="order in recentOrders" :key="order.id">
            <td>{{ order.orderNo }}</td>
            <td>¥{{ order.totalAmount }}</td>
            <td>
              <span :class="['badge', `badge-${order.status}`]">
                {{ statusText[order.status] || order.status }}
              </span>
            </td>
            <td>{{ formatDate(order.createdAt) }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import * as echarts from 'echarts'
import { getStats } from '../api/stats'
import { getOrders } from '../api/orders'

const stats = ref({
  todayOrders: 0,
  todayRevenue: 0,
  pendingOrders: 0,
  totalOrders: 0,
  dailyRevenue: [] as { date: string; revenue: number }[]
})

const recentOrders = ref<any[]>([])
let chart: echarts.ECharts | null = null

const statusText: Record<string, string> = {
  pending: '待处理',
  preparing: '准备中',
  delivering: '配送中',
  completed: '已完成',
  cancelled: '已取消'
}

const formatDate = (date: string) => {
  return new Date(date).toLocaleString('zh-CN')
}

const initChart = () => {
  const chartDom = document.getElementById('revenueChart')
  if (!chartDom) return

  chart = echarts.init(chartDom)

  const option = {
    tooltip: {
      trigger: 'axis'
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '3%',
      containLabel: true
    },
    xAxis: {
      type: 'category',
      data: stats.value.dailyRevenue.map(item => item.date)
    },
    yAxis: {
      type: 'value'
    },
    series: [
      {
        name: '营收',
        type: 'line',
        data: stats.value.dailyRevenue.map(item => item.revenue),
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(52, 152, 219, 0.5)' },
            { offset: 1, color: 'rgba(52, 152, 219, 0.1)' }
          ])
        },
        lineStyle: {
          color: '#3498db',
          width: 2
        },
        itemStyle: {
          color: '#3498db'
        }
      }
    ]
  }

  chart.setOption(option)
}

const handleResize = () => {
  chart?.resize()
}

const loadData = async () => {
  try {
    const [statsData, ordersData] = await Promise.all([
      getStats(),
      getOrders({ page: 1, limit: 5 })
    ])

    stats.value = { ...stats.value, ...statsData }
    recentOrders.value = (ordersData as any).list || []
  } catch (error) {
    console.error('Failed to load dashboard data:', error)
  }
}

onMounted(async () => {
  await loadData()
  initChart()
  window.addEventListener('resize', handleResize)
})

onUnmounted(() => {
  chart?.dispose()
  window.removeEventListener('resize', handleResize)
})
</script>

<style scoped>
.stat-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 1.5rem;
  margin-bottom: 2rem;
}

.stat-card {
  background: white;
  border-radius: 8px;
  padding: 1.5rem;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.stat-label {
  color: #666;
  font-size: 0.9rem;
  margin-bottom: 0.5rem;
}

.stat-value {
  font-size: 2rem;
  font-weight: bold;
  color: #333;
}

.stat-value.primary {
  color: #3498db;
}

.stat-value.warning {
  color: #f39c12;
}

.card {
  background: white;
  border-radius: 8px;
  padding: 1.5rem;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  margin-bottom: 2rem;
}

.card-title {
  font-size: 1.25rem;
  font-weight: bold;
  margin-bottom: 1rem;
  color: #333;
}

.orders-table {
  width: 100%;
  border-collapse: collapse;
}

.orders-table th,
.orders-table td {
  padding: 1rem;
  text-align: left;
  border-bottom: 1px solid #eee;
}

.orders-table th {
  background: #f8f9fa;
  font-weight: 600;
  color: #666;
}

.orders-table tr:hover {
  background: #f8f9fa;
}

.status-badge {
  display: inline-block;
  padding: 0.25rem 0.75rem;
  border-radius: 12px;
  font-size: 0.85rem;
  font-weight: 500;
}

.status-badge.pending {
  background: #fff3cd;
  color: #856404;
}

.status-badge.preparing {
  background: #cce5ff;
  color: #004085;
}

.status-badge.delivering {
  background: #d1ecf1;
  color: #0c5460;
}

.status-badge.completed {
  background: #d4edda;
  color: #155724;
}

.status-badge.cancelled {
  background: #f8d7da;
  color: #721c24;
}
</style>
