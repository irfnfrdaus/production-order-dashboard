<script setup>
defineProps({
  page: { type: Number, required: true },
  totalPages: { type: Number, required: true },
});
const emit = defineEmits(['change']);
</script>

<template>
  <nav class="pagination" aria-label="Order pages">
    <button type="button" :disabled="page <= 1" @click="emit('change', page - 1)">Previous</button>
    <span aria-live="polite">Page {{ page }} of {{ totalPages }}</span>
    <button type="button" :disabled="page >= totalPages" @click="emit('change', page + 1)">
      Next
    </button>
  </nav>
</template>
