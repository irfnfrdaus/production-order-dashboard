export const STATUSES = ['Pending', 'In Progress', 'Completed'];

export const formatOrderId = (id) => `PO-${String(id).padStart(5, '0')}`;

/** Today's local calendar date as YYYY-MM-DD, the format date inputs use. */
export const today = () => new Date().toLocaleDateString('en-CA');

const dateFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC', // date-only strings parse as UTC, so format them as UTC too
});

export const formatDate = (date) => dateFormat.format(new Date(date));

export const isOverdue = (order) => order.status !== 'Completed' && order.dueDate < today();

/** Chooses the bar colour. The score itself is always shown as a number too. */
export const priorityLevel = (score) => {
  if (score >= 65) return 'high';
  return score >= 40 ? 'medium' : 'low';
};

/** Mirrors the server's rules for instant feedback. The server still has the final say. */
export function validateOrder({ productName, quantity, dueDate }) {
  const errors = {};
  if (!productName.trim()) errors.productName = 'Enter a product name.';
  if (!Number.isInteger(quantity) || quantity < 1) {
    errors.quantity = 'Enter a whole number of 1 or more.';
  }
  if (!dueDate) errors.dueDate = 'Choose a due date.';
  else if (dueDate < today()) errors.dueDate = 'Due date cannot be in the past.';
  return errors;
}
