import { createHash, timingSafeEqual } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { UnauthorizedError } from '../shared/errors.js';

const ALGORITHM = 'HS256';

/** Compares in constant time. Hashing first gives both sides the same length. */
function safeEqual(a, b) {
  const digest = (value) => createHash('sha256').update(value).digest();
  return timingSafeEqual(digest(a), digest(b));
}

/** Single configured user. A real deployment would delegate to an identity provider. */
export function createAuthService({ username, password, jwtSecret, jwtExpiresIn }) {
  return {
    login(credentials) {
      const usernameMatches = safeEqual(credentials.username, username);
      const passwordMatches = safeEqual(credentials.password, password);
      if (!usernameMatches || !passwordMatches) {
        throw new UnauthorizedError('Incorrect username or password.');
      }
      return jwt.sign({ sub: username }, jwtSecret, {
        algorithm: ALGORITHM,
        expiresIn: jwtExpiresIn,
      });
    },

    verify(token) {
      try {
        return jwt.verify(token, jwtSecret, { algorithms: [ALGORITHM] });
      } catch {
        throw new UnauthorizedError('Your session has expired. Sign in again.');
      }
    },
  };
}
