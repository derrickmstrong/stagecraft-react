import bcrypt from 'bcrypt';
import crypto from 'crypto';
import { pool } from '../db/pool';

const DEMO_EMAIL = 'demo@stagecraft.dev';

const FICTIONAL_APPLICATIONS = [
  { company: 'Nimbus Analytics', role: 'Senior Frontend Engineer', status: 'Interview', daysAgo: 18, interviewInDays: 3 },
  { company: 'Riverton Software', role: 'Staff Engineer', status: 'Phone Screen', daysAgo: 11, interviewInDays: null },
  { company: 'Lighthouse Systems', role: 'Full Stack Engineer', status: 'Applied', daysAgo: 4, interviewInDays: null },
  { company: 'Quarryfield Labs', role: 'Senior Full Stack Engineer', status: 'Offer', daysAgo: 29, interviewInDays: null },
  { company: 'Driftwood Technologies', role: 'Frontend Engineer', status: 'Rejected', daysAgo: 40, interviewInDays: null },
  { company: 'Northbeam Digital', role: 'Staff Frontend Engineer', status: 'Phone Screen', daysAgo: 7, interviewInDays: null },
] as const;

function daysFromToday(offset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return d.toISOString().slice(0, 10);
}

/**
 * Wipes and re-seeds the demo account's data. Used both by the one-off
 * `npm run seed:demo` script and by the nightly reset cron job, so a
 * visitor clicking around the public /demo route never leaves it messy
 * for the next person.
 */
export async function resetDemoData(): Promise<void> {
  const randomHash = await bcrypt.hash(crypto.randomBytes(32).toString('hex'), 10);

  const { rows } = await pool.query(
    `insert into users (email, password_hash, is_demo)
     values ($1, $2, true)
     on conflict (email) do update set password_hash = excluded.password_hash
     returning id`,
    [DEMO_EMAIL, randomHash],
  );
  const demoUserId = rows[0].id;

  await pool.query('delete from applications where user_id = $1', [demoUserId]);

  for (const app of FICTIONAL_APPLICATIONS) {
    await pool.query(
      `insert into applications (user_id, company, role, status, date_applied, interview_date, notes)
       values ($1, $2, $3, $4, $5, $6, $7)`,
      [
        demoUserId,
        app.company,
        app.role,
        app.status,
        daysFromToday(-app.daysAgo),
        app.interviewInDays === null ? null : daysFromToday(app.interviewInDays),
        'Seeded demo data.',
      ],
    );
  }
}
