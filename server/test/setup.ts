import { config, parse } from 'dotenv';
import { existsSync, readFileSync } from 'node:fs';

// Tests use the Neon "test" branch from .env.test, never the real .env.
// This runs before any test file imports the app, which reads these at import.
config({ path: '.env.test' });
delete process.env.RESEND_API_KEY; // no test can send a real email
process.env.LOGIN_RATE_LIMIT = '1000'; // so ordinary tests never trip the login limit; ratelimit.test.ts lowers it

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL missing: create server/.env.test (the Neon "test" branch).');
}
if (existsSync('.env') && parse(readFileSync('.env')).DATABASE_URL === process.env.DATABASE_URL) {
  throw new Error('.env.test points at the same database as .env. Refusing to run tests against it.');
}
