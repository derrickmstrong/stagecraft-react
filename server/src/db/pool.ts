import { Pool, types } from 'pg';

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL is not set — copy .env.example to .env and fill it in.');
}

// Return Postgres `date` columns as plain 'YYYY-MM-DD' strings. By default pg
// builds a JS Date at local midnight, which JSON turns into a UTC timestamp
// that can land on the wrong calendar day (and prints badly in emails).
types.setTypeParser(types.builtins.DATE, (value) => value);

// A single shared pool. Neon's free tier compute suspends after inactivity;
// the pool just reconnects on the next query, which costs a sub-second to
// low-single-digit-second delay on a cold start — not an error to handle.
export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
  // Small on purpose: many function instances may run at once, and each holds its own pool.
  max: 5,
});
