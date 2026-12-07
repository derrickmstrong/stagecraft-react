import rateLimit from 'express-rate-limit';

/**
 * Slows down password guessing on the public login route. Only failed
 * attempts count, so signing in normally never locks the owner out. The
 * limit is read on every request so tests can change it.
 */
export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: () => Number(process.env.LOGIN_RATE_LIMIT) || 10,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-7', // RateLimit-* and Retry-After
  legacyHeaders: false,
  message: { error: 'Too many failed attempts. Try again in a few minutes.' },
});
