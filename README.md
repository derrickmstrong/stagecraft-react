# Stagecraft (React)

A multi-stage record tracker: create records, move them through a status
pipeline (Applied → Phone Screen → Interview → Offer/Rejected), filter and
sort them, and get emailed when something's due.

## Stack

- **Client:** React + TypeScript (Vite)
- **API:** Express (TypeScript)
- **Database:** PostgreSQL (Neon), plain SQL via `pg` — no ORM — migrations via `node-pg-migrate`
- **Email:** Resend (confirmation + reminder emails), scheduled via `node-cron`
- **Auth:** email + password, bcrypt + JWT (httpOnly cookie session)

## Running locally

```bash
# server
cd server
cp .env.example .env   # fill in DATABASE_URL, JWT_SECRET, RESEND_API_KEY
npm install
npm run migrate:up
OWNER_EMAIL=you@example.com OWNER_PASSWORD='choose-a-real-password' npm run seed:owner
npm run seed:demo       # optional: seeds the public /demo dataset
npm run dev             # http://localhost:4000

# client (separate terminal)
cd client
npm install
npm run dev             # http://localhost:5173
```

## Routes

- `/api/auth/login`, `/api/auth/logout` — real-account auth
- `/api/applications` — CRUD, requires auth, scoped to the signed-in user
- `/api/demo/applications` — CRUD, no auth, scoped to a seeded demo account, reset nightly

## Notes

- There's no public signup route on purpose — the one real account is created via `npm run seed:owner`.
- `/demo` is read/write but sandboxed: it's a separate seeded dataset, reset nightly by a scheduled job, so it never mixes with real data and never stays messy.
