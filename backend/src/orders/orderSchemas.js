import { z } from 'zod';
import { OrderStatus } from './orderStatus.js';

const status = z.enum(Object.values(OrderStatus), {
  error: `Status must be one of: ${Object.values(OrderStatus).join(', ')}.`,
});

/** `today` is a parameter because "not in the past" depends on when the request arrives. */
export const createOrderSchema = (today) =>
  z.object({
    productName: z
      .string({ error: 'Product name is required.' })
      .trim()
      .min(1, 'Product name is required.')
      .max(120, 'Product name must be 120 characters or fewer.'),
    quantity: z
      .number({ error: 'Quantity must be a whole number.' })
      .int('Quantity must be a whole number.')
      .min(1, 'Quantity must be at least 1.')
      .max(1_000_000, 'Quantity must be 1,000,000 or less.'),
    dueDate: z.iso
      // `abort` skips the past-date check when the value is not a date at all.
      .date({ error: 'Due date must be a valid date (YYYY-MM-DD).', abort: true })
      .refine((date) => date >= today, 'Due date cannot be in the past.'),
  });

export const updateStatusSchema = z.object({ status });

export const orderIdSchema = z.object({
  id: z.coerce
    .number({ error: 'Order ID must be a positive whole number.' })
    .int('Order ID must be a positive whole number.')
    .positive('Order ID must be a positive whole number.'),
});

export const listOrdersSchema = z.object({
  status: status.optional(),
  page: z.coerce.number().int().min(1).max(1_000_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(10),
});
