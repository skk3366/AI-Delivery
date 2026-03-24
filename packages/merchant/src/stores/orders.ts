import { defineStore } from 'pinia'
import { ref } from 'vue'
import { getOrders } from '../api/orders'

export const useMerchantOrdersStore = defineStore('merchantOrders', () => {
  const list = ref<any[]>([])
  const total = ref(0)
  const page = ref(1)
  const limit = ref(10)
  const status = ref<string>('')
  const loading = ref(false)

  async function fetchOrders(statusFilter?: string) {
    loading.value = true
    try {
      const response: any = await getOrders({
        page: page.value,
        limit: limit.value,
        status: statusFilter !== undefined ? statusFilter : status.value
      })
      list.value = response.list || []
      total.value = response.total || 0
    } finally {
      loading.value = false
    }
  }

  function changePage(p: number) {
    page.value = p
    fetchOrders()
  }

  function changeStatus(s: string) {
    status.value = s
    page.value = 1
    fetchOrders()
  }

  function refreshOrders() {
    fetchOrders(status.value)
  }

  return {
    list,
    total,
    page,
    limit,
    status,
    loading,
    fetchOrders,
    changePage,
    changeStatus,
    refreshOrders
  }
})
