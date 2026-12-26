import jwt from 'jsonwebtoken';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { loadConfig } from '../src/config.js';
import { createTestApp } from './helpers.js';

describe('authentication', () => {
  it('rejects order requests without a valid token', async () => {
    const { app } = createTestApp();
    const forged = jwt.sign({ sub: 'manager' }, 'some-other-secret');

    expect((await request(app).get('/api/orders')).status).toBe(401);
    expect((await request(app).post('/api/orders').send({})).status).toBe(401);
    expect(
      (await request(app).get('/api/orders').set('Authorization', `Bearer ${forged}`)).status,
    ).toBe(401);
  });

  it('rejects a wrong password without issuing a token', async () => {
    const { app, credentials } = createTestApp();
    const response = await request(app)
      .post('/api/auth/login')
      .send({ ...credentials, password: 'wrong' });

    expect(response.status).toBe(401);
    expect(response.body.token).toBeUndefined();
  });

  it('limits repeated failed logins', async () => {
    const { app, credentials } = createTestApp();
    const attempt = () =>
      request(app)
        .post('/api/auth/login')
        .send({ ...credentials, password: 'wrong' });

    for (let i = 0; i < 10; i += 1) await attempt();
    expect((await attempt()).status).toBe(429);
  });

  it('will not start in production with default secrets', () => {
    expect(() => loadConfig({ NODE_ENV: 'production' })).toThrow(/must be set/);
  });
});
