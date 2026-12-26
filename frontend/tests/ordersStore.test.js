import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../src/api/client.js';
import { useOrdersStore } from '../src/stores/orders.js';

const pageOf = (orders, totalPages = 1) => ({
  data: orders,
  pagination: { total: orders.length, totalPages },
});

beforeEach(() => {
  vi.restoreAllMocks();
  setActivePinia(createPinia());
});

describe('orders store', () => {
  it('ignores a slow response that arrives after a newer one', async () => {
    let resolveSlow;
    vi.spyOn(api, 'listOrders')
      .mockReturnValueOnce(new Promise((resolve) => (resolveSlow = resolve)))
      .mockResolvedValueOnce(pageOf([{ id: 2 }]));
    const store = useOrdersStore();

    const slow = store.fetchOrders();
    await store.filterByStatus('Pending');
    resolveSlow(pageOf([{ id: 1 }]));
    await slow;

    expect(store.orders).toEqual([{ id: 2 }]);
  });

  it('ignores a response that arrives after the store is cleared', async () => {
    vi.spyOn(api, 'listOrders').mockResolvedValue(pageOf([{ id: 1 }]));
    const store = useOrdersStore();

    const pending = store.fetchOrders();
    store.clear();
    await pending;

    expect(store.orders).toEqual([]);
  });

  it('falls back to the last page when the current one no longer exists', async () => {
    const listOrders = vi
      .spyOn(api, 'listOrders')
      .mockResolvedValueOnce(pageOf([], 2))
      .mockResolvedValueOnce(pageOf([{ id: 5 }], 2));
    const store = useOrdersStore();

    await store.goToPage(3);

    expect(listOrders).toHaveBeenLastCalledWith(expect.objectContaining({ page: 2 }));
    expect(store.orders).toEqual([{ id: 5 }]);
    expect(store.loading).toBe(false);
  });

  it('keeps the message when loading fails', async () => {
    vi.spyOn(api, 'listOrders').mockRejectedValue(new Error('Server down'));
    const store = useOrdersStore();

    await store.fetchOrders();

    expect(store.error).toBe('Server down');
    expect(store.loading).toBe(false);
  });
});
