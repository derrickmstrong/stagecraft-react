import bcrypt from 'bcrypt';
import { Router } from 'express';
import { pool } from '../db/pool';
import { requireAuth, signSession } from '../middleware/auth';
import { loginLimiter } from '../middleware/rateLimit';

export const authRouter = Router();

/**
 * This app has exactly one real user — there's no public signup route on
 * purpose. The account is created once via `npm run seed:owner` (see
 * src/seed/seedOwner.ts), using a password only Derrick knows.
 */
authRouter.post('/login', loginLimiter, async (req, res) => {
  const { email, password } = req.body as { email?: string; password?: string };

  // typeof matters: a JSON body can hold numbers or arrays, which would reach bcrypt or Postgres as the wrong type.
  if (typeof email !== 'string' || typeof password !== 'string' || !email || !password) {
    res.status(400).json({ error: 'Email and password are required' });
    return;
  }

  const { rows } = await pool.query(
    'select id, password_hash from users where email = $1',
    [email],
  );
  const user = rows[0];

  // Compare against a dummy hash when no user is found, so the response
  // time doesn't leak whether the email exists (a cheap, real mitigation
  // against user enumeration via timing).
  const hash = user?.password_hash ?? '$2b$10$invalidinvalidinvalidinvalidinvalidinvalidinvalidinva';
  const valid = await bcrypt.compare(password, hash);

  if (!user || !valid) {
    res.status(401).json({ error: 'Invalid email or password' });
    return;
  }

  const token = signSession(user.id);
  res.cookie('session', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
  res.json({ ok: true });
});

authRouter.post('/logout', (_req, res) => {
  res.clearCookie('session');
  res.json({ ok: true });
});

// Lets the client ask "am I signed in?" on page load. requireAuth does the
// work: it 401s without a valid session cookie, so reaching the handler is the answer.
authRouter.get('/me', requireAuth, (_req, res) => res.json({ ok: true }));
