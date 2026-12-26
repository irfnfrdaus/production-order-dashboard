import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import OrderTable from '../src/components/OrderTable.vue';

const orders = [
  {
    id: 1,
    productName: 'Steel Bracket',
    quantity: 5000,
    status: 'Pending',
    dueDate: '2999-03-20',
    priorityScore: 72,
  },
  {
    id: 2,
    productName: 'Gear Housing',
    quantity: 20,
    status: 'In Progress',
    dueDate: '2020-01-05',
    priorityScore: 60,
  },
  {
    id: 3,
    productName: 'Valve',
    quantity: 5,
    status: 'Completed',
    dueDate: '2020-01-05',
    priorityScore: 0,
  },
];

const buttonsIn = (row) => row.findAll('button').map((button) => button.text());

describe('OrderTable', () => {
  it('renders each order with its details', () => {
    const rows = mount(OrderTable, { props: { orders } }).findAll('tbody tr');

    expect(rows).toHaveLength(3);
    for (const text of ['PO-00001', 'Steel Bracket', '5,000', 'Pending', '20 Mar 2999']) {
      expect(rows[0].text()).toContain(text);
    }
  });

  it('offers only the actions the workflow allows', () => {
    const rows = mount(OrderTable, { props: { orders } }).findAll('tbody tr');

    expect(rows.map(buttonsIn)).toEqual([['Start'], ['Move to pending', 'Complete'], []]);
  });

  it('flags late orders unless they are completed', () => {
    const rows = mount(OrderTable, { props: { orders } }).findAll('tbody tr');

    expect(rows.map((row) => row.text().includes('Overdue'))).toEqual([false, true, false]);
  });

  it('asks for the new status, and ignores clicks while updating', async () => {
    const wrapper = mount(OrderTable, { props: { orders } });
    const start = wrapper.get('[aria-label="Start: PO-00001"]');

    await start.trigger('click');
    await wrapper.setProps({ updatingIds: [1] });
    await start.trigger('click');

    expect(wrapper.emitted('change-status')).toEqual([[orders[0], 'In Progress']]);
  });
});
