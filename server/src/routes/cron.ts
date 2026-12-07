import { Router } from 'express';
import { sendDueReminders } from '../jobs/reminders';
import { requireCronSecret } from '../middleware/cronAuth';
import { resetDemoData } from '../seed/demoData';

export const cronRouter = Router();

cronRouter.use(requireCronSecret);

/** Daily: email a reminder for each interview happening tomorrow. */
cronRouter.get('/reminders', async (_req, res) => {
  await sendDueReminders();
  res.json({ ok: true });
});

/** Nightly: put the public demo account back to its seeded state. */
cronRouter.get('/reset-demo', async (_req, res) => {
  await resetDemoData();
  res.json({ ok: true });
});
