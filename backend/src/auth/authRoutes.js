import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { AppError } from '../shared/errors.js';
import { parse } from '../shared/parse.js';

const loginSchema = z.object({
  username: z.string({ error: 'Username is required.' }).min(1, 'Username is required.'),
  password: z.string({ error: 'Password is required.' }).min(1, 'Password is required.'),
});

export function createAuthRoutes(authService) {
  const router = Router();

  const limitFailedLogins = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    skipSuccessfulRequests: true,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (_req, _res, next) =>
      next(new AppError(429, 'TOO_MANY_REQUESTS', 'Too many attempts. Try again in 15 minutes.')),
  });

  router.post('/login', limitFailedLogins, (req, res) => {
    res.json({ token: authService.login(parse(loginSchema, req.body ?? {})) });
  });

  return router;
}
