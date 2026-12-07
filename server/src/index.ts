import 'dotenv/config'; // must load before anything that reads process.env
import { app } from './app';

// Local development only. On Vercel the app is imported and run as a function,
// and the scheduled jobs are triggered through /api/cron/* (see routes/cron.ts).
const port = Number(process.env.PORT ?? 4000);
app.listen(port, () => console.log(`Stagecraft API listening on :${port}`));
