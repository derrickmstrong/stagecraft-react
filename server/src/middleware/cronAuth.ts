import { timingSafeEqual } from 'node:crypto';
import { NextFunction, Request, Response } from 'express';

/**
 * Only the scheduler may call /api/cron/*. Vercel Cron sends
 * `Authorization: Bearer $CRON_SECRET`. If CRON_SECRET isn't set at all,
 * nothing gets through (fail closed).
 */
export function requireCronSecret(req: Request, res: Response, next: NextFunction): void {
  const secret = process.env.CRON_SECRET;
  const given = Buffer.from(req.headers.authorization ?? '');
  const expected = Buffer.from(`Bearer ${secret}`);

  // timingSafeEqual needs equal lengths; the length itself isn't a secret worth hiding.
  if (secret && given.length === expected.length && timingSafeEqual(given, expected)) {
    next();
    return;
  }
  res.status(401).json({ error: 'Not authorized' });
}
