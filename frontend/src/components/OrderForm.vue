<script setup>
import { nextTick, reactive, ref, useTemplateRef } from 'vue';
import { useOrdersStore } from '../stores/orders.js';
import { today, validateOrder } from '../utils/orders.js';
import FormField from './FormField.vue';

const emit = defineEmits(['created']);
const store = useOrdersStore();
const formElement = useTemplateRef('form-element');

const emptyForm = () => ({ productName: '', quantity: '', dueDate: '' });
const form = reactive(emptyForm());
const errors = ref({});
const formError = ref('');
const submitting = ref(false);

async function focusFirstError() {
  await nextTick();
  formElement.value?.querySelector('[aria-invalid="true"]')?.focus();
}

async function submit() {
  if (submitting.value) return;
  formError.value = '';
  errors.value = validateOrder(form);
  if (Object.keys(errors.value).length) return focusFirstError();

  submitting.value = true;
  try {
    const order = await store.createOrder({ ...form });
    Object.assign(form, emptyForm());
    emit('created', order);
  } catch (error) {
    errors.value = Object.fromEntries(error.details.map((d) => [d.field, d.message]));
    if (error.details.length) await focusFirstError();
    else formError.value = error.message;
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <!-- novalidate: messages are shown inline and announced, instead of in browser popups. -->
  <form
    ref="form-element"
    class="panel order-form"
    aria-labelledby="form-heading"
    novalidate
    @submit.prevent="submit"
  >
    <h2 id="form-heading">New order</h2>
    <p v-if="formError" class="alert" role="alert">{{ formError }}</p>
    <FormField
      id="product-name"
      v-model="form.productName"
      label="Product name"
      maxlength="120"
      autocomplete="off"
      required
      :error="errors.productName"
    />
    <FormField
      id="quantity"
      v-model.number="form.quantity"
      label="Quantity"
      type="number"
      min="1"
      max="1000000"
      step="1"
      inputmode="numeric"
      required
      :error="errors.quantity"
    />
    <FormField
      id="due-date"
      v-model="form.dueDate"
      label="Due date"
      type="date"
      :min="today()"
      required
      :error="errors.dueDate"
    />
    <button class="primary" type="submit" :aria-disabled="submitting">
      {{ submitting ? 'Creating…' : 'Create order' }}
    </button>
  </form>
</template>
