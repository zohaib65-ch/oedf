# Setup and Deployment

## Local setup

Prerequisites: Node.js 24+, npm, access to the project's MongoDB Atlas cluster (your IP address added under Atlas → Network Access), and a Brevo SMTP login and key for outgoing email (Brevo is used locally too).

```bash
npm install
cp .env.example .env            # then fill in the empty values
npm run db:indexes              # create the indexes
npm run db:seed                 # offices, settings, starting list items; asks once for the first Super Admin's email and password
npm run db:seed:sample          # optional: labelled sample content so public pages have data
npm run dev                     # http://localhost:3000
```

| Script                                | What it does                                                                               |
| ------------------------------------- | ------------------------------------------------------------------------------------------ |
| `npm run dev` / `build` / `start`     | Next.js                                                                                    |
| `npm run typegen`                     | `next typegen`: the route types (`PageProps`, `RouteContext`) that lint and typecheck need |
| `npm run lint` / `typecheck` / `knip` | ESLint, `tsc --noEmit`, unused files, exports and dependencies                             |
| `npm run format` / `format:check`     | Prettier write / check                                                                     |
| `npm run db:indexes` / `db:seed`      | Sync indexes from the schemas / seed (the database in `.env`, or `--database=<name>`)      |
| `npm run db:seed:sample`              | Development sample content (never in production)                                           |
| `npm run check`                       | `typegen`, `lint`, `typecheck` and `knip` in sequence                                      |

## Environment variables

Validated by `src/env.ts` and checked on every start and build; the error names the variable and never prints its value. Copy `.env.example` to `.env` and never commit it. **Local development needs six lines** (`NEXT_PUBLIC_SITE_URL`, `MONGODB_URI`, `BETTER_AUTH_SECRET`, `CLOUDINARY_FOLDER`, `SMTP_URL`, `EMAIL_FROM`; `.env.example` shows the Brevo format for the last two; add `CLOUDINARY_URL` to try uploads). Nothing has a built-in default. The rest become required only on a real deployment (a site URL that is not `localhost`).

| Variable               | Where                                                                                                          | Purpose                                                                                                                                                                                                                                                                                   |
| ---------------------- | -------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SITE_URL` | Always                                                                                                         | The site's address (links, metadata, same-origin check). Auth uses it too                                                                                                                                                                                                                 |
| `MONGODB_URI`          | Always                                                                                                         | Connection string; must be a replica set (Atlas clusters are)                                                                                                                                                                                                                             |
| `BETTER_AUTH_SECRET`   | Always                                                                                                         | Session signing secret, 32+ characters (`openssl rand -base64 32`)                                                                                                                                                                                                                        |
| `CLOUDINARY_FOLDER`    | Always                                                                                                         | Folder for every upload: `oedf-dev` locally, `oedf-preview` on previews, `oedf` in production. Never derived from the site URL, so a preview cannot write into production                                                                                                                 |
| `CLOUDINARY_URL`       | Deployment (dev: uploads say "not configured" until set)                                                       | `cloudinary://<key>:<secret>@<cloud>`; Cloudinary console, Settings, API Keys, "API environment variable"                                                                                                                                                                                 |
| `SMTP_URL`             | Always                                                                                                         | Brevo: `smtps://<SMTP login>:<SMTP key>@smtp-relay.brevo.com:465`, from Brevo, SMTP & API. An `@` in the login is written `%40`                                                                                                                                                           |
| `EMAIL_FROM`           | Always                                                                                                         | The "from" address on every email, for example `OEDF <contact@oed-foundation.org>`; must be a sender or domain verified in Brevo                                                                                                                                                          |
| `CRON_SECRET`          | Deployment (dev: the cleanup endpoint refuses every call)                                                      | Protects the daily upload cleanup call; 32+ characters                                                                                                                                                                                                                                    |
| `NGENIUS_*`            | Optional everywhere (until all three are set, `/donate` hides the form and shows the bank and wallet accounts) | Network International N-Genius, the donation gateway: `API_URL` (`https://api-gateway.sandbox.ngenius-payments.com` or the live `https://api-gateway.ngenius-payments.com`), `API_KEY` (portal: Settings > Integrations > Service Accounts) and `OUTLET_REF` (the outlet donations go to) |

Derived, so not variables: the log level (debug in development, info in production), the Cloudinary cloud name (from `CLOUDINARY_URL`), and the auth base URL (the site URL). The first Super Admin's email and password are **not** configuration: `npm run db:seed` asks for them once (or takes `--email` and `--password`) and stores the account in the database. Secrets are never pasted into chat or committed.

## Database and checks

**Database: MongoDB Atlas, never a local MongoDB** (the client's decision). Locally `.env` points at the development database `oedf-dev`; production's `oedf` is set only on the host. `npm run dev` and the `db:*` scripts use `oedf-dev`. Every `db:*` script prints the database it will touch before doing anything, takes `--database=<name>`, and refuses a database whose name does not end in `-dev` unless that name is passed with `--database` (`scripts/database-target.ts`). The seeds are safe to repeat; `db:seed:sample` adds content labelled as sample.

A phase is done when `npm run check` (lint, typecheck, Knip) and `npm run build` pass. The project has no automated tests; changes are checked by hand in the browser, and each deploy by the go-live smoke test below. **CI** (`.github/workflows/ci.yml`) runs `npm ci`, the format check, `typegen` (route types are generated, not committed), lint, typecheck, Knip, the build and `npm audit --audit-level=high`.

## Uploads, email and the cleanup job

- **Email** goes through Brevo everywhere, including local development, so every email really arrives: use your own address when you try a form locally.
- **Cleanup job:** the host's daily cron calls `POST /api/v1/internal/cleanup-uploads` with `Authorization: Bearer <CRON_SECRET>` (a `GET` works too, for Vercel cron). It deletes uploads still `pending` after 24 hours and never touches saved files. Without `CRON_SECRET` the endpoint refuses everyone.

## Deployment (Vercel, MongoDB Atlas, Cloudinary)

The owner connects the GitHub repository to Vercel and pushes; nothing is deployed from a developer machine. Production deploys from `main`; the `staging` branch deploys to `https://staging.oed-foundation.org` (D50). The domain and sending address are placeholders until the client confirms them (C1).

**Environment variables** (Vercel, Settings, Environment Variables). The owner enters every secret there directly; secrets are never pasted into chat, email or a ticket. The app refuses to build when one is missing or malformed, and names it without printing the value.

| Variable               | Production                                                                                   | Preview                                                                          |
| ---------------------- | -------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SITE_URL` | `https://www.oed-foundation.org` (C1)                                                        | `https://staging.oed-foundation.org` (the same-origin check compares against it) |
| `MONGODB_URI`          | Atlas string ending `/oedf`                                                                  | Same cluster, ending `/oedf-preview` (never `/oedf`)                             |
| `BETTER_AUTH_SECRET`   | 32+ random characters (`openssl rand -base64 32`)                                            | A different value                                                                |
| `CLOUDINARY_URL`       | `cloudinary://<key>:<secret>@<cloud>`                                                        | Same account                                                                     |
| `CLOUDINARY_FOLDER`    | `oedf`                                                                                       | `oedf-preview`                                                                   |
| `SMTP_URL`             | Brevo `smtps://<SMTP login>:<SMTP key>@smtp-relay.brevo.com:465` (`@` in the login as `%40`) | Same                                                                             |
| `EMAIL_FROM`           | `OEDF <contact@oed-foundation.org>`                                                          | Same                                                                             |
| `CRON_SECRET`          | 32+ random characters; Vercel sends it to the cron job                                       | A different value                                                                |
| `NGENIUS_*`            | The live URL, API key and outlet                                                             | The sandbox URL, API key and outlet, never the live ones                         |

**Donations (N-Genius).** The client creates the API key in the N-Genius portal and shares it securely, with the outlet reference. Optionally add a webhook there pointing at `<site URL>/api/v1/donations/notifications`. Try a sandbox payment end to end before entering live keys. Run `npm run db:indexes` once for the new `donations` collection.

**Atlas:** Network Access must allow Vercel's functions. Their addresses change, so this is `0.0.0.0/0` with a long database password, unless the Vercel plan has static outbound IPs. Turn on backups. The production database starts empty except for the offices, settings and Super Admin: `npm run db:reset-for-launch -- --database=oedf` shows what it would remove, and `--confirm` removes it. Run `npm run db:indexes -- --database=<name>` against each database after a deploy that changes a schema.

**December 2026 change request: once per database, in this order.** The migrations name their database (`--database=`); `db:indexes` and `db:seed` take it the same way (`-- --database=oedf`). Do production (`oedf`), then staging (`oedf-preview`); `oedf-dev` is done.

1. Take an Atlas backup (snapshot) of the database.
2. Deploy the release, then straight away run steps 3 to 6 (the old offices' codes stop matching the code until step 3 is done).
3. `npm run db:rename-departments -- --database=oedf` shows the four renames; add `--confirm` to make them. Each office keeps its id, users, director and notification email. Run this before `db:seed`, or the seed creates the four offices again beside the old ones.
4. `npm run db:rename-submission-statuses -- --database=oedf` shows how many submissions use the old statuses; add `--confirm` to rename them.
5. `npm run db:indexes -- --database=oedf`: drops the old `applicationId` index of `scholarshipAwards` and adds `listItems`, `jobPlacements`, and the `submissionId` indexes of vacancies and institutions.
6. `npm run db:seed -- --database=oedf`: adds the starting course, job, business and internship categories to their empty lists. It creates no office after step 3 and changes nothing else.
7. In the portal, Settings, Offices: enter each office's director name (C9: Prof. Omar Farooq, Sara Hameed, Waqar Ali, Abu Sufiyan, Khansa Anwar; data, never code) and its notification email, where new-submission notices go. An office without one gets no notice.
8. In Settings, check the upload size limits: every form's files use them.
9. As Department 01's Director, in Lists, add at least one course and one scholarship category. Until then Student Registration and the scholarship form cannot be sent (F29).
10. Run the go-live smoke test below.

**Office of the President (December 2026): once per database, after the steps above.** It adds an office, a role and four submission statuses, and changes no existing record, so it needs no migration.

1. Deploy the release, then run `npm run db:seed -- --database=oedf` (and `oedf-preview`): it creates the sixth office, Office of the President (`/office-of-the-president`), and changes nothing else.
2. In the portal, Settings, Offices, Office of the President: enter the President's name (Muhammad Aslam; data, never code) and the office's notification email, where new inquiries are announced.
3. In Users, give the President an account with the President role and the Office of the President as office (the role is refused for any other office); the office's staff get the Staff role in the same office.
4. Smoke test: send the form on `/office-of-the-president` with a small PDF; the reference reads `OEDF-PRE-<year>-000001`, both emails arrive, and the inquiry shows in Submissions as New Inquiry. Archive it afterwards, or remove it as in step 7 of the smoke test below before launch.

**DNS** (at the domain's registrar): the apex `A` record and the `www` `CNAME` that Vercel's Domains page shows (usually `A @ 76.76.21.21` and `CNAME www cname.vercel-dns.com`), with the apex redirecting to `www`, and `CNAME staging cname.vercel-dns.com` for the preview. In Vercel, Domains, add `staging.oed-foundation.org` and assign it to the `staging` Git branch, so only that branch uses it; other preview deployments get a per-commit address, where forms fail the same-origin check. For email, the SPF, DKIM and DMARC records the mail provider gives for the sending domain. Vercel issues the HTTPS certificate.

**Cloudinary:** PDF delivery on; no unsigned upload preset; Strict Transformations off on purpose (see architecture.md, "Files").

**Cron:** `vercel.json` runs `/api/v1/internal/cleanup-uploads` daily at 02:00 Pakistan time; it removes uploads never saved with a form.

**Visitor IP** (rate limits, sign-in limit, audit log): on Vercel it comes from `x-vercel-forwarded-for`, which only Vercel sets. On any other host the reverse proxy must set `X-Real-IP` to the connecting address (Nginx: `proxy_set_header X-Real-IP $remote_addr;`); without it every visitor shares one rate-limit bucket. `X-Forwarded-For` is never trusted, because a visitor can fill it in (`src/server/security/client-ip.ts`).

**Security headers** come from `src/lib/security-headers.ts` (see architecture.md). After a deploy, `curl -I https://www.oed-foundation.org` shows them.

**Go-live smoke test** (after each deploy to production or staging, about 10 minutes). Use an email inbox you can read; on staging, the same steps check the preview setup.

1. `https://<domain>/api/v1/health` answers `ok`, and `curl -I https://<domain>` shows the security headers.
2. `/apply` shows one form: choose an office (the Chief Executive Office, one of the four departments or the Office of the President). Each office shows its categories: the CEO Office four, Department 01 four, Department 02 five, Department 03 two and Department 04 three; the Office of the President opens its one form at once.
3. Open `/apply?office=department-04&category=career` and submit the form as "Smoke Test", with your own email, any valid CNIC, and one small PDF where it asks for a file (attach a CV: Career Counselling & Consultation is not confidential, so the office email names the form). The page shows the Application Tracking Number, such as `OEDF-D4-CAP-2026-000001`. Note it.
4. The confirmation email with that reference reaches your inbox within a few minutes, and the office's notification email gets the new-submission notice (check spam too; if neither comes, check `SMTP_URL`, that `EMAIL_FROM` is verified in Brevo, and the domain's SPF and DKIM records from Brevo).
5. At `/application-status`, enter the reference and your email: the status shows "Received".
6. In the portal, open Submissions, find the reference, and open the file: it opens in a new tab through the 5-minute link. The opening is recorded in the `auditLogs` collection.
7. Delete the test data:
   - **Before launch** (no real records yet): `npm run db:reset-for-launch -- --database=oedf` shows what it would remove (only the test submission, its file record, the counter, the audit entries and the sessions), then add `--confirm`. On staging, use `--database=oedf-preview`. It signs everyone out.
   - **After launch** (real records exist): do **not** run the reset. Archive the test submission in the portal instead (a Director's action); submissions are never deleted.
   - Either way, delete the uploaded PDF in the Cloudinary console, under `oedf/submissions/<form key>` (`oedf-preview/submissions/<form key>` on staging).

Apply each monthly Next.js security release.

**Lighthouse:** `npx lighthouse <url>` (mobile by default) against `npm run build && npm run start`. The simulated LCP is a pessimistic estimate for a Next.js page (it counts every script fetched before the first paint); `--throttling-method=devtools` measures with throttling actually applied.
