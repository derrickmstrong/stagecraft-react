import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { app } from '../src/app';
import { pool } from '../src/db/pool';
import { sendEmail } from '../src/lib/email';
import { createUser, teardown } from './helpers';

// Keep the real email templates, but never send anything.
vi.mock('../src/lib/email', async (original) => ({
  ...(await original<typeof import('../src/lib/email')>()),
  sendEmail: vi.fn().mockResolvedValue(undefined),
}));

type User = Awaited<ReturnType<typeof createUser>>;
let alice: User;
let bob: User;

beforeAll(async () => {
  [alice, bob] = await Promise.all([createUser(), createUser()]);
});
beforeEach(async () => {
  vi.mocked(sendEmail).mockClear();
  await pool.query('delete from applications where user_id = any($1)', [[alice.id, bob.id]]);
});
afterAll(teardown);

const call = (user: User, method: 'get' | 'post' | 'patch' | 'delete', path = '') =>
  request(app)[method](`/api/applications${path}`).set('Cookie', user.cookie);
const create = (user: User, fields: object = {}) =>
  call(user, 'post').send({ company: 'Acme', role: 'Engineer', date_applied: '2026-03-01', ...fields });
const companies = (res: request.Response) => res.body.map((a: { company: string }) => a.company);
const NOT_FOUND = 999999;

describe('every route needs a session', () => {
  it.each([
    ['get', ''],
    ['post', ''],
    ['patch', '/1'],
    ['delete', '/1'],
  ] as const)('%s %s -> 401 without a cookie', async (method, path) => {
    const res = await request(app)[method](`/api/applications${path}`);
    expect(res.status).toBe(401);
  });
});

describe('POST /api/applications', () => {
  it('creates a record, defaulting to the first status, with dates as plain YYYY-MM-DD', async () => {
    const res = await create(alice, { interview_date: '2026-04-10', notes: 'Referred' });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      company: 'Acme',
      role: 'Engineer',
      status: 'Applied',
      date_applied: '2026-03-01', // not an ISO timestamp that could shift a day
      interview_date: '2026-04-10',
      notes: 'Referred',
    });
    expect((await call(alice, 'get')).body).toHaveLength(1);
  });

  it.each([{ company: '' }, { role: '' }, { date_applied: '' }])('requires company, role and date_applied (%j)', async (blank) => {
    expect((await create(alice, blank)).status).toBe(400);
  });

  it('rejects a status that is not in the pipeline', async () => {
    const res = await create(alice, { status: 'Ghosted' });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/status must be one of/);
  });

  it('emails the owner a confirmation', async () => {
    await create(alice);
    expect(sendEmail).toHaveBeenCalledWith(alice.email, 'Logged: Engineer at Acme', expect.stringContaining('Acme'));
  });

  it('still succeeds when the confirmation email fails', async () => {
    vi.mocked(sendEmail).mockRejectedValueOnce(new Error('Resend is down'));
    expect((await create(alice)).status).toBe(201);
  });
});

describe('GET /api/applications', () => {
  beforeEach(async () => {
    await create(alice, { company: 'Early', date_applied: '2026-01-01', status: 'Interview', interview_date: '2026-05-01' });
    await create(alice, { company: 'Late', date_applied: '2026-03-01', status: 'Interview', interview_date: '2026-04-01' });
    await create(alice, { company: 'NoInterview', date_applied: '2026-02-01', status: 'Applied' });
  });

  it('lists the newest applications first by default', async () => {
    expect(companies(await call(alice, 'get'))).toEqual(['Late', 'NoInterview', 'Early']);
  });

  it('filters by status', async () => {
    expect(companies(await call(alice, 'get', '?status=Interview')).sort()).toEqual(['Early', 'Late']);
  });

  it('ignores a status that is not in the pipeline', async () => {
    expect(await call(alice, 'get', '?status=Ghosted')).toMatchObject({ status: 200, body: { length: 3 } });
  });

  it('sorts by interview date in either direction, with blanks last', async () => {
    expect(companies(await call(alice, 'get', '?sort=interview_date&dir=asc'))).toEqual(['Late', 'Early', 'NoInterview']);
    expect(companies(await call(alice, 'get', '?sort=interview_date&dir=desc'))).toEqual(['Early', 'Late', 'NoInterview']);
  });

  it('only sorts by known columns, so a crafted sort value cannot reach the SQL', async () => {
    const res = await call(alice, 'get', '?sort=date_applied;drop table users&dir=asc;--');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(3);
  });
});

describe('PATCH /api/applications/:id', () => {
  it('changes only the fields it is given', async () => {
    const { body: before } = await create(alice, { interview_date: '2026-04-10' });
    const res = await call(alice, 'patch', `/${before.id}`).send({ role: 'Staff Engineer', interview_date: '2026-04-10' });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ company: 'Acme', role: 'Staff Engineer', status: 'Applied', interview_date: '2026-04-10' });
  });

  it('moves a record to another status', async () => {
    const { body: before } = await create(alice);
    const res = await call(alice, 'patch', `/${before.id}`).send({ status: 'Offer' });
    expect(res.body.status).toBe('Offer');
  });

  it('clears the interview date when it is left out, which is why clients send the whole record', async () => {
    const { body: before } = await create(alice, { interview_date: '2026-04-10' });
    const res = await call(alice, 'patch', `/${before.id}`).send({ role: 'Staff Engineer' });
    expect(res.body.interview_date).toBeNull();
  });

  it('bumps updated_at', async () => {
    const { body: before } = await create(alice);
    await new Promise((resolve) => setTimeout(resolve, 20));
    const res = await call(alice, 'patch', `/${before.id}`).send({ notes: 'Hello' });
    expect(new Date(res.body.updated_at).getTime()).toBeGreaterThan(new Date(before.updated_at).getTime());
  });

  it('rejects a status that is not in the pipeline', async () => {
    const { body: before } = await create(alice);
    expect((await call(alice, 'patch', `/${before.id}`).send({ status: 'Ghosted' })).status).toBe(400);
  });

  it('says 404 for a record that does not exist', async () => {
    expect((await call(alice, 'patch', `/${NOT_FOUND}`).send({ role: 'x' })).status).toBe(404);
  });
});

describe('DELETE /api/applications/:id', () => {
  it('deletes a record', async () => {
    const { body } = await create(alice);
    expect((await call(alice, 'delete', `/${body.id}`)).status).toBe(204);
    expect((await call(alice, 'get')).body).toHaveLength(0);
  });

  it('says 404 for a record that does not exist', async () => {
    expect((await call(alice, 'delete', `/${NOT_FOUND}`)).status).toBe(404);
  });
});

// Dates must be real calendar days in YYYY-MM-DD form. Without this check Postgres throws.
describe('dates that are not real dates', () => {
  it.each(['banana', '2026-02-30', '2026-13-01', '03/01/2026', 20260301])('rejects %s, on create and on edit', async (bad) => {
    expect((await create(alice, { date_applied: bad })).status).toBe(400);
    expect((await create(alice, { interview_date: bad })).status).toBe(400);
    const { body } = await create(alice);
    expect((await call(alice, 'patch', `/${body.id}`).send({ date_applied: bad })).status).toBe(400);
    expect((await call(alice, 'patch', `/${body.id}`).send({ interview_date: bad })).status).toBe(400);
  });

  it('accepts a leap day, and a null interview date means "none"', async () => {
    expect((await create(alice, { date_applied: '2028-02-29', interview_date: null })).status).toBe(201);
  });
});

// Ids are Postgres integers. Anything else cannot match a record, so it is a plain 404.
describe('ids that cannot match a record', () => {
  it.each(['abc', '1.5', '-1', '0', '99999999999'])('PATCH and DELETE with id %s answer 404', async (id) => {
    expect((await call(alice, 'patch', `/${id}`).send({ role: 'x' })).status).toBe(404);
    expect((await call(alice, 'delete', `/${id}`)).status).toBe(404);
  });
});

// The most important tests here: one user must never see or change another's data.
describe('isolation between users', () => {
  it("never lists another user's records", async () => {
    await create(alice, { company: 'AliceCo' });
    await create(bob, { company: 'BobCo' });
    expect(companies(await call(alice, 'get'))).toEqual(['AliceCo']);
    expect(companies(await call(bob, 'get'))).toEqual(['BobCo']);
  });

  it("cannot edit another user's record, and the record is left alone", async () => {
    const { body: mine } = await create(alice, { company: 'AliceCo' });
    const res = await call(bob, 'patch', `/${mine.id}`).send({ company: 'Hijacked', status: 'Rejected' });
    expect(res.status).toBe(404); // 404, not 403: bob learns nothing about whether the id exists
    expect((await call(alice, 'get')).body[0]).toMatchObject({ company: 'AliceCo', status: 'Applied' });
  });

  it("cannot delete another user's record, and the record survives", async () => {
    const { body: mine } = await create(alice);
    expect((await call(bob, 'delete', `/${mine.id}`)).status).toBe(404);
    expect((await call(alice, 'get')).body).toHaveLength(1);
  });
});
