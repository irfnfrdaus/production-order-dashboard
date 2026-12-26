import { AppError, NotFoundError } from './errors.js';

export function notFoundHandler(req, _res, next) {
  next(new NotFoundError(`No route for ${req.method} ${req.path}.`));
}

// Express identifies error handlers by their four-argument signature.
export function errorHandler(err, _req, res, _next) {
  if (err instanceof AppError) {
    return res.status(err.status).json({
      error: { code: err.code, message: err.message, details: err.details },
    });
  }

  // Raised by express.json(), e.g. malformed JSON (400) or a body that is too large (413).
  if (err.expose && err.status >= 400 && err.status < 500) {
    return res.status(err.status).json({
      error: { code: 'BAD_REQUEST', message: 'The request body could not be read.' },
    });
  }

  console.error(err);
  return res.status(500).json({
    error: { code: 'INTERNAL_ERROR', message: 'Something went wrong. Please try again.' },
  });
}
