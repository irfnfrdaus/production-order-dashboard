import { describe, expect, it } from 'vitest';
import { createOrderService } from '../src/orders/orderService.js';

describe('order service', () => {
  it('reports a conflict when another request changes the order first', async () => {
    const repository = {
      findById: async () => ({
        id: 1,
        status: 'Pending',
        quantity: 1,
        dueDate: '2026-03-20',
      }),
      updateStatus: async () => undefined, // the row no longer had the expected status
    };
    const service = createOrderService({ repository, today: () => '2026-03-10' });

    await expect(service.updateStatus(1, 'In Progress')).rejects.toMatchObject({ status: 409 });
  });
});
