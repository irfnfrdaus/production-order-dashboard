import { ConflictError, NotFoundError } from '../shared/errors.js';
import { canTransition, OrderStatus } from './orderStatus.js';
import { priorityScore } from './priorityScore.js';

/** Business rules for orders. Knows nothing about HTTP or SQL. */
export function createOrderService({ repository, today }) {
  const withPriority = (order, date = today()) => ({
    ...order,
    priorityScore: priorityScore(order, date),
  });

  return {
    async list({ status, page, pageSize }) {
      const { orders, total } = await repository.list({
        status,
        limit: pageSize,
        offset: (page - 1) * pageSize,
      });
      const date = today(); // work it out once, not once per order
      return {
        data: orders.map((order) => withPriority(order, date)),
        pagination: { page, pageSize, total, totalPages: Math.max(1, Math.ceil(total / pageSize)) },
      };
    },

    async summary() {
      const rows = await repository.countByStatus();
      const counts = Object.fromEntries(rows.map(({ status, count }) => [status, count]));
      return {
        pending: counts[OrderStatus.PENDING] ?? 0,
        inProgress: counts[OrderStatus.IN_PROGRESS] ?? 0,
        completed: counts[OrderStatus.COMPLETED] ?? 0,
        overdue: await repository.countDueBefore(today(), [
          OrderStatus.PENDING,
          OrderStatus.IN_PROGRESS,
        ]),
      };
    },

    async create(input) {
      return withPriority(await repository.create(input));
    },

    async updateStatus(id, status) {
      const order = await repository.findById(id);
      if (!order) throw new NotFoundError(`Order ${id} does not exist.`);

      // Repeating a request that already succeeded is harmless.
      if (order.status === status) return withPriority(order);

      if (!canTransition(order.status, status)) {
        throw new ConflictError(`An order cannot move from ${order.status} to ${status}.`);
      }

      const updated = await repository.updateStatus(id, { from: order.status, to: status });
      if (!updated) {
        throw new ConflictError('Someone else just updated this order. Refresh and try again.');
      }
      return withPriority(updated);
    },
  };
}
