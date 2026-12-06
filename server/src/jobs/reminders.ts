import cron from 'node-cron';
import { pool } from '../db/pool';
import { interviewReminderEmail, sendEmail } from '../lib/email';

/**
 * Runs once a day. Finds applications (belonging to real, non-demo users)
 * with an interview tomorrow, skips any that already have a logged
 * 'interview_reminder' send for that application, emails the owner, and
 * logs it — so a server restart or a re-run never double-sends.
 */
async function sendDueReminders(): Promise<void> {
  const { rows } = await pool.query(`
    select a.id, a.company, a.role, a.interview_date, u.email
    from applications a
    join users u on u.id = a.user_id
    where u.is_demo = false
      and a.interview_date = (current_date + interval '1 day')::date
      and not exists (
        select 1 from reminder_log r
        where r.application_id = a.id and r.kind = 'interview_reminder'
      )
  `);

  for (const row of rows) {
    const email = interviewReminderEmail(row.company, row.role, row.interview_date);
    try {
      await sendEmail(row.email, email.subject, email.html);
      await pool.query(
        `insert into reminder_log (application_id, kind) values ($1, 'interview_reminder')`,
        [row.id],
      );
    } catch (err) {
      console.error(`[reminders] failed to send for application ${row.id}`, err);
    }
  }
}

/** Runs every day at 7am server time. */
export function startReminderJob(): void {
  cron.schedule('0 7 * * *', () => {
    sendDueReminders().catch((err) => console.error('[reminders] job failed', err));
  });
}

// Exported for manual/local testing: `ts-node -e "require('./src/jobs/reminders').sendDueReminders()"`
export { sendDueReminders };
