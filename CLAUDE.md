# GDG Builds

Project showcase, voting and leaderboards for GDG hackathons. One Cloudflare Worker serves a Hono API and a React app. D1 database through Drizzle, Google sign-in through Better Auth. Every event (tracks, dates, scoring, admins) is data, so one deploy runs every hackathon.

**Read `RULE.md` before any change.** Every pull request is reviewed against it.

## Commands

- `pnpm dev`: web app and API together on http://localhost:5173 (needs `.dev.vars`, see `.dev.vars.example`)
- `pnpm verify`: types, code rules, lint, tests and build. Must pass before a push.
- `pnpm check`: just the code rules in `scripts/check.ts`
- `pnpm test`: tests in the Workers runtime with a throwaway D1
- `pnpm db:generate`: new migration from the schema; `pnpm db:migrate:local` applies it locally
- `pnpm dev:seed <event-slug>`: local staging. Fills the local database with test people, teams and a draft, and prints a session cookie for an admin, a new person, a half-full team and a full team, so every signed-in screen can be checked without Google or a deploy. Local only.
- `pnpm cf-typegen`: refresh `worker-configuration.d.ts` after changing `wrangler.jsonc`

## Map

- `src/server/worker.ts`: entry. `/api/*` goes to Hono, the rest is static assets with link-preview tags (`pageMeta.ts`).
- `src/server/api/index.ts`: mounts every module. Routes are private unless listed in `PUBLIC_ROUTES`.
- `src/server/modules/<name>`: one folder per business area (`auth`, `events`, ...): `schema.ts`, `service.ts`, `routes.ts`, tests.
- `src/server/lib`: `log.ts` (safe JSON logs, timing), `http.ts` (`fail`, `readJson`, `sameOrigin`), `email.ts` (Resend, off without its secrets).
- `src/shared`: Zod schemas and types used by both server and web.
- `src/web`: the React app. Tokens in `styles.css`; API calls through `lib/api.ts`.
- `drizzle/`: migrations. `docs/`: architecture, deploy steps, known gaps.

## Traps

- Better Auth is built once per Worker instance (`createAuth(env)` caches by `env`). Only the routes in `BETTER_AUTH_ROUTES` are reachable.
- `run_worker_first` in `wrangler.jsonc` must cover `/api/*` and every page, or the SPA fallback answers API calls with HTML and pages lose their security headers.
- Drizzle's `db.batch` can't hold raw SQL. Conditional writes that need `changes()` use `db.$client.batch` with prepared statements.
- Migrations are SQL files Wrangler applies in order. Never edit one that has been applied anywhere.
- Roles live in `user_roles` (scope `global` or an event id). Gate staff routes with `requirePermission`. The first super admin comes from `pnpm role:grant <email> --local|--remote`.
- Production migrations and secrets need the owner's approval.

## Before you finish

Run `pnpm verify`. Add a `CHANGELOG.md` entry. If you fixed a kind of mistake a script could catch, add it to `scripts/check.ts`.
