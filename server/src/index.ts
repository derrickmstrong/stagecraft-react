import 'dotenv/config';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import { applicationsRouter } from './routes/applications';
import { authRouter } from './routes/auth';
import { demoRouter } from './routes/demo';
import { startReminderJob } from './jobs/reminders';
import { startDemoResetJob } from './jobs/resetDemo';

const app = express();

app.use(cors({ origin: process.env.CLIENT_ORIGIN ?? 'http://localhost:5173', credentials: true }));
app.use(express.json());
app.use(cookieParser());

app.get('/api/health', (_req, res) => res.json({ ok: true }));

app.use('/api/auth', authRouter);
app.use('/api/applications', applicationsRouter);
app.use('/api/demo', demoRouter);

const port = Number(process.env.PORT ?? 4000);
app.listen(port, () => {
  console.log(`Stagecraft API listening on :${port}`);
  startReminderJob();
  startDemoResetJob();
});
