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

const SECRET = 'test-cron-secret';
const call = (path: string, authorization?: string) =>
  request(app).get(`/api/cron/${path}`).set('Authorization', authorization ?? '');
const ROUTES = ['reminders', 'reset-demo'];

let alice: Awaited<ReturnType<typeof createUser>>;
beforeAll(async () => {
  alice = await createUser();
});
beforeEach(() => {
  process.env.CRON_SECRET = SECRET;
  vi.mocked(sendEmail).mockClear();
});
afterAll(teardown);

describe('who may call /api/cron/*', () => {
  it.each(ROUTES)('%s: rejects a request with no secret', async (path) => {
    expect((await call(path)).status).toBe(401);
  });

  it.each(ROUTES)('%s: rejects the wrong secret, including a near miss', async (path) => {
    expect((await call(path, 'Bearer wrong')).status).toBe(401);
    expect((await call(path, `Bearer ${SECRET}x`)).status).toBe(401);
    expect((await call(path, SECRET)).status).toBe(401); // missing "Bearer "
  });

  it.each(ROUTES)('%s: lets nothing through when CRON_SECRET is not configured', async (path) => {
    delete process.env.CRON_SECRET;
    expect((await call(path, 'Bearer undefined')).status).toBe(401);
    expect((await call(path, 'Bearer ')).status).toBe(401);
    expect((await call(path)).status).toBe(401);
  });

  it('does not run the job for a rejected request', async () => {
    await pool.query(
      `insert into applications (user_id, company, role, date_applied, interview_date)
       values ($1, 'SoonCo', 'Engineer', current_date, current_date + 1)`,
      [alice.id],
    );
    await call('reminders', 'Bearer wrong');
    expect(sendEmail).not.toHaveBeenCalled();
  });
});

describe('GET /api/cron/reminders', () => {
  it("emails the owner about tomorrow's interview", async () => {
    await pool.query('delete from applications where user_id = $1', [alice.id]);
    await pool.query(
      `insert into applications (user_id, company, role, date_applied, interview_date)
       values ($1, 'SoonCo', 'Engineer', current_date, current_date + 1)`,
      [alice.id],
    );
    const res = await call('reminders', `Bearer ${SECRET}`);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true });
    expect(sendEmail).toHaveBeenCalledWith(alice.email, 'Reminder: interview with SoonCo coming up', expect.any(String));
  });
});

describe('GET /api/cron/reset-demo', () => {
  it("puts the demo account back to its seeded state", async () => {
    await call('reset-demo', `Bearer ${SECRET}`); // makes sure a demo user exists
    await request(app).post('/api/demo/applications').send({ company: 'Vandal Co', role: 'x', date_applied: '2026-05-01' });
    expect((await request(app).get('/api/demo/applications')).body).toHaveLength(7);

    const res = await call('reset-demo', `Bearer ${SECRET}`);
    expect(res.status).toBe(200);
    const { body } = await request(app).get('/api/demo/applications');
    expect(body).toHaveLength(6);
    expect(body.map((a: { company: string }) => a.company)).not.toContain('Vandal Co');
  });
});
