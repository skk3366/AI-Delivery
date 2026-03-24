<template>
  <div class="page checkout-page">
    <div class="page-title">确认订单</div>
    <div v-if="!cartStore.merchantId" class="empty-state">购物车为空</div>
    <div v-else>
      <div class="section">
        <div class="section-label">收货地址</div>
        <div v-if="selectedAddress" class="address-card">
          <div class="address-detail">{{ selectedAddress.label }} {{ selectedAddress.detail }}</div>
          <div class="address-phone">{{ selectedAddress.phone }}</div>
        </div>
        <button v-else class="add-address-btn" @click="showAddressForm = true">+ 添加收货地址</button>
      </div>
      <div class="section">
        <div class="section-label">{{ cartStore.merchantName }}</div>
        <div v-for="item in cartStore.items" :key="item.dishId" class="checkout-item">
          <span>{{ item.name }} x{{ item.quantity }}</span>
          <span>¥{{ item.price * item.quantity }}</span>
        </div>
      </div>
      <div class="section">
        <input v-model="remark" placeholder="备注信息（选填）" class="remark-input" />
      </div>
      <div class="section total-section">
        <div class="total-row">
          <span>商品小计</span>
          <span>¥{{ cartStore.totalPrice }}</span>
        </div>
        <div class="total-row">
          <span>配送费</span>
          <span>¥{{ deliveryFee }}</span>
        </div>
        <div class="total-row final">
          <span>合计</span>
          <span>¥{{ cartStore.totalPrice + deliveryFee }}</span>
        </div>
      </div>
      <button class="btn-primary submit-btn" :disabled="!selectedAddress || submitting" @click="handleSubmit">
        {{ submitting ? '提交中...' : '提交订单' }}
      </button>
    </div>
    <AddressForm v-if="showAddressForm" @close="showAddressForm = false" @save="handleSaveAddress" />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useCartStore } from '../stores/cart'
import { useAuthStore } from '../stores/auth'
import { createOrder, getOrder } from '../api/order'
import { createPayment, paymentCallback } from '../api/payment'
import { getMerchants } from '../api/merchant'
import AddressForm from '../components/AddressForm.vue'

const router = useRouter()
const cartStore = useCartStore()
const authStore = useAuthStore()

const remark = ref('')
const submitting = ref(false)
const deliveryFee = ref(0)
const showAddressForm = ref(false)

const selectedAddress = computed(() => {
  const addresses = authStore.user?.addresses || []
  return addresses.find((a: any) => a.isDefault) || addresses[0] || null
})

onMounted(async () => {
  if (cartStore.merchantId) {
    const res: any = await getMerchants()
    const m = res.list.find((m: any) => m.id === cartStore.merchantId)
    if (m) deliveryFee.value = Number(m.deliveryFee)
  }
  if (authStore.isLoggedIn && !authStore.user) {
    await authStore.loadProfile()
  }
})

function handleSaveAddress(addr: any) {
  showAddressForm.value = false
  authStore.loadProfile()
}

async function handleSubmit() {
  if (!selectedAddress.value || submitting.value) return
  submitting.value = true
  try {
    const order: any = await createOrder({
      merchantId: cartStore.merchantId!,
      items: cartStore.items.map(i => ({
        dishId: i.dishId, name: i.name, price: i.price, quantity: i.quantity,
      })),
      address: selectedAddress.value,
      remark: remark.value,
    })
    const payment: any = await createPayment(order.orderId)
    await paymentCallback(order.orderId, payment.paymentId)
    cartStore.clearCart()
    router.replace(`/order/${order.orderId}`)
  } catch (e: any) {
    alert(e.message)
  } finally {
    submitting.value = false
  }
}
</script>

<style scoped>
.checkout-page { padding-bottom: 80px; }
.section { margin-bottom: 16px; background: var(--white); border-radius: var(--radius); padding: 12px 16px; }
.section-label { font-size: 15px; font-weight: 600; margin-bottom: 8px; }
.address-card { padding: 8px 0; }
.address-detail { font-size: 15px; margin-bottom: 4px; }
.address-phone { font-size: 13px; color: var(--text-secondary); }
.add-address-btn {
  width: 100%; padding: 16px; background: var(--bg); border-radius: var(--radius);
  color: var(--text-secondary); font-size: 14px;
}
.checkout-item {
  display: flex; justify-content: space-between; padding: 6px 0; font-size: 14px;
}
.remark-input {
  width: 100%; height: 40px; padding: 0 12px; background: var(--bg);
  border-radius: var(--radius); font-size: 14px;
}
.total-row { display: flex; justify-content: space-between; padding: 4px 0; font-size: 14px; }
.total-row.final { font-weight: 600; font-size: 16px; margin-top: 4px; padding-top: 8px; border-top: 1px solid var(--border); }
.submit-btn { margin-top: 16px; }
</style>
