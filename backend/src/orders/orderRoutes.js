import { Router } from 'express';
import { parse } from '../shared/parse.js';
import {
  createOrderSchema,
  listOrdersSchema,
  orderIdSchema,
  updateStatusSchema,
} from './orderSchemas.js';

// Express 5 forwards rejected promises to the error handler, so no try/catch is needed.
export function createOrderRoutes({ service, today }) {
  const router = Router();

  router.get('/', async (req, res) => {
    res.json(await service.list(parse(listOrdersSchema, req.query)));
  });

  router.get('/summary', async (_req, res) => {
    res.json({ data: await service.summary() });
  });

  router.post('/', async (req, res) => {
    const order = await service.create(parse(createOrderSchema(today()), req.body ?? {}));
    res.status(201).json({ data: order });
  });

  router.patch('/:id', async (req, res) => {
    const { id } = parse(orderIdSchema, req.params);
    const { status } = parse(updateStatusSchema, req.body ?? {});
    res.json({ data: await service.updateStatus(id, status) });
  });

  return router;
}
