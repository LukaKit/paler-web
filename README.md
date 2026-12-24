# Paler — spletna stran in delavniška aplikacija

Public website with news for the Paler car workshop, and a staff web app (`/pisarna`) for the
news CMS and work sheets (delovni nalogi). Prerendered React site, a custom React staff app, Cloud Functions,
all on Firebase (`europe-west3`).

- Rules for working on the project: [`CLAUDE.md`](CLAUDE.md)
- Context, kickoff interview, order of work and decisions: [`docs/KICKOFF.md`](docs/KICKOFF.md)
- Keyless production deploy setup: [`docs/deploy-setup.md`](docs/deploy-setup.md)

## Status

Skeleton (KICKOFF step 1): monorepo, emulators, seed, a prerendered placeholder home page and
the staff app shell with login. Everything in Firestore and Storage is closed until the data
model (step 2).

## Workspaces

- `shared` — collection names, roles, types and helpers used everywhere
- `web` — public site (React Router 7, prerendered, Tailwind)
- `cms` — staff app under `/pisarna` (our own React app: CMS and work sheets)
- `functions` — Cloud Functions (esbuild bundle) and the security rules tests

## Local development

Needs Node 22 and Java 11+ (for the Firebase emulators). Everything runs against the
emulators with the `demo-paler` project, so no Firebase login or credentials are needed.

```bash
npm install
npm run dev
```

- Public site: http://localhost:5273/
- Staff app: http://localhost:5274/pisarna/ (test logins are listed at the top of
  `scripts/seed-emulators.mjs`)
- Emulator UI: http://127.0.0.1:4200/

Paler uses its own emulator ports (Auth 9390, Firestore 8285, Storage 9391, Functions 5201,
Hosting 5202, UI 4200; tests 8386/9799), so it can run next to other projects' emulators.

`npm run start` builds everything and serves it from the Hosting emulator at
http://127.0.0.1:5202/ (the staff app at `/pisarna/`). The web build reads Firestore, so the
emulators must be running and seeded.

Checks: `npm run lint`, `npm run typecheck`, `npm test` (unit tests and security rules tests
on their own emulators), `npm run build`.
