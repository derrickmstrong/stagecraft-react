import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { app } from '../src/app';
import { pool } from '../src/db/pool';
import { resetDemoData } from '../src/seed/demoData';
import { createUser, teardown } from './helpers';

type User = Awaited<ReturnType<typeof createUser>>;
let alice: User; // a real user whose data the demo must never touch
let demoId: number;
let aliceRecordId: number;

const demo = (method: 'get' | 'post' | 'patch' | 'delete', path = '') => request(app)[method](`/api/demo/applications${path}`);
const companies = (res: request.Response) => res.body.map((a: { company: string }) => a.company);
const aliceRecord = async () => (await pool.query('select company, status from applications where id = $1', [aliceRecordId])).rows[0];

beforeAll(async () => {
  alice = await createUser();
});
beforeEach(async () => {
  await resetDemoData(); // creates the demo user if this database has none, and restores the seed
  demoId = (await pool.query('select id from users where is_demo = true limit 1')).rows[0].id;
  await pool.query('delete from applications where user_id = $1', [alice.id]);
  aliceRecordId = (
    await pool.query(
      `insert into applications (user_id, company, role, date_applied) values ($1, 'RealCo', 'Engineer', '2026-01-01') returning id`,
      [alice.id],
    )
  ).rows[0].id;
});
afterAll(teardown);

describe('GET /api/demo/applications', () => {
  it('needs no sign-in and lists the seeded demo records, newest first', async () => {
    const res = await demo('get');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(6);
    const dates = res.body.map((a: { date_applied: string }) => a.date_applied);
    expect(dates).toEqual([...dates].sort().reverse());
    expect(dates[0]).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("never shows a real user's records", async () => {
    expect(companies(await demo('get'))).not.toContain('RealCo');
  });
});

describe('POST /api/demo/applications', () => {
  it('adds a record to the demo account only', async () => {
    const res = await demo('post').send({ company: 'Visitor Inc', role: 'Tester', date_applied: '2026-05-01' });
    expect(res.status).toBe(201);
    const { rows } = await pool.query('select user_id from applications where id = $1', [res.body.id]);
    expect(rows[0].user_id).toBe(demoId);
    expect((await pool.query('select count(*)::int as n from applications where user_id = $1', [alice.id])).rows[0].n).toBe(1);
  });

  it('requires company, role and date_applied', async () => {
    expect((await demo('post').send({ company: 'Visitor Inc' })).status).toBe(400);
  });
});

describe('PATCH and DELETE /api/demo/applications/:id', () => {
  it('lets a visitor edit and delete demo records', async () => {
    const { body } = await demo('get');
    const target = body[0];
    const patched = await demo('patch', `/${target.id}`).send({ status: 'Offer' });
    expect(patched.body.status).toBe('Offer');
    expect((await demo('delete', `/${target.id}`)).status).toBe(204);
    expect(await demo('get')).toMatchObject({ body: { length: 5 } });
  });

  it('says 404 for a record that does not exist', async () => {
    expect((await demo('patch', '/999999').send({ role: 'x' })).status).toBe(404);
    expect((await demo('delete', '/999999')).status).toBe(404);
  });

  // The most important demo tests: the public, unauthenticated routes must
  // not be a way into a real user's data, even by guessing an id.
  it("cannot edit a real user's record, and the record is left alone", async () => {
    const res = await demo('patch', `/${aliceRecordId}`).send({ company: 'Hijacked', status: 'Rejected' });
    expect(res.status).toBe(404);
    expect(await aliceRecord()).toEqual({ company: 'RealCo', status: 'Applied' });
  });

  it("cannot delete a real user's record, and the record survives", async () => {
    expect((await demo('delete', `/${aliceRecordId}`)).status).toBe(404);
    expect(await aliceRecord()).toBeDefined();
  });
});

describe('demo input that would break the database', () => {
  it('rejects a status that is not in the pipeline, on create and on edit', async () => {
    expect((await demo('post').send({ company: 'x', role: 'x', date_applied: '2026-05-01', status: 'Ghosted' })).status).toBe(400);
    const { body } = await demo('get');
    expect((await demo('patch', `/${body[0].id}`).send({ status: 'Ghosted' })).status).toBe(400);
  });

  it.each(['banana', '2026-02-30', 20260301])('rejects %s as a date, on create and on edit', async (bad) => {
    expect((await demo('post').send({ company: 'x', role: 'x', date_applied: bad })).status).toBe(400);
    expect((await demo('post').send({ company: 'x', role: 'x', date_applied: '2026-05-01', interview_date: bad })).status).toBe(400);
    const { body } = await demo('get');
    expect((await demo('patch', `/${body[0].id}`).send({ date_applied: bad })).status).toBe(400);
    expect((await demo('patch', `/${body[0].id}`).send({ interview_date: bad })).status).toBe(400);
  });

  it.each(['abc', '1.5', '-1', '0', '99999999999'])('PATCH and DELETE with id %s answer 404', async (id) => {
    expect((await demo('patch', `/${id}`).send({ role: 'x' })).status).toBe(404);
    expect((await demo('delete', `/${id}`)).status).toBe(404);
  });
});

describe('the nightly reset', () => {
  it("undoes whatever visitors did, and leaves real users' records alone", async () => {
    const seeded = companies(await demo('get')).sort();
    await demo('post').send({ company: 'Vandal Co', role: 'x', date_applied: '2026-05-01' });
    const { body } = await demo('get');
    await demo('delete', `/${body.find((a: { company: string }) => a.company === 'Nimbus Analytics').id}`);
    await demo('patch', `/${body.find((a: { company: string }) => a.company === 'Lighthouse Systems').id}`).send({ company: 'Renamed' });

    await resetDemoData();

    expect(companies(await demo('get')).sort()).toEqual(seeded);
    expect(await aliceRecord()).toEqual({ company: 'RealCo', status: 'Applied' });
  });

  it('never creates a second demo user', async () => {
    await resetDemoData();
    const { rows } = await pool.query(`select count(*)::int as n from users where email = 'demo@stagecraft.dev'`);
    expect(rows[0].n).toBe(1);
  });
});
