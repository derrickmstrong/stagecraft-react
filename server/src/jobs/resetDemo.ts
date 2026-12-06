import cron from 'node-cron';
import { resetDemoData } from '../seed/demoData';

/** Runs every night at 3am server time, so the public demo never gets stale or messy. */
export function startDemoResetJob(): void {
  cron.schedule('0 3 * * *', () => {
    resetDemoData().catch((err) => console.error('[demo-reset] job failed', err));
  });
}
