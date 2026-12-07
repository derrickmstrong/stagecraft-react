import { Router } from 'express';
import { pool } from '../db/pool';
import { DATE_ERROR, hasBadDate, rejectBadId, STATUS_ERROR, STATUSES, Status } from '../lib/validate';

export const demoRouter = Router();
demoRouter.param('id', rejectBadId);

/**
 * Publicly browsable, no auth required — deliberately separate from the
 * real applications routes. Scoped to the single seeded demo user so a
 * visitor can see (and poke at) a realistic board without ever touching
 * Derrick's real data. Reset nightly by the same scheduled-job
 * infrastructure used for interview reminders — see src/jobs/resetDemo.ts.
 */
async function demoUserId(): Promise<number> {
  const { rows } = await pool.query('select id from users where is_demo = true limit 1');
  if (rows.length === 0) {
    throw new Error('No demo user seeded — run `npm run seed:demo` first.');
  }
  return rows[0].id;
}

demoRouter.get('/applications', async (_req, res) => {
  const userId = await demoUserId();
  const { rows } = await pool.query(
    `select id, company, role, status, date_applied, interview_date, notes, created_at, updated_at
     from applications where user_id = $1
     order by date_applied desc`,
    [userId],
  );
  res.json(rows);
});

demoRouter.post('/applications', async (req, res) => {
  const userId = await demoUserId();
  const { company, role, status, date_applied, interview_date, notes } = req.body as {
    company?: string;
    role?: string;
    status?: Status;
    date_applied?: string;
    interview_date?: string | null;
    notes?: string | null;
  };

  if (!company || !role || !date_applied) {
    res.status(400).json({ error: 'company, role, and date_applied are required' });
    return;
  }
  if (status && !STATUSES.includes(status)) {
    res.status(400).json({ error: STATUS_ERROR });
    return;
  }
  if (hasBadDate(req.body)) {
    res.status(400).json({ error: DATE_ERROR });
    return;
  }

  const { rows } = await pool.query(
    `insert into applications (user_id, company, role, status, date_applied, interview_date, notes)
     values ($1, $2, $3, coalesce($4, 'Applied'), $5, $6, $7)
     returning id, company, role, status, date_applied, interview_date, notes, created_at, updated_at`,
    [userId, company, role, status ?? null, date_applied, interview_date ?? null, notes ?? null],
  );
  res.status(201).json(rows[0]);
});

demoRouter.patch('/applications/:id', async (req, res) => {
  const userId = await demoUserId();
  const { company, role, status, date_applied, interview_date, notes } = req.body as Record<string, string | null | undefined>;
  if (status && !STATUSES.includes(status as Status)) {
    res.status(400).json({ error: STATUS_ERROR });
    return;
  }
  if (hasBadDate(req.body)) {
    res.status(400).json({ error: DATE_ERROR });
    return;
  }

  const { rows } = await pool.query(
    `update applications set
       company = coalesce($1, company),
       role = coalesce($2, role),
       status = coalesce($3, status),
       date_applied = coalesce($4, date_applied),
       interview_date = $5,
       notes = coalesce($6, notes),
       updated_at = now()
     where id = $7 and user_id = $8
     returning id, company, role, status, date_applied, interview_date, notes, created_at, updated_at`,
    [company ?? null, role ?? null, status ?? null, date_applied ?? null, interview_date ?? null, notes ?? null, req.params.id, userId],
  );

  if (rows.length === 0) {
    res.status(404).json({ error: 'Application not found' });
    return;
  }
  res.json(rows[0]);
});

demoRouter.delete('/applications/:id', async (req, res) => {
  const userId = await demoUserId();
  const { rowCount } = await pool.query(
    'delete from applications where id = $1 and user_id = $2',
    [req.params.id, userId],
  );
  if (rowCount === 0) {
    res.status(404).json({ error: 'Application not found' });
    return;
  }
  res.status(204).send();
});
