import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createTestApp, TODAY } from './helpers.js';

const validOrder = { productName: 'Steel Bracket', quantity: 500, dueDate: '2026-03-20' };

let db;
let api;

beforeEach(async () => {
  const testApp = createTestApp();
  db = testApp.db;
  api = await testApp.signIn();
});

afterEach(() => db.close());

const createOrder = async (overrides) => {
  const { body } = await api.post('/api/orders').send({ ...validOrder, ...overrides });
  return body.data;
};

describe('POST /api/orders', () => {
  it('creates a pending order and stores it', async () => {
    const response = await api.post('/api/orders').send(validOrder);

    expect(response.status).toBe(201);
    expect(response.body.data).toMatchObject({ id: 1, ...validOrder, status: 'Pending' });

    const list = await api.get('/api/orders');
    expect(list.body.data).toEqual([response.body.data]);
  });

  it('trims the product name', async () => {
    expect((await createOrder({ productName: '  Gear  ' })).productName).toBe('Gear');
  });

  it('accepts an order due today', async () => {
    expect((await createOrder({ dueDate: TODAY })).dueDate).toBe(TODAY);
  });

  it.each([
    ['zero quantity', { quantity: 0 }, 'quantity'],
    ['negative quantity', { quantity: -5 }, 'quantity'],
    ['fractional quantity', { quantity: 1.5 }, 'quantity'],
    ['text quantity', { quantity: '10' }, 'quantity'],
    ['blank product name', { productName: '   ' }, 'productName'],
    ['missing product name', { productName: undefined }, 'productName'],
    ['impossible date', { dueDate: '2026-02-30' }, 'dueDate'],
    ['wrong date format', { dueDate: '20/03/2026' }, 'dueDate'],
    ['past date', { dueDate: '2026-03-09' }, 'dueDate'],
  ])('rejects %s', async (_case, overrides, field) => {
    const response = await api.post('/api/orders').send({ ...validOrder, ...overrides });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(response.body.error.details.map((detail) => detail.field)).toEqual([field]);
    expect(db.prepare('SELECT COUNT(*) AS n FROM orders').get().n).toBe(0);
  });

  it('reports every invalid field when the body is empty', async () => {
    const response = await api.post('/api/orders');

    expect(response.status).toBe(400);
    expect(response.body.error.details.map((detail) => detail.field)).toEqual([
      'productName',
      'quantity',
      'dueDate',
    ]);
  });

  it('returns 400 for malformed JSON', async () => {
    const response = await api
      .post('/api/orders')
      .set('Content-Type', 'application/json')
      .send('{"productName":');

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('BAD_REQUEST');
  });
});

describe('GET /api/orders', () => {
  it('returns pages sorted by due date', async () => {
    await createOrder({ dueDate: '2026-03-22' });
    await createOrder({ dueDate: '2026-03-20' });
    await createOrder({ dueDate: '2026-03-21' });

    const first = await api.get('/api/orders?page=1&pageSize=2');
    const second = await api.get('/api/orders?page=2&pageSize=2');

    expect(first.body.data.map((order) => order.id)).toEqual([2, 3]);
    expect(second.body.data.map((order) => order.id)).toEqual([1]);
    expect(second.body.pagination).toEqual({ page: 2, pageSize: 2, total: 3, totalPages: 2 });
  });

  it('lists completed orders after active ones, even when due earlier', async () => {
    const finished = await createOrder({ dueDate: '2026-03-11' });
    const active = await createOrder({ dueDate: '2026-03-30' });
    await api.patch(`/api/orders/${finished.id}`).send({ status: 'In Progress' });
    await api.patch(`/api/orders/${finished.id}`).send({ status: 'Completed' });

    const { body } = await api.get('/api/orders');

    expect(body.data.map((order) => order.id)).toEqual([active.id, finished.id]);
  });

  it('filters by status', async () => {
    const started = await createOrder();
    await createOrder();
    await api.patch(`/api/orders/${started.id}`).send({ status: 'In Progress' });

    const { body } = await api.get('/api/orders').query({ status: 'In Progress' });

    expect(body.data.map((order) => order.id)).toEqual([started.id]);
    expect(body.pagination.total).toBe(1);
  });

  it.each(['status=Unknown', 'page=0', 'pageSize=101'])('rejects ?%s', async (query) => {
    expect((await api.get(`/api/orders?${query}`)).status).toBe(400);
  });
});

describe('GET /api/orders/summary', () => {
  it('counts orders by status, and late ones unless they are completed', async () => {
    const insert = db.prepare(
      "INSERT INTO orders (product_name, quantity, status, due_date) VALUES ('Gear', 1, ?, ?)",
    );
    insert.run('Pending', '2026-03-09');
    insert.run('Pending', TODAY);
    insert.run('In Progress', '2026-03-01');
    insert.run('Completed', '2026-03-01');

    const { body } = await api.get('/api/orders/summary');

    expect(body.data).toEqual({ pending: 2, inProgress: 1, completed: 1, overdue: 2 });
  });

  it('returns zeros when there are no orders', async () => {
    const { body } = await api.get('/api/orders/summary');
    expect(body.data).toEqual({ pending: 0, inProgress: 0, completed: 0, overdue: 0 });
  });
});

describe('PATCH /api/orders/:id', () => {
  const setStatus = (id, status) => api.patch(`/api/orders/${id}`).send({ status });

  it('moves an order between Pending and In Progress, then completes it', async () => {
    const { id } = await createOrder();

    for (const status of ['In Progress', 'Pending', 'In Progress', 'Completed']) {
      const response = await setStatus(id, status);
      expect(response.status).toBe(200);
      expect(response.body.data.status).toBe(status);
    }
  });

  it('refuses to skip or reverse the workflow', async () => {
    const { id } = await createOrder();
    expect((await setStatus(id, 'Completed')).status).toBe(409);

    await setStatus(id, 'In Progress');
    await setStatus(id, 'Completed');
    expect((await setStatus(id, 'Pending')).status).toBe(409);
  });

  it('treats a repeated request as success', async () => {
    const { id } = await createOrder();
    await setStatus(id, 'In Progress');
    expect((await setStatus(id, 'In Progress')).status).toBe(200);
  });

  it('returns 404 for an unknown order', async () => {
    expect((await setStatus(999, 'In Progress')).status).toBe(404);
  });

  it('returns 400 for an unknown status or a malformed ID', async () => {
    const { id } = await createOrder();
    expect((await setStatus(id, 'Cancelled')).status).toBe(400);
    expect((await setStatus('abc', 'Pending')).status).toBe(400);
  });
});
