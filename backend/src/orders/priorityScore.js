import { daysBetween } from '../shared/dates.js';
import { OrderStatus } from './orderStatus.js';

// Late orders hurt a factory more, so the due date outweighs quantity.
const URGENCY_WEIGHT = 0.7;
const QUANTITY_WEIGHT = 0.3;
const URGENCY_WINDOW_DAYS = 30; // orders due later than this add no urgency
const LARGE_ORDER_QUANTITY = 5000; // orders this size or larger get the full quantity share

const clamp01 = (value) => Math.min(1, Math.max(0, value));

/**
 * Mock "AI" priority from 0 (lowest) to 100 (highest): a closer due date and a
 * larger quantity both raise it. It is a transparent rule, not a trained model,
 * but a model could replace it behind this same signature.
 */
export function priorityScore({ quantity, dueDate, status }, today) {
  if (status === OrderStatus.COMPLETED) return 0;

  const urgency = clamp01(1 - daysBetween(today, dueDate) / URGENCY_WINDOW_DAYS);
  const size = clamp01(quantity / LARGE_ORDER_QUANTITY);
  return Math.round(100 * (URGENCY_WEIGHT * urgency + QUANTITY_WEIGHT * size));
}
