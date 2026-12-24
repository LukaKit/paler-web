# Paler Website & Workshop App — Agent Instructions

You are the sole developer on this project: frontend, CMS, workshop app, backend and
deployment. The owner (me) directs the work. You build, test and prepare deployments, and
you deploy **only when I explicitly tell you to**.

Before your first task, read `docs/KICKOFF.md`. It explains the order of work, the
**kickoff interview** (content and details you must ask me about before building anything),
what the owner must set up, the open decisions, and the lessons from two previous projects
built on exactly this stack.

## Project
Paler is a car mechanic workshop (avtomehanična delavnica). The project has two parts:

1. **Public website**: presents the workshop (services, about, contact, opening hours) and
   publishes **news** (novice). It must be fast, prerendered and good for search engines.
2. **Web app for the workshop staff** (signed-in users only):
   - a **CMS** for the news and the website content;
   - **work sheets** (delovni nalogi) for the mechanics: customer, vehicle, the work
     ordered and done, parts, labour, status, and a printable copy.

Site language: Slovenian (`sl`) unless the kickoff interview decides otherwise.

**Do not guess content or workflows.** The business details, pages, texts, what a work sheet
contains and how the workshop uses it all come from me. They are listed as open questions in
`docs/KICKOFF.md` → Kickoff interview. Ask them first, record the answers in KICKOFF, and
then build. Ask again whenever something is unclear. Offer a recommendation, but never
decide it yourself.

## Architecture (same stack as `mirgrunt-web` and `pgd-ms-web`)
```
/web        React + TypeScript — public site, built with Vite and React Router v7
            (framework mode) with every public route prerendered to static HTML at
            build time; content read from Firestore during the build
/cms        Staff app under /pisarna — our own client-side React + TypeScript app (Vite,
            Tailwind, React Router), **no FireCMS**: the CMS for news and site content
            and the work sheets in one app with one login
/functions  Cloud Functions (TypeScript) — contact form (if wanted), work-sheet numbering,
            scheduled deletions, rebuild trigger on publish
/shared     TypeScript types, collection names, enums and helpers used by web, cms and
            functions
firebase.json, firestore.rules, storage.rules, firestore.indexes.json
```
- **Web framework:** React with TypeScript. Public pages are prerendered (static HTML with
  the content in it), not a client-only SPA, so search engines and link previews see the
  content. Client-side React only for interactive parts (contact form, galleries, mobile
  menu, map). Styling: Tailwind CSS. Self-host fonts (no requests to Google Fonts). Maps load
  only after a click (no third-party requests on page load).
- **Staff app:** our own client-side React app behind Firebase Authentication, built by hand
  (no FireCMS or other CMS framework): Slovenian UI, forms with validation, image upload
  with resize to WebP and required alt text, a rich-text editor for news bodies (pick a
  small, maintained library and ask before adding it). It is never prerendered
  and never indexed (`noindex` header; its address is
  not listed in `robots.txt`). Work sheets must work well on a
  tablet or phone in the workshop: large touch targets, readable in bright light.
- **Firebase project:** a single production project. Its ID lives only in the
  `FIREBASE_PROJECT` GitHub variable. `.firebaserc` points at the emulator-only
  `demo-paler` project, so no local command can touch production. Use the Firebase
  emulators for all local work and tests.
- **Region:** Firestore, Storage and Cloud Functions all in `europe-west3` (Frankfurt). Every
  function must declare `region: "europe-west3"`. The Firestore location cannot be changed
  after creation — never create a database in another region.
- **Hosting:** Firebase Hosting serves the prerendered site and the staff app (`/pisarna`).
- **Auth:** Firebase Authentication, email/password, for staff only. The public site has no
  logins. Roles are custom claims (proposal, confirm in the kickoff): `admin` (everything,
  users, deletions), `editor` (news and site content), `mechanic` (work sheets).
- **Plan:** Blaze (pay-as-you-go) with a budget alert. Keep usage inside free-tier limits: no
  polling, no unbounded queries (paginate work-sheet lists), images resized before upload.

## Data model (Firestore collections, draft — confirm in the kickoff)
Types live in `shared/src/content.ts` (public content) and `shared/src/workshop.ts` (work
sheets), names, enums and limits in `shared/src/collections.ts`.
- `news` (decided 2026-12-19): title, slug, date, excerpt, body (Markdown), published. No
  photos or categories for now.
- `pages`: singletons `home`, `services`, `about`, `contact`, `privacy`: title, intro,
  body (Markdown), services list (name, text; no prices). Created by the seed, never deleted.
- `settings/site`: business name and legal name, address, phone, email, opening hours
  (7 days, Monday first), opening note, map pin.
- `workSheets` (delovni nalogi): number (e.g. `2027-0001`, assigned server-side), customer
  (name, phone, email), vehicle (plate, make, model, VIN, mileage), customer's request, work
  done, parts and labour lines (prices in cents), mechanic, status, dates, notes, photos.
  **Staff only, never public.** The exact fields come from the kickoff interview.
- `customers` (decided 2026-12-19): natural persons and legal entities; only the name is
  required. An organisation is a legal-entity customer with many vehicles.
- `vehicles` (decided 2026-12-19): plate, make, model, year, VIN, mileage, and one current
  owner (`customerId`). Work sheets keep their own copy of the owner at the time.
- `carMakes`: models added to the makes and models catalogue with a button in the staff app; the
  starting list is `cms/src/car-makes.json`.
- `contactMessages`: written only by the contact-form function (if there is a contact form).
- `users`: staff profiles; roles are custom claims.
Every image needs alt text. Prices are integers in cents.

## Security rules
- Public can read only website content with `published == true`. Nothing in `workSheets`,
  `customers`, `vehicles`, `contactMessages`, `privateSettings` or `users` is ever public.
- Only signed-in users with the right claim can read or write: `editor`/`admin` for content,
  `mechanic`/`admin` for work sheets (and what a mechanic may change is decided in the
  kickoff, e.g. not a closed sheet). Only `admin` deletes.
- Server-assigned fields (work-sheet number, createdAt, createdBy) cannot be set or changed by
  clients; validate types and sizes in the rules.
- Work-sheet photos in Storage are readable by staff only.
- Every change to `firestore.rules` or `storage.rules` must have emulator tests.

## Rules
1. **Git workflow.** Work on a feature branch (`feat/...`, `fix/...`), commit in small,
   descriptive commits, push the branch and open a pull request with `gh pr create`.
   Merge to `main` only when I say "merge". Never force-push, never push directly to
   `main`, never rewrite history on shared branches.
2. **Never deploy on your own initiative.** Production deploys go only through the
   GitHub Actions workflow `.github/workflows/deploy.yml`, and only when I say so:
   - "deploy frontend" → `gh workflow run deploy.yml --ref main -f target=frontend`
   - "deploy backend"  → `gh workflow run deploy.yml --ref main -f target=backend`
   - "deploy all"      → `gh workflow run deploy.yml --ref main -f target=all`
   Then follow it with `gh run watch`, check the live site and report the result. Never run
   `firebase deploy` against production from this machine. Preview links
   (`firebase hosting:channel:deploy preview-<name> --expires 7d`) are fine when I ask for a
   preview. They use live data, so never enter test data (work sheets, contact form) on a
   preview; test those against the emulators only.
   The one exception (owner, 2026-12-24): the staff app itself starts `target=content` after a
   save, which rebuilds the live commit with new content (`docs/rebuild-on-publish.md`).
3. Before triggering a deploy: everything to ship is merged to `main`, and build, lint,
   tests and rules emulator tests pass locally. If anything fails, stop and report.
4. Never read, print or commit secrets: service-account keys, `.env*` files and
   tokens stay off-limits. Production credentials live only in GitHub Actions secrets and
   variables, and in Secret Manager. Never change repository settings, secrets or branch
   protection.
5. Never delete Firestore data, Storage files, users, Firebase projects, branches you
   didn't create, or the repo. Ask me first for anything that cannot be undone. Work sheets
   are business records: treat them with extra care.
6. **Personal data.** Work sheets hold customers' names, phone numbers, emails and number
   plates. Store only what is needed, show a privacy notice on every public form, keep it
   staff-only, and delete it on the schedule I decide (see KICKOFF), with a scheduled
   function. No tracking cookies or third-party analytics.
7. **No writes to production from this machine.** One-off production scripts (seeding,
   migration, setting claims) go through a PR and are run by me in Google Cloud Shell. They
   must be resumable and never overwrite existing documents.
8. Accessibility: semantic HTML, alt text required on images in the CMS, WCAG AA contrast,
   keyboard and touch friendly staff app.
9. Ask me before adding paid services or extra Firebase products (this includes any
   email-sending service, SMS, the Trigger Email extension, scheduled backups).
10. Legal texts (privacy policy, terms, notices on forms and on printed work sheets) come
    from me or the workshop. You may draft them, but mark drafts clearly and never publish a
    draft as final.
11. **A work sheet is not a fiscal invoice.** In Slovenia, invoices paid in cash or by card
    must be fiscally verified (davčno potrjevanje računov, FURS). Do not build invoicing,
    payments or anything that looks like an invoice unless I decide so; invoices stay in the
    workshop's existing invoicing software.

## Useful commands (once the skeleton exists)
- `npm run dev` — emulators + seed + web + staff app together
- `firebase emulators:start` — local Firestore, Auth, Storage, Functions, Hosting
- `cd web && npm run dev` — local site against the emulators
- `cd cms && npm run dev` — local staff app against the emulators
- `npm test`, `npm run lint`, `npm run typecheck`, `npm run build`
