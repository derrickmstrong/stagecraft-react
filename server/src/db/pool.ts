import { Pool } from 'pg';

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL is not set — copy .env.example to .env and fill it in.');
}

// A single shared pool. Neon's free tier compute suspends after inactivity;
// the pool just reconnects on the next query, which costs a sub-second to
// low-single-digit-second delay on a cold start — not an error to handle.
export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
