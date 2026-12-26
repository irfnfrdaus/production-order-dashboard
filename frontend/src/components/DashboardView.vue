<script setup>
import { nextTick, onMounted, onUnmounted, ref, useTemplateRef } from 'vue';
import { useAuthStore } from '../stores/auth.js';
import { useOrdersStore } from '../stores/orders.js';
import { formatOrderId, STATUSES } from '../utils/orders.js';
import BrandLogo from './BrandLogo.vue';
import OrderForm from './OrderForm.vue';
import OrderSummary from './OrderSummary.vue';
import OrderTable from './OrderTable.vue';
import PaginationControls from './PaginationControls.vue';

const auth = useAuthStore();
const store = useOrdersStore();
const heading = useTemplateRef('orders-heading');
const message = ref('');
const actionError = ref('');

onMounted(() => {
  store.fetchOrders();
  store.fetchSummary();
});
onUnmounted(() => store.clear()); // do not keep data after signing out

/** An update can remove the button that was just used, which would lose the keyboard user's place. */
async function restoreLostFocus() {
  await nextTick();
  if (document.activeElement === document.body) heading.value?.focus();
}

function onCreated(order) {
  actionError.value = '';
  message.value = `${formatOrderId(order.id)} created for ${order.productName}.`;
}

async function changeStatus(order, status) {
  message.value = '';
  actionError.value = '';
  try {
    await store.updateStatus(order.id, status);
    message.value = `${formatOrderId(order.id)} is now ${status}.`;
    await restoreLostFocus();
  } catch (error) {
    actionError.value = `${formatOrderId(order.id)} was not updated. ${error.message}`;
  }
}
</script>

<template>
  <header class="topbar">
    <div class="brand">
      <BrandLogo />
      <div>
        <h1>Production orders</h1>
        <p>Manufacturing dashboard</p>
      </div>
    </div>
    <button type="button" @click="auth.signOut()">Sign out</button>
  </header>

  <main class="layout">
    <OrderSummary v-if="store.summary" :summary="store.summary" />
    <OrderForm @created="onCreated" />

    <section class="panel orders" aria-labelledby="orders-heading">
      <div class="orders-header">
        <h2 id="orders-heading" ref="orders-heading" tabindex="-1">
          Orders <span class="count">{{ store.total }}</span>
        </h2>
        <label class="filter">
          Status
          <select
            id="status-filter"
            :value="store.statusFilter"
            @change="store.filterByStatus($event.target.value)"
          >
            <option value="">All</option>
            <option v-for="status in STATUSES" :key="status">{{ status }}</option>
          </select>
        </label>
      </div>

      <!-- Always present so screen readers announce changes to it. -->
      <p class="message" role="status">{{ message }}</p>
      <p v-if="actionError" class="alert" role="alert">{{ actionError }}</p>

      <div v-if="store.error" class="alert" role="alert">
        <p>{{ store.error }}</p>
        <button type="button" @click="store.fetchOrders()">Try again</button>
      </div>
      <p v-else-if="!store.orders.length" class="empty">
        <template v-if="store.loading">Loading orders…</template>
        <template v-else-if="store.statusFilter">No orders are {{ store.statusFilter }}.</template>
        <template v-else>No orders yet. Create the first one with the form.</template>
      </p>
      <OrderTable
        v-else
        :orders="store.orders"
        :updating-ids="store.updatingIds"
        :aria-busy="store.loading"
        @change-status="changeStatus"
      />

      <PaginationControls
        v-if="store.totalPages > 1"
        :page="store.page"
        :total-pages="store.totalPages"
        @change="store.goToPage"
      />
    </section>
  </main>
</template>
