import { defineStore } from 'pinia';
import { api } from '../api/client.js';

const PAGE_SIZE = 10;
let latestRequest = 0;
let latestSummaryRequest = 0;

export const useOrdersStore = defineStore('orders', {
  state: () => ({
    orders: [],
    page: 1,
    totalPages: 1,
    total: 0,
    statusFilter: '',
    loading: false,
    error: '',
    updatingIds: [],
    summary: null,
  }),

  actions: {
    async fetchOrders() {
      latestRequest += 1;
      const requestNumber = latestRequest;
      this.loading = true;
      this.error = '';

      try {
        const { data, pagination } = await api.listOrders({
          status: this.statusFilter,
          page: this.page,
          pageSize: PAGE_SIZE,
        });
        // A slow, older response must not overwrite a newer one.
        if (requestNumber !== latestRequest) return;

        this.orders = data;
        this.total = pagination.total;
        this.totalPages = pagination.totalPages;

        // The last page can disappear when its only order leaves the current filter.
        if (this.page > pagination.totalPages) await this.goToPage(pagination.totalPages);
      } catch (error) {
        if (requestNumber === latestRequest) this.error = error.message;
      } finally {
        if (requestNumber === latestRequest) this.loading = false;
      }
    },

    /** The summary is an extra: if it fails, the last known figures stay and the list still works. */
    async fetchSummary() {
      latestSummaryRequest += 1;
      const requestNumber = latestSummaryRequest;
      try {
        const { data } = await api.getSummary();
        if (requestNumber === latestSummaryRequest) this.summary = data;
      } catch (error) {
        console.warn('Could not load the order summary.', error);
      }
    },

    /** Forgets everything, including any response still on its way. */
    clear() {
      latestRequest += 1;
      latestSummaryRequest += 1;
      this.$reset();
    },

    goToPage(page) {
      this.page = page;
      return this.fetchOrders();
    },

    filterByStatus(status) {
      this.statusFilter = status;
      return this.goToPage(1);
    },

    /** Throws ApiError so the form can show messages beside its fields. */
    async createOrder(input) {
      const { data } = await api.createOrder(input);
      this.fetchSummary();
      await this.fetchOrders(); // the server decides where the order sorts
      return data;
    },

    /** Resolves to the updated order. Throws ApiError if the change is refused. */
    async updateStatus(id, status) {
      this.updatingIds.push(id);
      try {
        const { data } = await api.updateOrderStatus(id, status);
        this.orders = this.orders.map((order) => (order.id === id ? data : order));
        this.fetchSummary();
        if (this.statusFilter) await this.fetchOrders(); // it may no longer match the filter
        return data;
      } finally {
        this.updatingIds = this.updatingIds.filter((updatingId) => updatingId !== id);
      }
    },
  },
});
