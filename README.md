# Stagecraft (React)

A multi-stage record tracker: create records, move them through a status
pipeline (Applied → Phone Screen → Interview → Offer/Rejected), filter and
sort them, and get emailed when something's due.

## Stack

- **Client:** React + TypeScript (Vite)
- **API:** Express (TypeScript)
- **Database:** PostgreSQL (Neon), plain SQL via `pg` — no ORM — migrations via `node-pg-migrate`
- **Email:** Resend (confirmation + reminder emails)
- **Scheduled jobs:** two `GET /api/cron/*` routes, called on a schedule by the host (Vercel Cron) with a shared secret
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
- `/api/cron/reminders`, `/api/cron/reset-demo` — the scheduled jobs; require `Authorization: Bearer $CRON_SECRET`

## Trying the scheduled jobs locally

Set `CRON_SECRET` in `server/.env`, then call a job by hand:

```bash
curl -H "Authorization: Bearer $CRON_SECRET" http://localhost:4000/api/cron/reminders
curl -H "Authorization: Bearer $CRON_SECRET" http://localhost:4000/api/cron/reset-demo
```

## Tests

`npm test` in `client/` and in `server/`. The server tests use a separate database
configured in the gitignored `server/.env.test` (they refuse to run against the database in `.env`).

## Deploying to Vercel

One Vercel project serves everything: the built client, and the API as a function
behind `/api/*`. `vercel.json` (repo root) holds the build settings, the rewrites and
the two cron schedules; `api/index.js` is the API's entrypoint. Because the browser only
ever talks to one origin, the session cookie needs no CORS or cross-site settings.

### 1. Before the first deploy

- The production database is the Neon `main` branch. It should already be migrated
  (running `npm run migrate:up` against it again does nothing) and have the owner and demo
  accounts seeded. Local work and the server tests use other branches (`dev`, `test`).
- Push the repo to GitHub.

### 2. Create the project

Import the repository in Vercel and use these settings:

| Setting | Value |
|---|---|
| Root Directory | the repository root (leave it blank) |
| Framework Preset | Other |
| Build, Install, Output | leave empty: `vercel.json` supplies them |
| Node.js Version (Settings → General) | 22.x or newer |

### 3. Environment variables

Set these for **Production** only. Leaving Preview and Development empty means preview
deployments can never reach production data.

| Name | Value |
|---|---|
| `DATABASE_URL` | Neon connection string for the **`main`** branch, the **pooled** one (its host contains `-pooler`) |
| `JWT_SECRET` | a new random value: `openssl rand -hex 32`. Changing it later signs everyone out |
| `CRON_SECRET` | a new random value: `openssl rand -hex 32`. Vercel sends it to the cron routes automatically |
| `RESEND_API_KEY` | the sending-only Resend key |
| `RESEND_FROM` | e.g. `Stagecraft <notifications@your-verified-domain>` |
| `CLIENT_ORIGIN` | the production URL, e.g. `https://your-project.vercel.app` |

`NODE_ENV` is set by Vercel (this is what turns on the cookie's `Secure` flag). Don't set
`LOGIN_RATE_LIMIT`: the default of 10 failed attempts per IP per 15 minutes is what you want.

### 4. After the first deploy, check

1. `/api/health` answers `{"ok":true}`.
2. `/demo` loads, and still loads after a browser refresh on that URL.
3. Sign in at `/`. In the browser's dev tools, the `session` cookie is `HttpOnly`, `Secure` and `SameSite=Lax`.
4. Create a record: the confirmation email arrives.
5. Settings → Cron Jobs lists both jobs. Run each once (the dashboard's Run button, or
   `vercel crons run /api/cron/reminders`) and read the logs.
6. Rate limit, from two networks: fail the login 10 times from one (the 11th attempt gets a 429),
   then sign in from a phone on mobile data. It must still work; if it does not, the limiter is
   not seeing real client addresses. A lockout clears itself after 15 minutes.

### Notes

- **Schedules are UTC.** Reminders run at 13:00 UTC and the demo reset at 09:00 UTC: 7am and
  3am US Central in winter, an hour later in summer. Cron only runs on the production deployment.
- **Schema changes are manual.** Vercel has no pre-deploy step, so run
  `DATABASE_URL=<main, direct or pooled> npm run migrate:up` from `server/` before deploying code that needs it.
- **Rolling back:** promote an earlier deployment in the dashboard. To sign every session out,
  change `JWT_SECRET` and redeploy.

## Notes

- There's no public signup route on purpose — the one real account is created via `npm run seed:owner`.
- `/demo` is read/write but sandboxed: it's a separate seeded dataset, reset nightly by a scheduled job, so it never mixes with real data and never stays messy.
