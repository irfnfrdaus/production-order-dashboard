import { flushPromises, mount } from '@vue/test-utils';
import { createPinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { api, ApiError } from '../src/api/client.js';
import OrderForm from '../src/components/OrderForm.vue';

let wrapper;

beforeEach(() => {
  vi.restoreAllMocks();
  vi.spyOn(api, 'listOrders').mockResolvedValue({
    data: [],
    pagination: { total: 0, totalPages: 1 },
  });
  vi.spyOn(api, 'getSummary').mockResolvedValue({ data: null });
  wrapper = mount(OrderForm, { global: { plugins: [createPinia()] } });
});

async function fillAndSubmit({ productName, quantity, dueDate }) {
  await wrapper.get('#product-name').setValue(productName);
  await wrapper.get('#quantity').setValue(quantity);
  await wrapper.get('#due-date').setValue(dueDate);
  await wrapper.get('form').trigger('submit');
  await flushPromises();
}

describe('OrderForm', () => {
  it('sends the order with a numeric quantity, then clears', async () => {
    const created = { id: 7, productName: 'Gear' };
    const createOrder = vi.spyOn(api, 'createOrder').mockResolvedValue({ data: created });

    await fillAndSubmit({ productName: 'Gear', quantity: '25', dueDate: '2999-01-01' });

    expect(createOrder).toHaveBeenCalledWith({
      productName: 'Gear',
      quantity: 25,
      dueDate: '2999-01-01',
    });
    expect(wrapper.emitted('created')).toEqual([[created]]);
    expect(wrapper.get('#product-name').element.value).toBe('');
  });

  it('shows errors beside invalid fields without calling the API', async () => {
    const createOrder = vi.spyOn(api, 'createOrder');

    await fillAndSubmit({ productName: ' ', quantity: '-1', dueDate: '2020-01-01' });

    expect(createOrder).not.toHaveBeenCalled();
    expect(wrapper.findAll('.field-error')).toHaveLength(3);
    expect(wrapper.get('#quantity').attributes('aria-describedby')).toBe('quantity-error');
  });

  it('shows errors returned by the server and keeps the input', async () => {
    vi.spyOn(api, 'createOrder').mockRejectedValue(
      new ApiError('Invalid', {
        status: 400,
        details: [{ field: 'dueDate', message: 'Factory closed.' }],
      }),
    );

    await fillAndSubmit({ productName: 'Gear', quantity: '25', dueDate: '2999-01-01' });

    expect(wrapper.get('#due-date-error').text()).toBe('Factory closed.');
    expect(wrapper.get('#product-name').element.value).toBe('Gear');
  });
});
