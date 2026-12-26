import request from 'supertest';
import { createApp } from '../src/app.js';
import { loadConfig } from '../src/config.js';
import { openDatabase } from '../src/db/connection.js';

export const TODAY = '2026-03-10';

/** A real app on a private in-memory database, with the clock fixed at TODAY. */
export function createTestApp() {
  const config = loadConfig({});
  const db = openDatabase(':memory:');
  const app = createApp({ db, config, today: () => TODAY });
  const { username, password } = config.auth;

  return {
    app,
    db,
    credentials: { username, password },
    /** Returns a client that sends a valid token with every request. */
    async signIn() {
      const { body } = await request(app).post('/api/auth/login').send({ username, password });
      return request.agent(app).set('Authorization', `Bearer ${body.token}`);
    },
  };
}
