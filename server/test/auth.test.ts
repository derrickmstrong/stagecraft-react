import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { app } from '../src/app';
import { createUser, teardown } from './helpers';

let user: Awaited<ReturnType<typeof createUser>>;
beforeAll(async () => {
  user = await createUser();
});
afterAll(teardown);

const login = (body: object) => request(app).post('/api/auth/login').send(body);
const sessionCookie = (res: request.Response) => (res.headers['set-cookie'] as unknown as string[] | undefined)?.find((c) => c.startsWith('session='));

describe('POST /api/auth/login', () => {
  it('signs in with the right password and sets a session cookie for that user', async () => {
    const res = await login({ email: user.email, password: user.password });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true });

    const cookie = sessionCookie(res)!;
    expect(cookie).toMatch(/HttpOnly/i); // page scripts can never read it
    expect(cookie).toMatch(/SameSite=Lax/i);
    const token = cookie.split(';')[0].replace('session=', '');
    expect(jwt.verify(token, process.env.JWT_SECRET!)).toMatchObject({ userId: user.id });
  });

  it('rejects a wrong password without setting a cookie', async () => {
    const res = await login({ email: user.email, password: 'wrong' });
    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: 'Invalid email or password' });
    expect(sessionCookie(res)).toBeUndefined();
  });

  it('gives an unknown email the same answer as a wrong password, so emails cannot be probed', async () => {
    const unknown = await login({ email: 'nobody@example.test', password: 'whatever' });
    const wrong = await login({ email: user.email, password: 'wrong' });
    expect(unknown.status).toBe(wrong.status);
    expect(unknown.body).toEqual(wrong.body);
  });

  it.each([{}, { email: 'a@b.co' }, { password: 'x' }])('requires both email and password (%j)', async (body) => {
    const res = await login(body);
    expect(res.status).toBe(400);
  });
});

describe('login input that is not text', () => {
  // These reach bcrypt or Postgres as the wrong type, so they must be turned away up front.
  it.each([
    { email: 'a@b.co', password: 12345 },
    { email: { $ne: '' }, password: 'x' },
    { email: ['a@b.co'], password: 'x' },
  ])('answers 400 for %j', async (body) => {
    expect((await login(body)).status).toBe(400);
  });
});

describe('POST /api/auth/logout', () => {
  it('clears the session cookie', async () => {
    const res = await request(app).post('/api/auth/logout');
    expect(res.status).toBe(200);
    expect(sessionCookie(res)).toMatch(/session=;/); // emptied, and already expired
  });
});

// /me does nothing but sit behind requireAuth, so it exercises every branch of the middleware.
describe('requireAuth (via GET /api/auth/me)', () => {
  const me = (cookie?: string) => request(app).get('/api/auth/me').set('Cookie', cookie ?? '');
  const tokenWith = (secret: string, options: jwt.SignOptions = { expiresIn: '1h' }) => `session=${jwt.sign({ userId: user.id }, secret, options)}`;

  it('lets a valid session through', async () => {
    expect((await me(user.cookie)).status).toBe(200);
  });

  it('rejects a request with no cookie', async () => {
    const res = await me();
    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: 'Not authenticated' });
  });

  it('rejects a token signed with a different secret', async () => {
    expect((await me(tokenWith('not-the-real-secret'))).status).toBe(401);
  });

  it('rejects an expired token', async () => {
    expect((await me(tokenWith(process.env.JWT_SECRET!, { expiresIn: -10 }))).status).toBe(401);
  });

  it('rejects a token that was tampered with', async () => {
    expect((await me(`${user.cookie}x`)).status).toBe(401);
  });

  it('rejects garbage in the cookie', async () => {
    expect((await me('session=not.a.jwt')).status).toBe(401);
  });
});
