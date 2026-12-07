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
});
