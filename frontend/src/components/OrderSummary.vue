<script setup>
defineProps({
  summary: { type: Object, required: true },
});

const CARDS = [
  { key: 'pending', label: 'Pending', icon: 'M12 7v5l3.5 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z' },
  { key: 'inProgress', label: 'In progress', icon: 'M4 20V10l5 3.5V10l5 3.5V4h6v16ZM8 17h8' },
  {
    key: 'completed',
    label: 'Completed',
    icon: 'm8 12 3 3 5-6M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z',
  },
  { key: 'overdue', label: 'Overdue', icon: 'M12 9v5m0 3v.1M12 3 2.5 20h19Z' },
];
</script>

<template>
  <dl class="summary" aria-label="Order summary">
    <div v-for="card in CARDS" :key="card.key" class="summary-card" :data-kind="card.key">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="card.icon" /></svg>
      <dt>{{ card.label }}</dt>
      <dd>{{ summary[card.key].toLocaleString('en') }}</dd>
    </div>
  </dl>
</template>
