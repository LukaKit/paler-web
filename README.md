# Paler — spletna stran in delavniška aplikacija

Public website with news for the Paler car workshop, and a staff web app (`/admin`) for the
news CMS and work sheets (delovni nalogi). Prerendered React site, a custom React staff app, Cloud Functions,
all on Firebase (`europe-west3`).

- Rules for working on the project: [`CLAUDE.md`](CLAUDE.md)
- Context, kickoff interview, order of work and decisions: [`docs/KICKOFF.md`](docs/KICKOFF.md)
- Keyless production deploy setup: [`docs/deploy-setup.md`](docs/deploy-setup.md)

## Status

Harness only. The code skeleton (`web`, `cms`, `functions`, `shared`) comes after the
kickoff interview (KICKOFF step 0 and 1).

## Local development (once the skeleton exists)

Needs Node 22 and Java (for the Firebase emulators). Everything runs against the emulators
with the `demo-paler` project, so no Firebase login or credentials are needed.

```bash
npm install
npm run dev
```
