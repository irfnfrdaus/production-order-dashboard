export const OrderStatus = Object.freeze({
  PENDING: 'Pending',
  IN_PROGRESS: 'In Progress',
  COMPLETED: 'Completed',
});

/** Completed is final: reopening finished work should be a new order. */
const ALLOWED_TRANSITIONS = {
  [OrderStatus.PENDING]: [OrderStatus.IN_PROGRESS],
  [OrderStatus.IN_PROGRESS]: [OrderStatus.PENDING, OrderStatus.COMPLETED],
  [OrderStatus.COMPLETED]: [],
};

export function canTransition(from, to) {
  return ALLOWED_TRANSITIONS[from].includes(to);
}
