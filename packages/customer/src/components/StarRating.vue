<template>
  <div class="star-rating">
    <span v-for="i in 5" :key="i" class="star" :class="{ active: i <= modelValue }" @click="$emit('update:modelValue', i)">★</span>
  </div>
</template>

<script setup lang="ts">
defineProps<{ modelValue: number }>()
defineEmits<{ 'update:modelValue': [value: number] }>()
</script>

<style scoped>
.star-rating { display: flex; gap: 4px; }
.star { font-size: 28px; color: #ddd; cursor: pointer; }
.star.active { color: #ffc107; }
</style>
