import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { app } from '../src/app';
import { createUser, teardown } from './helpers';

let user: Awaited<ReturnType<typeof createUser>>;
beforeAll(async () => {
  process.env.LOGIN_RATE_LIMIT = '3';
  user = await createUser();
});
afterAll(teardown);

const login = (password: string) => request(app).post('/api/auth/login').send({ email: user.email, password });
const loginFrom = (forwardedFor: string, password: string) => login(password).set('X-Forwarded-For', forwardedFor);

describe('login rate limit', () => {
  // Each test file gets its own limiter, so the order inside this file matters.
  it('never counts successful sign-ins', async () => {
    for (let i = 0; i < 5; i++) expect((await login(user.password)).status).toBe(200);
  });

  it('stops further attempts after too many failures, even with the right password', async () => {
    for (let i = 0; i < 3; i++) expect((await login('wrong')).status).toBe(401);

    const blocked = await login(user.password);
    expect(blocked.status).toBe(429);
    expect(blocked.body.error).toMatch(/too many failed attempts/i);
    expect(blocked.headers['retry-after']).toBeDefined();
  });

  // Behind Vercel there is one proxy, which appends the real client IP to X-Forwarded-For.
  // The limit must key on that IP: not on the proxy (one attacker would lock everyone out),
  // and not on anything the client wrote itself (rotating it would dodge the limit).
  it('limits each real client separately', async () => {
    for (let i = 0; i < 3; i++) expect((await loginFrom('203.0.113.1', 'wrong')).status).toBe(401);
    expect((await loginFrom('203.0.113.1', user.password)).status).toBe(429);
    expect((await loginFrom('203.0.113.2', user.password)).status).toBe(200);
  });

  it('cannot be dodged by writing a fake address into X-Forwarded-For', async () => {
    for (let i = 0; i < 3; i++) expect((await loginFrom(`fake-${i}, 203.0.113.9`, 'wrong')).status).toBe(401);
    expect((await loginFrom('another-fake, 203.0.113.9', 'wrong')).status).toBe(429);
  });
});
