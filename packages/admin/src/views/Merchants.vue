<template>
  <div>
    <div class="filter-bar">
      <input v-model="keyword" placeholder="搜索商家名称/手机号" class="search-input" @keyup.enter="search" />
      <select v-model="statusFilter" class="filter-select" @change="search">
        <option value="">全部状态</option>
        <option value="open">营业中</option>
        <option value="closed">已关闭</option>
      </select>
      <button class="btn-primary" @click="search">搜索</button>
    </div>

    <div class="card">
      <table v-if="merchants.length">
        <thead><tr><th>ID</th><th>名称</th><th>分类</th><th>手机号</th><th>评分</th><th>订单数</th><th>营收</th><th>状态</th><th>操作</th></tr></thead>
        <tbody>
          <tr v-for="m in merchants" :key="m.id">
            <td>{{ m.id }}</td>
            <td>{{ m.name }}</td>
            <td>{{ m.category }}</td>
            <td>{{ m.phone }}</td>
            <td>{{ Number(m.rating).toFixed(1) }}</td>
            <td>{{ m.orderCount }}</td>
            <td>¥{{ Number(m.revenue).toFixed(2) }}</td>
            <td><span :class="`badge badge-${m.status === 'open' ? 'success' : 'danger'}`">{{ m.status === 'open' ? '营业中' : '已关闭' }}</span></td>
            <td>
              <router-link :to="`/merchants/${m.id}`" class="btn-link">详情</router-link>
              <button class="btn-toggle" @click="toggleStatus(m)">
                {{ m.status === 'open' ? '关闭' : '开启' }}
              </button>
            </td>
          </tr>
        </tbody>
      </table>
      <p v-else class="empty">暂无商家</p>

      <div class="pagination" v-if="total > limit">
        <button :disabled="page <= 1" @click="page--; loadMerchants()">上一页</button>
        <span>第 {{ page }} / {{ Math.ceil(total / limit) }} 页</span>
        <button :disabled="page * limit >= total" @click="page++; loadMerchants()">下一页</button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { getMerchants, updateMerchantStatus } from '../api/merchants'

const merchants = ref<any[]>([])
const keyword = ref('')
const statusFilter = ref('')
const page = ref(1)
const limit = 10
const total = ref(0)

async function loadMerchants() {
  const data: any = await getMerchants({
    page: page.value, limit,
    keyword: keyword.value || undefined,
    status: statusFilter.value || undefined,
  })
  merchants.value = data.list || []
  total.value = data.total || 0
}

function search() {
  page.value = 1
  loadMerchants()
}

async function toggleStatus(m: any) {
  const newStatus = m.status === 'open' ? 'closed' : 'open'
  await updateMerchantStatus(m.id, newStatus)
  loadMerchants()
}

onMounted(loadMerchants)
</script>

<style scoped>
.filter-bar { display: flex; gap: 0.5rem; margin-bottom: 1rem; }
.search-input { padding: 0.5rem 1rem; border: 1px solid #ddd; border-radius: 4px; font-size: 0.95rem; width: 220px; }
.filter-select { padding: 0.5rem; border: 1px solid #ddd; border-radius: 4px; font-size: 0.95rem; }
.btn-primary { padding: 0.5rem 1.5rem; background: #e67e22; color: white; border: none; border-radius: 4px; cursor: pointer; }
.btn-link { color: #e67e22; text-decoration: none; margin-right: 0.5rem; }
.btn-link:hover { text-decoration: underline; }
.btn-toggle { padding: 0.3rem 0.8rem; font-size: 0.85rem; border: 1px solid #ddd; border-radius: 4px; cursor: pointer; background: white; }
.btn-toggle:hover { background: #f5f5f5; }
.card { background: white; padding: 1.5rem; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }
.empty { color: #999; text-align: center; padding: 2rem; }
.pagination { display: flex; justify-content: center; align-items: center; gap: 1rem; margin-top: 1rem; }
.pagination button { padding: 0.4rem 1rem; border: 1px solid #ddd; border-radius: 4px; cursor: pointer; background: white; }
.pagination button:disabled { opacity: 0.5; cursor: not-allowed; }
</style>
