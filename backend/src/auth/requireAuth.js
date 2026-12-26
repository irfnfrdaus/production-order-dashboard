import { UnauthorizedError } from '../shared/errors.js';

export const requireAuth = (authService) => (req, _res, next) => {
  const [scheme, token] = (req.get('Authorization') ?? '').split(' ');
  if (scheme !== 'Bearer' || !token) throw new UnauthorizedError();
  req.user = authService.verify(token);
  next();
};
