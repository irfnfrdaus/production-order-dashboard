<script setup>
defineOptions({ inheritAttrs: false });
defineProps({
  id: { type: String, required: true },
  label: { type: String, required: true },
  error: { type: String, default: '' },
});

const [model, modifiers] = defineModel({
  type: [String, Number],
  // Supports v-model.number, leaving an empty field as an empty string.
  set: (value) => (modifiers.number && value !== '' ? Number(value) : value),
});
</script>

<template>
  <div class="field">
    <label :for="id">{{ label }}</label>
    <input
      :id="id"
      v-model="model"
      v-bind="$attrs"
      :aria-invalid="Boolean(error)"
      :aria-describedby="error ? `${id}-error` : undefined"
    />
    <p v-if="error" :id="`${id}-error`" class="field-error">{{ error }}</p>
  </div>
</template>
