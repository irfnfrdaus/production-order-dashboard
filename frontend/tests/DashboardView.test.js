import { flushPromises, mount } from '@vue/test-utils';
import { createPinia } from 'pinia';
import { expect, it, vi } from 'vitest';
import { api } from '../src/api/client.js';
import DashboardView from '../src/components/DashboardView.vue';

it('announces a completed order and keeps keyboard focus on the page', async () => {
  const order = {
    id: 1,
    productName: 'Gear',
    quantity: 5,
    status: 'In Progress',
    dueDate: '2999-01-01',
    priorityScore: 10,
  };
  vi.spyOn(api, 'listOrders').mockResolvedValue({
    data: [order],
    pagination: { total: 1, totalPages: 1 },
  });
  vi.spyOn(api, 'updateOrderStatus').mockResolvedValue({ data: { ...order, status: 'Completed' } });

  const wrapper = mount(DashboardView, {
    attachTo: document.body,
    global: { plugins: [createPinia()] },
  });
  await flushPromises();

  const complete = wrapper.get('[aria-label="Complete: PO-00001"]');
  complete.element.focus();
  await complete.trigger('click');
  await flushPromises();

  expect(wrapper.get('[role="status"]').text()).toBe('PO-00001 is now Completed.');
  expect(document.activeElement.id).toBe('orders-heading');
  wrapper.unmount();
});
