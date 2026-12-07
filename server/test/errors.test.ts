import request from 'supertest';
import { afterAll, describe, expect, it } from 'vitest';
import { app } from '../src/app';
import { pool } from '../src/db/pool';
import { resetDemoData } from '../src/seed/demoData';
import { teardown } from './helpers';

afterAll(teardown);

describe('an unexpected error inside a route', () => {
  // The demo routes throw when no demo user exists, which is the simplest real failure to cause.
  it('answers 500 instead of hanging or crashing, and the server keeps serving', async () => {
    await pool.query('delete from users where is_demo = true');
    const failed = await request(app).get('/api/demo/applications');
    expect(failed.status).toBe(500);

    await resetDemoData(); // puts the demo user back
    expect((await request(app).get('/api/demo/applications')).status).toBe(200);
  });
});
