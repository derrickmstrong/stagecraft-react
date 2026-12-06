import 'dotenv/config';
import bcrypt from 'bcrypt';
import { pool } from '../db/pool';

/**
 * One-time setup for the single real account. Run with:
 *   OWNER_EMAIL=you@example.com OWNER_PASSWORD='a-real-password' npm run seed:owner
 * There is no signup route — this script is the only way the owner
 * account gets created, which is the point.
 */
async function main() {
  const email = process.env.OWNER_EMAIL;
  const password = process.env.OWNER_PASSWORD;

  if (!email || !password) {
    console.error('Set OWNER_EMAIL and OWNER_PASSWORD environment variables and re-run.');
    process.exit(1);
  }

  const hash = await bcrypt.hash(password, 10);
  await pool.query(
    `insert into users (email, password_hash, is_demo)
     values ($1, $2, false)
     on conflict (email) do update set password_hash = excluded.password_hash`,
    [email, hash],
  );

  console.log(`Owner account ready for ${email}.`);
  await pool.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
