<template>
  <div class="page home-page">
    <div class="search-bar">
      <input v-model="keyword" placeholder="搜索商家" class="search-input" />
    </div>
    <div class="categories">
      <button
        v-for="cat in categories"
        :key="cat"
        class="cat-btn"
        :class="{ active: activeCategory === cat }"
        @click="toggleCategory(cat)"
      >
        {{ CATEGORY_ICONS[cat] || '' }} {{ cat }}
      </button>
    </div>
    <div class="merchant-list">
      <MerchantCard
        v-for="m in merchants"
        :key="m.id"
        :merchant="m"
      />
      <div v-if="loading" class="loading">加载中...</div>
      <div v-else-if="merchants.length === 0" class="empty-state">暂无商家</div>
    </div>
    <TabBar />
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onMounted } from 'vue'
import { getMerchants } from '../api/merchant'
import MerchantCard from '../components/MerchantCard.vue'
import TabBar from '../components/TabBar.vue'

const CATEGORIES = ['快餐', '烧烤', '奶茶', '火锅', '西餐', '日料', '甜点', '其他']
const CATEGORY_ICONS: Record<string, string> = {
  '快餐': '🍔', '烧烤': '🍖', '奶茶': '🧋', '火锅': '🍲',
  '西餐': '🍕', '日料': '🍣', '甜点': '🍰', '其他': '🍽️',
}

const categories = CATEGORIES
const keyword = ref('')
const activeCategory = ref('')
const merchants = ref<any[]>([])
const loading = ref(false)
const page = ref(1)
const hasMore = ref(true)

async function loadMerchants(reset = true) {
  if (loading.value) return
  if (!reset && !hasMore.value) return
  loading.value = true
  if (reset) { page.value = 1; merchants.value = [] }
  try {
    const res: any = await getMerchants({
      page: page.value,
      limit: 20,
      category: activeCategory.value || undefined,
      keyword: keyword.value || undefined,
    })
    merchants.value = reset ? res.list : [...merchants.value, ...res.list]
    hasMore.value = merchants.value.length < res.total
  } catch (e) {
    console.error(e)
  } finally {
    loading.value = false
  }
}

function toggleCategory(cat: string) {
  activeCategory.value = activeCategory.value === cat ? '' : cat
}

watch([keyword, activeCategory], () => loadMerchants())

onMounted(() => loadMerchants())
</script>

<style scoped>
.home-page {
  padding-bottom: 60px;
}

.search-bar {
  padding: 12px 16px;
  position: sticky;
  top: 0;
  background: var(--white);
  z-index: 10;
}

.search-input {
  width: 100%;
  height: 36px;
  background: var(--bg);
  border-radius: 18px;
  padding: 0 16px;
  font-size: 14px;
}

.categories {
  display: flex;
  gap: 8px;
  padding: 0 16px 12px;
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
}

.categories::-webkit-scrollbar {
  display: none;
}

.cat-btn {
  flex-shrink: 0;
  padding: 6px 12px;
  border-radius: 16px;
  font-size: 12px;
  background: var(--bg);
  color: var(--text);
  white-space: nowrap;
}

.cat-btn.active {
  background: var(--primary);
  color: white;
}

.loading {
  text-align: center;
  padding: 20px;
  color: var(--text-secondary);
}
</style>
