<script setup>
import { formatDate, formatOrderId, isOverdue, priorityLevel } from '../utils/orders.js';

const props = defineProps({
  orders: { type: Array, required: true },
  updatingIds: { type: Array, default: () => [] },
});
const emit = defineEmits(['change-status']);

const isUpdating = (order) => props.updatingIds.includes(order.id);

function changeStatus(order, status) {
  if (!isUpdating(order)) emit('change-status', order, status);
}

const toggleTarget = (order) => (order.status === 'Pending' ? 'In Progress' : 'Pending');
const toggleLabel = (order) => (order.status === 'Pending' ? 'Start' : 'Move to pending');
</script>

<template>
  <!--
    On narrow screens CSS turns rows into cards. Changing `display` removes a
    table's built-in semantics in some browsers, so the roles are set explicitly.
  -->
  <table role="table" aria-labelledby="orders-heading">
    <thead role="rowgroup">
      <tr role="row">
        <th role="columnheader" scope="col">Order ID</th>
        <th role="columnheader" scope="col">Product name</th>
        <th role="columnheader" scope="col" class="number">Quantity</th>
        <th role="columnheader" scope="col">Status</th>
        <th role="columnheader" scope="col">Due date</th>
        <th role="columnheader" scope="col">Priority</th>
        <th role="columnheader" scope="col">Actions</th>
      </tr>
    </thead>
    <tbody role="rowgroup">
      <tr v-for="order in orders" :key="order.id" role="row">
        <td role="cell" data-label="Order ID" class="order-id">{{ formatOrderId(order.id) }}</td>
        <td role="cell" data-label="Product name" class="product">{{ order.productName }}</td>
        <td role="cell" data-label="Quantity" class="number">
          {{ order.quantity.toLocaleString('en') }}
        </td>
        <td role="cell" data-label="Status">
          <span class="status" :data-status="order.status">{{ order.status }}</span>
        </td>
        <td role="cell" data-label="Due date">
          <time :datetime="order.dueDate">{{ formatDate(order.dueDate) }}</time>
          <strong v-if="isOverdue(order)" class="overdue">Overdue</strong>
        </td>
        <td role="cell" data-label="Priority">
          <span class="priority" :data-level="priorityLevel(order.priorityScore)">
            {{ order.priorityScore }}
            <span class="priority-track" aria-hidden="true">
              <span :style="{ width: `${order.priorityScore}%` }"></span>
            </span>
          </span>
        </td>
        <td role="cell" data-label="Actions">
          <!-- aria-disabled rather than disabled, so keyboard focus is not lost mid-update. -->
          <div v-if="order.status !== 'Completed'" class="actions">
            <button
              type="button"
              :aria-label="`${toggleLabel(order)}: ${formatOrderId(order.id)}`"
              :aria-disabled="isUpdating(order)"
              @click="changeStatus(order, toggleTarget(order))"
            >
              {{ toggleLabel(order) }}
            </button>
            <button
              v-if="order.status === 'In Progress'"
              type="button"
              :aria-label="`Complete: ${formatOrderId(order.id)}`"
              :aria-disabled="isUpdating(order)"
              @click="changeStatus(order, 'Completed')"
            >
              Complete
            </button>
          </div>
        </td>
      </tr>
    </tbody>
  </table>
</template>
