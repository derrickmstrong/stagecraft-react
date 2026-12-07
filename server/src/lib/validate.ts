import { RequestParamHandler } from 'express';

export const STATUSES = ['Applied', 'Phone Screen', 'Interview', 'Offer', 'Rejected'] as const;
export type Status = (typeof STATUSES)[number];
export const STATUS_ERROR = `status must be one of ${STATUSES.join(', ')}`;

/**
 * Ids are Postgres integers. Anything else ('abc', 1.5, 99999999999) can't
 * match a record, so answer 404 here instead of letting the query throw.
 * Attach with router.param('id', rejectBadId).
 */
export const rejectBadId: RequestParamHandler = (_req, res, next, id) => {
  const n = Number(id);
  if (Number.isInteger(n) && n > 0 && n <= 2147483647) {
    next();
    return;
  }
  res.status(404).json({ error: 'Application not found' });
};

export const DATE_ERROR = 'date_applied and interview_date must be real dates in YYYY-MM-DD form';

// JS rolls '2026-02-30' over to March 2, so check the date survives a round trip.
const isDate = (value: unknown): boolean => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
};

/** True when a date field is present but not a real date. null means "no date" and is fine. */
export const hasBadDate = ({ date_applied, interview_date }: { date_applied?: unknown; interview_date?: unknown }) =>
  [date_applied, interview_date].some((value) => value != null && !isDate(value));
