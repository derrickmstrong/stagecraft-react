import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { pool } from '../src/db/pool';
import { sendDueReminders } from '../src/jobs/reminders';
import { sendEmail } from '../src/lib/email';
import { createUser, teardown } from './helpers';

// Keep the real email templates, but never send anything.
vi.mock('../src/lib/email', async (original) => ({
  ...(await original<typeof import('../src/lib/email')>()),
  sendEmail: vi.fn(),
}));

type User = Awaited<ReturnType<typeof createUser>>;
let alice: User;
let demoUser: User;

beforeAll(async () => {
  [alice, demoUser] = await Promise.all([createUser(), createUser({ demo: true })]);
});
beforeEach(async () => {
  vi.mocked(sendEmail).mockReset().mockResolvedValue(undefined);
  await pool.query('delete from applications where user_id = any($1)', [[alice.id, demoUser.id]]); // reminder_log rows go with them
});
afterAll(teardown);

// interview_date is set in SQL relative to the database's own "today", the
// same clock the job uses, so "tomorrow" means the same thing to both.
const addApplication = async (user: User, company: string, interviewInDays: number) =>
  (
    await pool.query(
      `insert into applications (user_id, company, role, date_applied, interview_date)
       values ($1, $2, 'Engineer', current_date, current_date + $3::int) returning id, interview_date`,
      [user.id, company, interviewInDays],
    )
  ).rows[0];
const subjectsSentTo = (user: User) =>
  vi.mocked(sendEmail).mock.calls.filter(([to]) => to === user.email).map(([, subject]) => subject);
const loggedFor = async (user: User) =>
  (
    await pool.query(
      `select count(*)::int as n from reminder_log r join applications a on a.id = r.application_id where a.user_id = $1`,
      [user.id],
    )
  ).rows[0].n;

describe('sendDueReminders', () => {
  it("emails the owner about tomorrow's interview, with the date as YYYY-MM-DD", async () => {
    const { interview_date } = await addApplication(alice, 'SoonCo', 1);
    await sendDueReminders();
    expect(sendEmail).toHaveBeenCalledWith(alice.email, 'Reminder: interview with SoonCo coming up', expect.stringContaining(interview_date));
    expect(interview_date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('ignores interviews on any other day', async () => {
    await addApplication(alice, 'TodayCo', 0);
    await addApplication(alice, 'LaterCo', 2);
    await addApplication(alice, 'PastCo', -1);
    await sendDueReminders();
    expect(subjectsSentTo(alice)).toEqual([]);
  });

  it('never emails for the demo account', async () => {
    await addApplication(demoUser, 'DemoCo', 1);
    await sendDueReminders();
    expect(subjectsSentTo(demoUser)).toEqual([]);
  });

  it('sends each reminder only once, however many times the job runs', async () => {
    await addApplication(alice, 'SoonCo', 1);
    await sendDueReminders();
    await sendDueReminders();
    expect(subjectsSentTo(alice)).toHaveLength(1);
    expect(await loggedFor(alice)).toBe(1);
  });

  it('does not log a failed send, so the next run retries it; one failure does not block the others', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    await addApplication(alice, 'FailCo', 1);
    await addApplication(alice, 'OkCo', 1);
    vi.mocked(sendEmail).mockImplementation(async (_to, subject) => {
      if (subject.includes('FailCo')) throw new Error('Resend is down');
    });

    await sendDueReminders();
    expect(await loggedFor(alice)).toBe(1); // only OkCo

    vi.mocked(sendEmail).mockResolvedValue(undefined);
    await sendDueReminders();
    expect(subjectsSentTo(alice).filter((s) => s?.includes('FailCo'))).toHaveLength(2); // failed once, then delivered
    expect(await loggedFor(alice)).toBe(2);
  });
});
