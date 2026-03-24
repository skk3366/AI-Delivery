<template>
  <div class="page review-page">
    <div class="page-title">评价订单</div>
    <div class="rating-section">
      <div class="rating-label">评分</div>
      <StarRating v-model="rating" />
    </div>
    <textarea v-model="content" placeholder="说说你的体验（选填）" class="review-textarea"></textarea>
    <button class="btn-primary" :disabled="rating === 0 || submitting" @click="handleSubmit">
      {{ submitting ? '提交中...' : '提交评价' }}
    </button>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { createReview } from '../api/review'
import { getOrder } from '../api/order'
import StarRating from '../components/StarRating.vue'

const route = useRoute()
const router = useRouter()
const rating = ref(0)
const content = ref('')
const submitting = ref(false)

async function handleSubmit() {
  if (rating.value === 0 || submitting.value) return
  submitting.value = true
  try {
    const order: any = await getOrder(Number(route.params.orderId))
    await createReview({
      orderId: order.id,
      merchantId: order.merchantId,
      rating: rating.value,
      content: content.value,
    })
    router.back()
  } catch (e: any) { alert(e.message) }
  finally { submitting.value = false }
}
</script>

<style scoped>
.rating-section { margin-bottom: 20px; }
.rating-label { font-size: 15px; margin-bottom: 8px; }
.review-textarea {
  width: 100%; height: 120px; padding: 12px; border: 1px solid var(--border);
  border-radius: var(--radius); font-size: 14px; resize: none; margin-bottom: 20px;
}
</style>
