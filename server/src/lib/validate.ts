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
