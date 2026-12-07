# Stagecraft (React) — working notes for Claude Code

A multi-stage record tracker: create records, move them through a status
pipeline, filter and sort them, and get emailed when something's due.
See `README.md` for the stack summary and how to run it locally.

## Status (keep this current)

- Client: built. Session gate + login, list and board views (one toggle),
  create/edit/delete, status filter, search, sort, per-status counts, and
  a public `/demo` mode. Cards and table rows open a modal (add, edit,
  delete, and an immediate-save status control); there is no
  drag-and-drop, for accessibility reasons. Filter/sort/search run in the client; view,
  sort, and filter choices are remembered in `localStorage`.
- Styling: Tailwind v4 + shadcn/ui (Radix base, Nova preset). Components
  live in `client/src/components/ui/` (add more with
  `npx shadcn@latest add <name>`). One color per status in
  `client/src/statusStyle.ts`. Responsive: phones get stacked cards,
  tablets a two-column card grid, `lg` (1024px) and up the table; the
  board lanes stack on phones and sit side by side from `md`.
- Structure: `ApplicationList.tsx` is orchestration only. Query logic is
  in `applicationQuery.ts` (pure), view state in `useListControls`, UI in
  `ListToolbar`, `StatusSummary`, `ApplicationTable`, `ApplicationBoard`,
  `ApplicationCard`, `ApplicationDialog`.
- Server: Express API built — auth (login/logout/me), applications CRUD,
  `/demo` routes, and two cron routes (`/api/cron/reminders`,
  `/api/cron/reset-demo`, guarded by `CRON_SECRET`; no in-process scheduler). `date` columns are returned as `YYYY-MM-DD` strings
  (`src/db/pool.ts`).
- Owner account seeded; schema migrated onto the live database.
- Tests: `npm test` in `client/` (Vitest + Testing Library) and in
  `server/` (Vitest + supertest against a real, separate test database
  configured in the gitignored `server/.env.test`; the setup refuses to
  run against the database in `.env`). The server runs on Express 5, and
  shared request validation lives in `server/src/lib/validate.ts`.
- Deployment: configured for one Vercel project (`vercel.json`, `api/index.js`);
  the steps and the post-deploy checks are in `README.md`. Production
  environment variables are set by the owner in Vercel, never in the repo.
- Next up: push, deploy, and run the README's post-deploy checks.

Work on this repo may happen from more than one place (a chat session,
Claude Code in VS Code, etc.) — before you finish working here, update
this section with what changed and what's next, so the next session
doesn't have to reconstruct it from `git log`.

## Conventions to follow

- **No ORM.** Data access is plain SQL via `pg` — write queries by hand,
  parameterized (`$1`, `$2`, ...), never string-concatenated. Don't
  introduce Prisma, Drizzle, TypeORM, Knex, or similar without flagging
  it as a deliberate change first — this is a conscious choice, not an
  oversight.
- **Migrations** live in `server/migrations/`, plain JS, via
  `node-pg-migrate` (`npm run migrate:up` / `migrate:down`). Every schema
  change goes through a new migration file — never hand-edit the schema
  directly against the database.
- **Auth** is email + password (bcrypt + JWT in an httpOnly cookie).
  There is no public signup route by design — `npm run seed:owner`
  (reads `OWNER_EMAIL` / `OWNER_PASSWORD` from the environment) is the
  only way the real account gets created. Don't add a signup endpoint
  without being asked.
- **`/api/demo/*` routes are intentionally unauthenticated** and scoped
  to a separate seeded demo user (`is_demo = true` in `users`) whose data
  is reset nightly by a scheduled job. Never let demo and real data mix,
  and never relax auth on the non-demo routes to "simplify" something.
- **Email** goes through `src/lib/email.ts` only — every send (new
  trigger points included) should go through that wrapper, not call the
  Resend SDK directly elsewhere.
- Keep `server/.env` out of git (already gitignored) — never commit
  secrets, and never print `.env` contents into a commit, log file, or
  anywhere else that might get pushed.

## Running it

See `README.md` for the full setup steps (env vars, migrate, seed, dev
servers for client and server).
