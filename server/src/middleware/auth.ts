import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';

export interface AuthedRequest extends Request {
  userId?: number;
}

const jwtSecretEnv = process.env.JWT_SECRET;
if (!jwtSecretEnv) {
  throw new Error('JWT_SECRET is not set — copy .env.example to .env and fill it in.');
}
const JWT_SECRET: string = jwtSecretEnv;

export function signSession(userId: number): string {
  return jwt.sign({ userId }, JWT_SECRET, { expiresIn: '7d' });
}

/**
 * Reads the session JWT from an httpOnly cookie (set at login), verifies it,
 * and attaches the user id to the request. 401s rather than throwing, since
 * an expired/missing session is an expected, routine case, not a bug.
 */
export function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const token = req.cookies?.session;
  if (!token) {
    res.status(401).json({ error: 'Not authenticated' });
    return;
  }

  try {
    const payload = jwt.verify(token, JWT_SECRET) as unknown as { userId: number };
    req.userId = payload.userId;
    next();
  } catch {
    res.status(401).json({ error: 'Session expired or invalid' });
  }
}
