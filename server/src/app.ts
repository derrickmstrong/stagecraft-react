import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import { applicationsRouter } from './routes/applications';
import { authRouter } from './routes/auth';
import { cronRouter } from './routes/cron';
import { demoRouter } from './routes/demo';

// The configured app, with no listening and no scheduled jobs, so tests can
// import it. src/index.ts is the entrypoint that starts everything.
export const app = express();

app.use(cors({ origin: process.env.CLIENT_ORIGIN ?? 'http://localhost:5173', credentials: true }));
app.use(express.json());
app.use(cookieParser());

app.get('/api/health', (_req, res) => res.json({ ok: true }));

app.use('/api/auth', authRouter);
app.use('/api/applications', applicationsRouter);
app.use('/api/demo', demoRouter);
app.use('/api/cron', cronRouter);
