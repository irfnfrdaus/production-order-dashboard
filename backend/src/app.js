import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import express from 'express';
import helmet from 'helmet';
import { createAuthRoutes } from './auth/authRoutes.js';
import { createAuthService } from './auth/authService.js';
import { requireAuth } from './auth/requireAuth.js';
import { createOrderRepository } from './orders/orderRepository.js';
import { createOrderRoutes } from './orders/orderRoutes.js';
import { createOrderService } from './orders/orderService.js';
import { todayIn } from './shared/dates.js';
import { errorHandler, notFoundHandler } from './shared/errorHandler.js';

const FRONTEND_BUILD = fileURLToPath(new URL('../../frontend/dist', import.meta.url));

/** Wires the app together. Dependencies are passed in so tests can replace them. */
export function createApp({ db, config, today = () => todayIn(config.timeZone) }) {
  const authService = createAuthService(config.auth);
  const orderService = createOrderService({ repository: createOrderRepository(db), today });

  const app = express();
  // Behind a proxy, this lets the login limiter see each client's real address.
  app.set('trust proxy', config.trustProxyHops);
  app.use(helmet());
  app.use(express.json({ limit: '10kb' }));

  app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
  app.use('/api/auth', createAuthRoutes(authService));
  app.use(
    '/api/orders',
    requireAuth(authService),
    createOrderRoutes({ service: orderService, today }),
  );

  // After `npm run build`, one process serves both the API and the dashboard.
  if (existsSync(FRONTEND_BUILD)) app.use(express.static(FRONTEND_BUILD));

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
