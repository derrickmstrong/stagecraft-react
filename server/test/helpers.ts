import bcrypt from 'bcrypt';
import { randomUUID } from 'node:crypto';
import { pool } from '../src/db/pool';
import { signSession } from '../src/middleware/auth';

const created: number[] = [];

// A real row in the test database. `cookie` is a valid session for it, ready
// for supertest's .set('Cookie', cookie). Everything created is deleted by
// teardown() (applications go with their user, via ON DELETE CASCADE).
export async function createUser({ password = 'correct-horse', demo = false } = {}) {
  const email = `test-${randomUUID()}@example.test`;
  const hash = await bcrypt.hash(password, 4); // cheap rounds: speed matters more than strength here
  const { rows } = await pool.query(
    'insert into users (email, password_hash, is_demo) values ($1, $2, $3) returning id',
    [email, hash, demo],
  );
  const id: number = rows[0].id;
  created.push(id);
  return { id, email, password, cookie: `session=${signSession(id)}` };
}

export async function teardown() {
  if (created.length) await pool.query('delete from users where id = any($1)', [created]);
  await pool.end();
}
