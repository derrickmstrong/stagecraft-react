import 'dotenv/config'; // must load before anything that reads process.env
import { app } from './app';
import { startReminderJob } from './jobs/reminders';
import { startDemoResetJob } from './jobs/resetDemo';

const port = Number(process.env.PORT ?? 4000);
app.listen(port, () => {
  console.log(`Stagecraft API listening on :${port}`);
  startReminderJob();
  startDemoResetJob();
});
