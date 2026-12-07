import { Router } from 'express';
import { pool } from '../db/pool';
import { AuthedRequest, requireAuth } from '../middleware/auth';
import { applicationConfirmationEmail, sendEmail } from '../lib/email';
import { DATE_ERROR, hasBadDate, rejectBadId, STATUS_ERROR, STATUSES, Status } from '../lib/validate';

export const applicationsRouter = Router();

applicationsRouter.use(requireAuth);
applicationsRouter.param('id', rejectBadId);

/**
 * List the signed-in user's applications. Supports ?status=X to filter to
 * one pipeline stage, and ?sort=date_applied|interview_date with an
 * optional ?dir=asc|desc (defaults to date_applied desc — most recent
 * activity first).
 */
applicationsRouter.get('/', async (req: AuthedRequest, res) => {
  const { status, sort = 'date_applied', dir = 'desc' } = req.query as Record<string, string>;

  const sortColumn = sort === 'interview_date' ? 'interview_date' : 'date_applied';
  const direction = dir === 'asc' ? 'asc' : 'desc';

  const params: unknown[] = [req.userId];
  let where = 'user_id = $1';
  if (status && STATUSES.includes(status as Status)) {
    params.push(status);
    where += ` and status = $${params.length}`;
  }

  const { rows } = await pool.query(
    `select id, company, role, status, date_applied, interview_date, notes, created_at, updated_at
     from applications
     where ${where}
     order by ${sortColumn} ${direction} nulls last`,
    params,
  );
  res.json(rows);
});

applicationsRouter.post('/', async (req: AuthedRequest, res) => {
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
    [req.userId, company, role, status ?? null, date_applied, interview_date ?? null, notes ?? null],
  );
  const application = rows[0];

  // Confirmation email is best-effort: a failed send shouldn't fail the
  // request that created the record.
  const { rows: userRows } = await pool.query('select email from users where id = $1', [req.userId]);
  const email = applicationConfirmationEmail(application.company, application.role);
  sendEmail(userRows[0].email, email.subject, email.html).catch((err) =>
    console.error('[applications] confirmation email failed', err),
  );

  res.status(201).json(application);
});

applicationsRouter.patch('/:id', async (req: AuthedRequest, res) => {
  const { id } = req.params;
  const { company, role, status, date_applied, interview_date, notes } = req.body as {
    company?: string;
    role?: string;
    status?: Status;
    date_applied?: string;
    interview_date?: string | null;
    notes?: string | null;
  };

  if (status && !STATUSES.includes(status)) {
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
    [company ?? null, role ?? null, status ?? null, date_applied ?? null, interview_date ?? null, notes ?? null, id, req.userId],
  );

  if (rows.length === 0) {
    res.status(404).json({ error: 'Application not found' });
    return;
  }
  res.json(rows[0]);
});

applicationsRouter.delete('/:id', async (req: AuthedRequest, res) => {
  const { rowCount } = await pool.query(
    'delete from applications where id = $1 and user_id = $2',
    [req.params.id, req.userId],
  );
  if (rowCount === 0) {
    res.status(404).json({ error: 'Application not found' });
    return;
  }
  res.status(204).send();
});
