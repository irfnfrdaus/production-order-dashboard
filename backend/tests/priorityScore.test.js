import { describe, expect, it } from 'vitest';
import { priorityScore } from '../src/orders/priorityScore.js';

const TODAY = '2026-03-10';
const score = (overrides) =>
  priorityScore({ quantity: 100, dueDate: '2026-03-20', status: 'Pending', ...overrides }, TODAY);

describe('priorityScore', () => {
  it('rises as the due date gets closer', () => {
    expect(score({ dueDate: '2026-03-12' })).toBeGreaterThan(score({ dueDate: '2026-03-25' }));
  });

  it('rises with quantity', () => {
    expect(score({ quantity: 4000 })).toBeGreaterThan(score({ quantity: 100 }));
  });

  it('stays between 0 and 100', () => {
    expect(score({ quantity: 1_000_000, dueDate: '2025-01-01' })).toBe(100);
    expect(score({ quantity: 1, dueDate: '2027-01-01' })).toBe(0);
  });

  it('is 0 for completed orders', () => {
    expect(score({ quantity: 5000, dueDate: TODAY, status: 'Completed' })).toBe(0);
  });
});
