<p align="center">
  <img src="public/og-home.jpg" alt="GDG Builds" width="640">
</p>

<p align="center">
  <a href="https://build.gdgoau.com"><img alt="Visit build.gdgoau.com" src="https://img.shields.io/badge/build.gdgoau.com-see_the_builds-2B6BE0?style=for-the-badge"></a>
</p>

<p align="center">
  <a href="https://github.com/GDG-on-Campus-OAU/builds/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/GDG-on-Campus-OAU/builds/actions/workflows/ci.yml/badge.svg"></a>
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black">
  <img alt="Tailwind 4" src="https://img.shields.io/badge/Tailwind-4-06B6D4?logo=tailwindcss&logoColor=white">
  <img alt="Hono" src="https://img.shields.io/badge/Hono-E36002?logo=hono&logoColor=white">
  <img alt="Cloudflare Workers" src="https://img.shields.io/badge/Cloudflare-Workers_D1_R2-F38020?logo=cloudflare&logoColor=white">
  <img alt="Better Auth" src="https://img.shields.io/badge/Sign_in-Google-4285F4?logo=google&logoColor=white">
</p>

<p align="center"><b>Register, build and show off at GDG hackathons.</b></p>

GDG Builds runs hackathons for GDG on Campus OAU, starting with Builders Jam. People sign in with Google, register, form teams of three with an invite link, and later submit projects for judging. Organizers check signups, review screenshots and export the list.

One deploy runs every hackathon. Each event lives at `/e/<slug>` with its own dates, prizes, rules, tracks, team size and organizers, all stored as data.

## Quick start

```bash
pnpm install
cp .dev.vars.example .dev.vars
pnpm db:migrate:local
pnpm dev
```

Open **http://localhost:5173**. `pnpm install` also turns on the git hooks, so don't skip it.

Google sign-in needs an OAuth client in `.dev.vars`, and the first admin needs `pnpm role:grant`: see **[docs/DEPLOY.md](docs/DEPLOY.md)**.

## Scripts

| Command | What it does |
|---|---|
| `pnpm dev` | Runs the site and the API together, with a local database |
| `pnpm verify` | Types, code rules, lint, tests and build (runs before every push) |
| `pnpm test` | Runs the tests inside the Workers runtime |
| `pnpm db:generate` | Makes a migration from schema changes |
| `pnpm db:migrate:local` | Applies migrations to the local database |
| `pnpm event:apply <file> --local` | Creates or updates an event from a JSON file |
| `pnpm role:grant <email> --local` | Makes someone a super admin |
| `scripts/render-og.sh` | Renders the link-preview images ([design/og](design/og/README.md)) |

## How it's built

One Cloudflare Worker. **Hono** answers `/api`, and the **React** app is served as static files, with link-preview tags written in on the server. **D1** through Drizzle for data, **R2** for signup screenshots, and **Better Auth** for Google sign-in.

The server is a modular monolith: each business area is a folder that owns its tables, rules and routes, and talks to the others only through their public files.

```text
src/
├── server/
│   ├── api/          mounts every module, deny-by-default routes
│   ├── modules/      auth, events, registrations, access (roles and audit log)
│   └── lib/          safe JSON logs, timing, errors
├── shared/           Zod schemas and types for server and web
└── web/              React pages, Tailwind tokens in styles.css
```

More in **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)**.

## Contributing

1. Read **[RULE.md](RULE.md)**.
2. Create a branch named after the problem: `git switch -c fix/team-invite-expiry`.
3. Commit short and sharp: `fix: stop full teams accepting a fourth member`.
4. Push and open a pull request. Never push to `main`.

The hooks and CI check all of this for you.

## Docs

| | |
|---|---|
| [RULE.md](RULE.md) | The team rules (start here) |
| [CHANGELOG.md](CHANGELOG.md) | What changed, and when |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Modules, who can do what, decisions and known gaps |
| [docs/DEPLOY.md](docs/DEPLOY.md) | Google sign-in, Cloudflare setup and deploys |
| [design/og/README.md](design/og/README.md) | Making link-preview images for an event |
