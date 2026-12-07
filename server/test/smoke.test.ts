import request from 'supertest';
import { afterAll, describe, expect, it } from 'vitest';
import defaultExport, { app } from '../src/app';
import { pool } from '../src/db/pool';

afterAll(() => pool.end());

describe('test harness', () => {
  it('serves the app without starting a server', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true });
  });

  it('also exports the app as the default, which is what Vercel runs', () => {
    expect(defaultExport).toBe(app);
  });

  it('reaches the migrated test database', async () => {
    const { rows } = await pool.query(
      `select to_regclass('public.users') as users, to_regclass('public.applications') as applications`,
    );
    expect(rows[0]).toEqual({ users: 'users', applications: 'applications' });
  });
});
