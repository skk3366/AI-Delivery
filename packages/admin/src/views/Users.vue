<template>
  <div>
    <div class="filter-bar">
      <input v-model="keyword" placeholder="搜索手机号/昵称" class="search-input" @keyup.enter="search" />
      <button class="btn-primary" @click="search">搜索</button>
    </div>

    <div class="card">
      <table v-if="users.length">
        <thead><tr><th>ID</th><th>手机号</th><th>昵称</th><th>订单数</th><th>注册时间</th><th>操作</th></tr></thead>
        <tbody>
          <tr v-for="user in users" :key="user.id">
            <td>{{ user.id }}</td>
            <td>{{ user.phone }}</td>
            <td>{{ user.nickname }}</td>
            <td>{{ user.orderCount }}</td>
            <td>{{ formatTime(user.createdAt) }}</td>
            <td><router-link :to="`/users/${user.id}`" class="btn-link">查看详情</router-link></td>
          </tr>
        </tbody>
      </table>
      <p v-else class="empty">暂无用户</p>

      <div class="pagination" v-if="total > limit">
        <button :disabled="page <= 1" @click="page--; loadUsers()">上一页</button>
        <span>第 {{ page }} / {{ Math.ceil(total / limit) }} 页</span>
        <button :disabled="page * limit >= total" @click="page++; loadUsers()">下一页</button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { getUsers } from '../api/users'

const users = ref<any[]>([])
const keyword = ref('')
const page = ref(1)
const limit = 10
const total = ref(0)

const formatTime = (t: string) => new Date(t).toLocaleString('zh-CN')

async function loadUsers() {
  const data: any = await getUsers({ page: page.value, limit, keyword: keyword.value || undefined })
  users.value = data.list || []
  total.value = data.total || 0
}

function search() {
  page.value = 1
  loadUsers()
}

onMounted(loadUsers)
</script>

<style scoped>
.filter-bar { display: flex; gap: 0.5rem; margin-bottom: 1rem; }
.search-input { padding: 0.5rem 1rem; border: 1px solid #ddd; border-radius: 4px; font-size: 0.95rem; width: 250px; }
.btn-primary { padding: 0.5rem 1.5rem; background: #e67e22; color: white; border: none; border-radius: 4px; cursor: pointer; }
.btn-link { color: #e67e22; text-decoration: none; }
.btn-link:hover { text-decoration: underline; }
.card { background: white; padding: 1.5rem; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }
.empty { color: #999; text-align: center; padding: 2rem; }
.pagination { display: flex; justify-content: center; align-items: center; gap: 1rem; margin-top: 1rem; }
.pagination button { padding: 0.4rem 1rem; border: 1px solid #ddd; border-radius: 4px; cursor: pointer; background: white; }
.pagination button:disabled { opacity: 0.5; cursor: not-allowed; }
</style>
