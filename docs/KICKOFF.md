# Kickoff brief — read this before your first task

This brief hands the Paler project to you. `CLAUDE.md` holds the standing rules; this file
holds the context, the **kickoff interview**, the order of work, the open decisions and the
lessons from the two previous projects on the same stack. Keep it up to date: write the
owner's answers into section 3 and replace "Open decision" items with what the owner decided
(with the date).

## 1. Context

- **Owner:** Luka Kit (developer and project owner). The owner directs the work, merges,
  orders deploys and runs one-off production scripts in Cloud Shell. Talk to the owner in the
  language they write in (English or Slovenian). The site itself is Slovenian unless decided
  otherwise.
- **Client:** Paler, a car mechanic workshop. **Everything else about the client is still
  unknown.** Get it from the owner in the kickoff interview (section 3) and never invent it.
- **Repository:** `LukaKit/paler-web` (personal account, not the Svarog-IT organization; this
  matters for the keyless deploy trust and the GitHub token, which match the owner exactly
  and are case-sensitive). At kickoff it holds only this harness.
- **Firebase:** no project yet. The owner creates it (section 5).
- **Previous projects on the same stack (read for patterns, reuse what fits, never modify
  them):**
  - **MIR GRUNT** (`Svarog-IT/mirgrunt-web`, local checkout
    `/Users/luka/Documents/Projekti/Mirgrunt/mirgrunt-web`), the most recent project and the
    best template for: monorepo layout, `package.json` scripts and versions, emulator seed, rules tests, deploy workflow, rebuild on publish,
    Cloud Functions with own-domain SMTP mail, scheduled deletions, numbering (`2026-0001`),
    static photos, SEO/launch checklist (`docs/launch.md`).
  - **PGD Murska Sobota** (`Svarog-IT/pgd-ms-web`, local checkout
    `/Users/luka/Documents/Projekti/PGDMS/PGD-MS`) has the best template for **news**
    (`news` collection, list and detail pages, galleries, thumbnails).
  Adapt names and don't copy a content model blindly. Copy code only when you understand it.

## 2. What we know so far

- The public website shows the workshop and publishes news. The owner edits the news in a CMS.
- The same staff app handles **work sheets** (delovni nalogi) for the mechanic.
- Nothing else is known yet: pages, texts, branding, how work sheets are filled in today
  (paper? spreadsheet? other software?), how many people use them, on which devices.

## 3. Kickoff interview — ask the owner BEFORE building anything

Ask in small rounds (3–4 questions at a time, multiple choice with your recommendation first
where it makes sense, free text where it doesn't). Write every answer below, under its
question, with the date. Steps in section 4 that depend on a question must wait for its answer.
Questions marked **(blocks skeleton)** must be answered first. The rest can wait until their step.

### 3.1 The business (blocks skeleton: name, domain)
- Full business name, legal form and holder (s.p., d.o.o.), address, tax/registration number,
  phone, email, opening hours.
- Existing website or domain? If there is one: its URL (survey it, keep its URLs/SEO,
  migrate content), and who hosts the domain and email (DNS changes at launch must keep MX
  and mail records).
- Logo, brand colours, photos of the workshop (are there any? may people or customers' cars
  with readable plates appear?).
- Language(s) of the site: Slovenian only?

**Answers (2026-12-18; registry data from the owner's link, CompanyWall/AJPES):**
- Registered name: **Avtodiagnostika, Danijel Paler, s.p.** Trading name on the logo:
  **AVTODIAGNOSTIKA**, with the line "Danijel Paler s.p." under it.
- Legal form: samostojni podjetnik (s.p.). Holder: Danijel Paler.
- Address: Lendavska ulica 29B, 9000 Murska Sobota.
- Matična številka: 6680046000. Davčna številka: SI41579224.
- **VAT payer** (in the VAT system since 01.02.2016).
- Activity: SKD 95.310 Popravila in vzdrževanje motornih vozil. 1 employee (2025).
- Phone for the site: **031 333 967** (confirmed by the owner).
- Email: the owner will send it later. Opening hours: **not known yet**, ask.
- Logo: received as a raster mockup (`docs/brand/logo-reference.jpg`, 1772 px). Two variants:
  "AVTODIAGNOSTIKA" alone, and with "Danijel Paler s.p.". Bold italic dark grey wordmark
  (approx. `#4d4d4d`) with a yellow diagnostic "pulse" line (approx. `#ffff00`) behind it,
  on light grey. **No vector original exists**; this raster is all there is. Use the
  variant **with "Danijel Paler s.p."** (owner, 2026-12-19; earlier: without). A clean
  transparent cut-out of it (grey text, and white text for dark backgrounds) is made from
  the reference image: `docs/brand/logo.png` and `logo-light.png`. The exact colours are unknown.
  Pure yellow on white fails WCAG contrast: use it for accents and graphics, never for text
  on light backgrounds.
- Website: **none exists yet**. Domain: **avtoservispaler.si** (who registered and hosts it,
  and whether it has email, is still to ask before launch).
- Photos: **set aside for now**, decide later.
- Language: **Slovenian only**.

**First client meeting notes (from the owner, 2026-12-18):**
- Web app: the CMS for the website and the work-sheet app **in one app**.
- Entering **customers and vehicles**, and creating work sheets from them; **PDF generation**
  of a work sheet for printing or download.
- **Import old data** from the existing portal, going back 1 year.
- A **catalogue (šifrant) of car makes and models**, ideally from an existing online source.
- **Photos on work sheets** to document damage.
- Website: company presentation, news, **SEO for Google**.

### 3.2 The public website
- Which pages? Proposal: home, storitve (services), novice (news list and detail), o nas,
  kontakt (map, opening hours, contact form?), politika zasebnosti. Anything else (price list,
  brands they service, tyre storage, towing, appointment request form, gallery, careers)?
- Services: list, short descriptions, prices or not.
- Contact form or appointment request form: wanted? Where do messages go (email address,
  and does the workshop have a mailbox on its own domain for sending, like MIR GRUNT)?
- Who writes the texts? Draft texts may be prepared, marked as drafts (CLAUDE.md rule 10).

**Answers (2026-12-18):**
- Footer: a credit line saying **who made the website, with a link to the owner's (Luka's)
  website**. Decided 2026-12-26: the same as on gasilci-ms.si ("Izdelava spletne strani, Luka
  Kit s.p.", logo, link to https://lukakit.si/).

**Answers (2026-12-19):**
- No exact content from the client yet. Build a **classic presentation site for a car
  mechanic**: opening hours, location (map), services, about, contact, privacy policy.
  Texts are drafts marked as such until the workshop gives the real ones.
- **No price list** on the site.

### 3.3 News
- Who publishes and how often? Fields: title, date, excerpt, body, cover photo, gallery,
  categories or tags? Optional publish date in the future?
- Should a published news item go live automatically (rebuild on publish, ~3–5 min), like
  MIR GRUNT? Recommend yes.
- Old news to migrate?

**Answers (2026-12-19):**
- Saving published content refreshes the site automatically (owner, 2026-12-24).
- News are simple: **title, excerpt and body** (plus the publish date and the address slug,
  set automatically). No photos or categories for now.

### 3.4 Work sheets (delovni nalogi), the most important part to get right
Ask the owner for a **photo or scan of a current work sheet** (paper form or printout) and
build from it. Then ask:
- Who uses them: how many mechanics/staff, who creates a sheet, who closes it? Roles
  (proposal: `admin`, `editor`, `mechanic`)?
- Devices: desktop at the reception, tablet or phone in the workshop? Is there Wi-Fi in the
  workshop (offline use changes the design: Firestore offline persistence)?
- Fields: customer (person or company, tax number?), vehicle (plate, make, model, year, VIN,
  engine, mileage), customer's request/complaint, diagnosis, work done, parts (code, name,
  quantity, price), labour (hours, rate), mechanic(s), dates (received, promised, finished),
  status list (proposal: odprt / v delu / čaka na dele / zaključen / prevzet / preklican),
  photos (damage on arrival), customer signature?
- Numbering: format (proposal `2027-0001`, restarting every year, assigned by a Cloud
  Function so two devices never get the same number)?
- Prices on the sheet? With or without VAT? Is the workshop a VAT payer? **A work sheet is
  not an invoice** (CLAUDE.md rule 11): invoices stay in the existing invoicing software.
  Which software is that, and should the sheet be exportable for it (CSV, copy-paste)?
- Output: printable A4 (print stylesheet / PDF in the browser), emailed to the customer
  (needs a mailbox and SMTP, see 3.2), both, neither?
- History: look up previous sheets by plate or customer? Separate `customers` and `vehicles`
  collections, or only search across sheets? Recommend: vehicles by plate, customers linked.
- Existing data to import (old sheets in a spreadsheet or another program)?
- Who may edit or delete a closed sheet? (Recommend: only admin, and deleting only as
  "preklican", never a hard delete.)
- **Retention:** how long are work sheets kept (business records vs. personal data)? The
  scheduled deletion (or anonymisation) follows the answer. Should backups be set up
  (Firestore scheduled backups cost a little, CLAUDE.md rule 9)?
- Inventory of parts, appointments calendar, SMS/email reminders (e.g. "vehicle ready", tyre
  change season, technical inspection)? Probably later phases: record them, don't build
  them yet.

**Answers (2026-12-18):**
- Users: **only Danijel** is planned to use the app (one person; roles stay in the model
  for later staff, but the UI need not be built around teams).
- Devices: **both mobile and desktop** (owner, 2026-12-18). Responsive design is very
  important for the staff app and the public site alike: every screen must work well on a
  phone and on a desktop. Wi-Fi in the workshop (offline use, Open decision J): not answered.
- Old portal and its export: we look at it together in the in-app browser, **at the end**
  (before the import step). Fields will be checked against it then.
- Prices, VAT and invoicing software: the owner asks the workshop; **decide at the end**.
- **Car makes and models catalogue (šifrant):** stored **locally** in Firestore, with an
  **"update" button** in the staff app that pulls new makes/models from an online source.
  Proposal (to confirm): the update only adds new entries and never deletes or overwrites
  existing or manually added ones; it shows what would be added before saving; manual
  add/edit stays possible. Source research (2026-12-18):
  - NHTSA vPIC (free, no key): US market only. Škoda returned 0 models, Renault 5 old US
    models. **Not usable** for Slovenia.
  - Wikidata (SPARQL, CC0, free, no key): has European models (test: Škoda 140, BMW 179,
    Renault 228) but the data is noisy (concepts, historic, racing cars) and incomplete per
    brand (Volkswagen 41, because models hang on Volkswagen AG vs. the brand). Usable with
    filtering (brand property, production years, type passenger car/van). **Best free
    candidate.**
  - getFrontend/json-car-list on GitHub (113 brands, ~2,200 models, static JSON): good
    one-time seed; licence not verified yet, no updates guaranteed.
  - cars-data.com, Auto-Data.net, car2db: European coverage, but paid or keyed APIs (CLAUDE.md
    rule 9: ask before adding a paid service).

**Customers (owner, 2026-12-19):**
- Both **natural persons and legal entities** (companies, s.p., public bodies) must be
  covered.
- Fields: name and surname or company name, phone, email, address, tax number (legal
  entities). **Everything except the name is optional.**
- **Organisations with several vehicles** (example: a company like Pomgrad bringing many
  of its vehicles): wanted. Proposal under discussion: an organisation is a customer of type
  "pravna oseba" that owns many vehicles, with optional contact persons (drivers, fleet
  manager), and a work sheet records who brought the vehicle.
- **Decided 2026-12-19:** an organisation is a customer of type "pravna oseba" with any
  number of vehicles. **No contact persons** (not needed).

**Vehicles (owner, 2026-12-19):**
- Fields: registration plate, make and model (from the catalogue), year, VIN, mileage.
  **No engine, fuel or colour.**
- Ownership: a vehicle has **one current owner**. When it changes hands it is moved to the
  new customer; old work sheets keep the previous owner (a copy on the sheet).

**Work sheets, first version (owner, 2026-12-24):** no data from the old portal is available,
so the first version is built from the meeting notes. The client then says what to change.
**Everything in this list is a proposal until the client confirms it:**
- A sheet is always for a **vehicle**; the customer is its current owner. Both are copied onto
  the sheet; "Osveži podatke" copies corrections again.
- Statuses: odprt, v delu, čaka na dele, zaključen, prevzet, preklican.
- Fields: received / promised / finished day, mileage, customer's request, findings, work
  done, parts (name, code, quantity, unit), labour (description, hours), internal note (not
  printed), photos (up to 30, shrunk to 1600 px; taken with
  the phone's camera or picked from its files).
- Numbers `2026-0001`, restarting every year, assigned by the `createWorkSheet` function.
- A picked-up or cancelled sheet is changed only by an admin. Sheets are never deleted; a
  wrong one becomes "preklican". Only an admin deletes a photo.
- Print: A4 page printed or saved as PDF by the browser, with two signature lines, without
  photos. The line "Delovni nalog ni račun." is a draft for the client to confirm.
- **Not included, still to decide:** prices and VAT, mechanic's name, sending by email,
  signing on the screen, offline use (saving needs a connection), retention period, import.

### 3.5 Setup and process
- Firebase project ID (after the owner creates it, section 5).
- Who else gets a staff account at the start?
- Analytics: recommend none (CLAUDE.md rule 6); if numbers are wanted, Firebase Hosting usage
  or a cookieless self-hosted option.
- Launch target date, if any.

## 4. Order of work

Work in small PRs. Stop at each **[owner]** checkpoint.

0. **Kickoff interview** (section 3): at least 3.1 and the main shape of 3.4 before step 2.
1. **Skeleton** (no Firebase project needed): monorepo `web`/`cms`/`functions`/`shared`,
   npm workspaces, TypeScript, ESLint, Prettier, Tailwind, emulator config with
   `demo-paler`, seed script with test staff users (one per role) and sample content
   and work sheets, `npm run dev`. Start from MIR GRUNT's `package.json`, configs and
   versions, but leave out everything FireCMS-specific (FireCMS packages, `patches/`,
   react-router override, `.npmrc` `legacy-peer-deps`): the staff app is our own.
2. **Data model + rules** (`shared` types, `firestore.rules`, `storage.rules`, indexes for
   work-sheet queries) with emulator tests for every rule and role.
3. **Staff app, CMS part** (our own React app under `/pisarna`, no FireCMS): Slovenian login,
   app shell with navigation by role, news list and editor (rich text), pages and settings
   forms, image upload (resized to WebP in the browser, alt text required), singletons
   edited only, never created or deleted in the UI.
4. **Deploy workflow** (`.github/workflows/deploy.yml` is already here, adapted).
   **[owner]** creates the Firebase project and runs `docs/deploy-setup.md`. Then the first
   "deploy backend", the owner's admin account (claims via Cloud Shell, section 5 step 9),
   "deploy frontend" so the staff app is live.
5. **Design directions** **[owner]**: show 2–3 distinct home-page directions (colour, type,
   layout) as a visual canvas before building pages; build the one the owner picks. The owner
   decides wording and small details. Ask, don't guess.
   **DECIDED (client, 2026-12-24): direction B "Diagnostika"**: dark, technical, IBM Plex,
   yellow accent `#ffe100`, photo hero with the pulse line, logo with "Danijel Paler s.p.".
6. **Public site**: layout, nav, footer, home, services, news list + detail, about, contact,
   privacy, 404. Prerendered, build-time Firestore reads, thumbnails + `srcset`.
7. **Work sheets**: list (paginated, filter by status, search by plate/customer/number), create
   and edit form (tablet-first), server-assigned numbers, status changes, photos, print view.
   Show the owner a clickable prototype or the first working version early **[owner]**:
   the mechanic's workflow decides the design. Test only against emulators.
8. **Forms and personal data**: contact/appointment form function (if wanted) with privacy
   notice; scheduled deletion per the retention decisions.
9. **Rebuild on publish** for news (Cloud Function triggers the deploy workflow; needs a
   GitHub token secret the owner adds, resource owner `LukaKit`).
10. **SEO + launch**: **remove `X-Robots-Tag: noindex` for `**` from `firebase.json`**
    (added so search engines don't index the draft texts; keep it for `/pisarna/**`); then titles/meta/OG, `sitemap.xml`, `robots.txt` (never list `/pisarna` there: it would give the address away),
    structured data (`AutoRepair` LocalBusiness, `NewsArticle`), styled 404, redirects from
    any old site, then the domain switch (owner changes DNS; add the domain to Firebase Auth
    authorized domains).

## 5. Owner setup (guide the owner step by step; they run it, you can't)

Firebase console, in this order (steps 4 and 6 are the ones that are easy to miss):
1. Create the project (suggested ID `paler-web`; the owner tells you the real ID). No Google
   Analytics.
2. Upgrade to **Blaze** and set a **budget alert** (e.g. 5 €).
3. **Firestore**: Native mode, location **europe-west3**.
4. **Storage**: also **europe-west3**. It was forgotten once and the first backend deploy
   failed on it.
5. **Authentication**: enable Email/Password only.
6. **Register a Web app** (Project settings → Your apps → `</>`). The staff app reads its
   Firebase config from Hosting's `/__/firebase/init.json`, which is built from that app.
7. Keyless deploy setup in Cloud Shell from `docs/deploy-setup.md` (already adapted for
   `LukaKit/paler-web`; replace `<PROJECT_ID>` with the real ID).
8. GitHub repository **variables** (not secrets): `FIREBASE_PROJECT`, `GCP_WIF_PROVIDER`.
   A `production` environment with required approval is a good idea.
9. First content and the owner's staff account: `docs/deploy-setup.md` step 7. Later, an admin-only user management screen in the staff app
   (via a callable function) is worth considering, so the owner doesn't need Cloud Shell
   for every new mechanic.
10. Secrets in Secret Manager when needed (SMTP login for mail, `GITHUB_DEPLOY_TOKEN` for
    rebuild on publish): the owner creates them, the functions declare them. A backend deploy
    fails if a declared secret is missing, so add them before that deploy.

## 6. Open decisions (ask the owner before building the affected part)

Use a short multiple-choice question with your recommendation first.

- **A. Business details, pages and texts:** from the kickoff interview 3.1–3.3.
- **B. Staff app technology — DECIDED 2026-12-18:** no FireCMS. One custom React +
  TypeScript app under `/pisarna` for everything (news, pages, settings, work sheets), built
  by hand, sharing Auth and `shared` types. Libraries for single concerns (rich-text editor,
  form validation, image resize) are fine; ask before adding one. Rich-text editor:
  **Tiptap** (owner, 2026-12-24), texts stored as Markdown.
  Moved from `/admin` to `/pisarna` (owner asked for a less obvious address, 2026-12-24).
- **Makes and models catalogue: DECIDED 2026-12-24.** The starting list is part of the staff app
  (`cms/src/car-makes.json`, from the MIT-licensed Global Car Models, cleaned and extended);
  Firestore `carMakes` holds only what was added later. An admin looks for new models under
  Vozila → Šifrant in the Dutch register's open data (RDW, CC0) and picks what to add. It is
  read make by make: one query for everything sometimes didn't finish in two minutes.
- **C. Work-sheet fields, statuses, numbering, roles and permissions:** first version built as a
  proposal on 2026-12-24 (3.4), the client confirms or changes it.
- **D. Customers and vehicles as separate collections — DECIDED 2026-12-18** (meeting
  notes): yes, customers and vehicles are entered on their own and work sheets are created
  from them. The exact fields and the customer–vehicle relation are still to confirm (3.4).
- **E. Output:** a PDF for printing or download is wanted (meeting notes, 2026-12-18).
  Still open: also email to the customer (mailbox + SMTP secret)?
- **F. Retention and backups** of work sheets and contact messages (CLAUDE.md rule 6 and 9).
- **G. Contact / appointment request form** and where its messages go.
- **H. Analytics:** recommend none.
- **I. Photos:** workshop's own photos, stock photos (static in the repo), or a mix.
- **J. Offline use in the workshop:** needed or not (Firestore offline persistence, conflict
  handling).

## 7. Lessons from the previous projects (avoid repeating them)

Build and deploy:
- Put `vitest` (and other dev tools shared by workspaces) in the **root** `package.json`:
  npm in Cloud Build crashed installing the functions workspace when it was nested.
- Bundle functions with esbuild into `functions/lib` (MIR GRUNT does it), so `shared` code is
  included and the deploy doesn't need the workspace.
- `firebase-functions` 7 needs `firebase-tools` ≥ 14.23 (older emulators call
  `functions.config()` and crash). `firebase-tools` 15 needs Java 21 locally and
  `actions/setup-java` in CI. MIR GRUNT runs `firebase-tools ~14.27` with Java 11.
- HTTP functions: declare `invoker: "public"` explicitly; firebase-tools only sets the
  default invoker when a function is first created.
- Functions deploys need an Artifact Registry cleanup policy (the workflow sets it after a
  backend deploy); otherwise "Unhandled error cleaning up build images".
- Use the current major versions of GitHub Actions (`actions/checkout`, `actions/setup-node`,
  `google-github-actions/auth`, `actions/cache`).
- The deploy workflow builds with `FIREBASE_PROJECT` set, because the build reads published
  content from production Firestore (the service account has `datastore.viewer`). It must
  read **only public collections**. The build never touches work sheets.
- React Router with `ssr: false` + prerender fails the build if a prerendered dynamic route
  has no entries (e.g. no news yet). Handle empty collections deliberately, and seed at
  least one published item of each kind locally. Prerender paths have no trailing slash
  (Hosting adds it if `trailingSlash: true`).
- The local web build needs the Firestore emulator running (build-time reads).
- Hosting cache headers that worked: pages `public, max-age=0, s-maxage=86400`; hashed
  assets, thumbnails and static photos `public, max-age=31536000, immutable`. The `**` rule
  must come first so specific rules override it. Verify on the Hosting emulator. Immutable
  files need a new name when they change (`-v1`, `-v2`). Not deployed yet = may overwrite.
- `/pisarna/**` needs its own rewrite to the staff app's `index.html` and no long cache on that
  `index.html`.
- Thumbnails: before the build, a script downloads every published photo once and writes
  480/960 px WebP copies plus a manifest; keep the folder in the Actions cache. Show upright
  photos whole instead of cropping them.
- Photos the client will never change (hero, services) can live static in
  `web/public/photos` instead of the CMS. Ask.
- Styled 404 page: without one, Hosting shows Firebase's default page.
- Image scripts with `sharp`: it resolves from the repo root, so run temporary scripts there
  and delete them afterwards.

CMS (MIR GRUNT used FireCMS; Paler builds its own, so take the ideas, not the code):
- No FireCMS here, so none of its workarounds are needed (pinned version, react-router
  override, `legacy-peer-deps`, `patch-package` translations).
- Singletons (pages, settings): no create or delete in the UI, created by the seed script;
  rules allow `create` only for admins and only for the known IDs.
- Images: a map field `{ path, alt, caption? }`, random file names, resize to WebP in the
  browser before upload, and a save-time check (in the form and in the rules) that every
  image has alt text.
- Things FireCMS gave for free that we must build: unsaved-changes warning, draft vs.
  published toggle, list pagination, upload progress and errors, confirm before delete,
  role-based navigation, Slovenian date formats.
- Code-level defaults can override stale CMS texts when the business changes a rule (MIR
  GRUNT ignores CMS texts mentioning removed concepts). Prefer fixing the CMS content, but
  keep the site correct either way.
- Verify the deployed staff app by loading `/pisarna` and checking `/__/firebase/init.json`.

Functions, mail and personal data:
- Mail from the client's own domain mailbox over SMTP (e.g. `splet@<domain>`, port 465), login
  in Secret Manager: no paid mail service needed. If sending fails, the record is still saved
  and the CMS shows "not sent".
- Public forms: honeypot field and minimum fill time against bots; validate everything
  server-side; never trust the browser.
- Sequential numbers (`2026-0001`) in a Firestore transaction on a counter document.
- Scheduled deletion function runs nightly (Europe/Ljubljana), needs `cloudscheduler.admin`
  for the deploy account (already in `docs/deploy-setup.md`).
- Rebuild on publish: the CMS calls a function with the editor's ID token; the function
  checks the claim and dispatches `deploy.yml` (Paler: `content`, the live commit; see
  `docs/rebuild-on-publish.md`) with a fine-grained GitHub token
  (Actions: read and write, this repo only); a 45 s cooldown merges bursts of saves.

Process:
- Two Storage emulators share a temp folder and one that stops crashes the other. Paler's
  tests therefore run with their own `TMPDIR` (functions/package.json).
- Local emulator ports can be taken on the owner's Mac: port 8080 by `mitmweb` (use Firestore
  8085), and the **other projects' emulators** (MIR GRUNT, PGD-MS) may be running. They share
  the Storage emulator's temp folder and crash each other (ENOENT). Before running tests,
  check for running emulators (`lsof -i :8085 -i :8186 -i :9199`) and use separate ports
  (Paler: pick a distinct set, e.g. Firestore 8285, Storage 9299, Auth 9399, Functions 5201,
  Hosting 5202, UI 4200, hub 4600, logging 4700, test config 8386/9799/4620/4720). Never
  stop the owner's processes without asking.
- The in-app browser pane can't load the Storage emulator URL (`127.0.0.1:<port>`); photos
  look blank there locally. That's expected.
- After each deploy: watch the run, then check the live site with `curl` (status codes, a
  piece of content, cache headers) and report. Mention warnings in the log.
- Production public content can be checked without credentials through the public Firestore
  REST API (`runQuery` with `published == true`). Work sheets can't, and that is how it
  should be.
- Give time estimates only from measurements in a comparable environment.
- Keep a project-progress memory: what is merged/deployed, decisions, next steps. The owner
  works in small steps across many sessions.

## 8. Working with the owner

- Small PRs with clear descriptions (what, why, how tested). The owner says "merge" and
  "deploy …" explicitly; nothing else counts.
- Explain owner actions as numbered click-by-click steps with exact URLs and commands in
  separate code blocks; say what output to expect and what to send back.
- Ask before decisions that change the model or the look; offer a recommendation first.
- Show visual work (design directions, work-sheet screens, print layout) as a preview or
  screenshot before asking for approval.
- The owner may edit content in the CMS between sessions. Re-read production (public API)
  before assuming its state.

## 9. First session checklist

1. Read `CLAUDE.md` and this file; skim the MIR GRUNT repo layout (and PGD-MS for news).
2. Run the kickoff interview: section 3.1 first, then the shape of 3.4 (ask for a photo of a
   current work sheet). Record the answers in section 3 and commit them with the skeleton.
3. Build step 1 (skeleton) on `feat/skeleton`, open a PR.
4. Once the owner has the Firebase project ID, fill it into `docs/deploy-setup.md` and walk
   the owner through section 5.
