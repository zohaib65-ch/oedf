# Architecture

One Next.js application: public website, staff portal (`/portal`) and REST API (`/api/v1`) in the same codebase. All business logic lives in one server-only service layer, so every rule exists in exactly one place.

## Stack and key decisions

| Area       | Choice                                                                                                  | Why / consequence                                                                                                                                                              |
| ---------- | ------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Framework  | Next.js 16.4, App Router, Turbopack, Cache Components off (pages render per request for the CSP nonce)  | Data is dynamic by default; public reads opt in to caching                                                                                                                     |
| Language   | TypeScript 6.0 (`strict`, `noUncheckedIndexedAccess`, `noImplicitOverride`)                             | Not 7: `typescript-eslint` supports below 6.1 only. Revisit when it adds support                                                                                               |
| Styling    | Tailwind CSS v4 through `@tailwindcss/postcss`, shadcn/ui on Radix (its Calendar on `react-day-picker`) | The setup the Next.js docs describe (the starter's `@tailwindcss/turbopack` loader is undocumented)                                                                            |
| Database   | MongoDB 8 + Mongoose 9, as a replica set                                                                | Transactions need a replica set. No Prisma: it does not support MongoDB in its current major version                                                                           |
| Auth       | Better Auth + MongoDB adapter                                                                           | Staff email and password; no public sign-up                                                                                                                                    |
| Validation | Zod 4, shared by forms and API                                                                          | One schema validates in the form and again in the API                                                                                                                          |
| Tooling    | npm, Node 24, ESLint 9 (strict type-checked), Prettier, Knip, Husky                                     | Knip enforces "no unused code"; dependencies are added only when used. ESLint 9, not 10: `eslint-plugin-import` crashes on ESLint 10 whenever it reports an import-order error |
| Logging    | pino                                                                                                    | Server only; never logs secrets or personal documents                                                                                                                          |

Later phases add Cloudinary, Nodemailer with React Email, and React Hook Form (see the project brief). There is no CAPTCHA: public forms are protected by a honeypot and a per-IP rate limit (D51). There is no rich text editor: long text is plain text in a shadcn Textarea, shown by `FormattedText` (open-questions D13).

Decisions with consequences:

- **One service layer and one API.** Every client-side read and write goes through `/api/v1`; there are no Server Actions for data changes. Server Components call services directly and never call the app's own API over HTTP.
- **`mongodb` is a direct dependency** (it is the peer dependency of Better Auth's Mongo adapter), so Mongoose and the adapter share one driver copy and Better Auth can reuse Mongoose's client for transactions.
- **npm** with a committed `package-lock.json`. Install scripts are allow-listed in `package.json` (`allowScripts`): `esbuild` and `mongodb-memory-server` run, `fsevents` does not.
- **shadcn components import `cn` from the `cn` package** (not from `src/lib/utils.ts`). `src/components/ui/` and `src/hooks/use-mobile.ts` are CLI output: ESLint skips them and Knip ignores their unused exports, but Prettier and TypeScript still check them.

## Layers

```text
Client components (portal screens, public forms)
   │  typed API client (apiPost, apiPatch)          (portal saves)
   ▼
Route handlers   src/app/api/v1/**/route.ts        parse → authenticate → authorize → call service → respond
   ▼
Services         src/server/services/*.ts          rules, permissions, transactions, audit log, cache invalidation
   ▼
Repositories     src/server/repositories/*.ts      Mongoose queries only; return plain objects
   ▼
MongoDB          models in src/server/db/models/
```

1. Route handlers parse params and body with Zod, load the session, check the permission, call one service function and return the standard response. No Mongoose in routes, pages or components.
2. Services take a typed context (acting user, role, office) plus validated input. They enforce rules, run multi-document writes in a transaction, write an audit entry per change and invalidate cache tags.
3. Only repositories import Mongoose models. They use `.lean()`, select only needed fields and return plain objects with `id` as a string.
4. Every file under `src/server/` starts with `import "server-only"`.

```mermaid
sequenceDiagram
  participant B as Browser
  participant H as withApiHandler + route
  participant S as Service
  participant P as Repository
  B->>H: POST /api/v1/... (Origin header)
  H->>H: reject if Origin is not the site's own
  H->>H: Zod parse, session, permission
  H->>S: one service function
  S->>P: queries (transaction for several writes)
  P-->>S: plain objects
  S-->>B: { "data": … }  (any error → { "error": … })
```

## HTTP layer

- `withApiHandler()` (`src/server/http/handler.ts`) wraps every route handler. It rejects `POST`, `PUT`, `PATCH` and `DELETE` whose `Origin` is not `NEXT_PUBLIC_SITE_URL`'s origin, and maps typed `AppError`s and Zod errors to the standard format. Unexpected errors are logged and returned as a generic `INTERNAL_ERROR`.
- Success `{ "data": … }` (lists add `"meta": { "page", "pageSize", "total" }`). Error `{ "error": { "code", "message", "details": { "fieldErrors" } } }`.

| Code               | Status | Code                | Status |
| ------------------ | ------ | ------------------- | ------ |
| `VALIDATION_ERROR` | 400    | `CONFLICT`          | 409    |
| `UNAUTHORIZED`     | 401    | `PAYLOAD_TOO_LARGE` | 413    |
| `FORBIDDEN`        | 403    | `RATE_LIMITED`      | 429    |
| `NOT_FOUND`        | 404    | `INTERNAL_ERROR`    | 500    |

- **Connection:** one Mongoose connection cached on `globalThis` (no new connection per hot reload), `sanitizeFilter` on (request input can never inject query operators), `autoIndex` off in production.
- **Caching:** public service reads use `"use cache"` with `cacheLife` and `cacheTag` (settings: tag `settings`, hours), invalidated after writes. **Invalidation:** this app writes through route handlers, where `updateTag` is not available (it works only in Server Actions). A service that changes content calls `revalidateTag(tag, { expire: 0 })` (tags in `src/lib/constants/cache-tags.ts`) after the write commits, so the next page view is a cache miss and staff see their change at once. `"use cache"` is enabled by `experimental.useCache` in `next.config.ts`, since Cache Components are off. The root layout calls `await connection()`, so every page renders at request time and `npm run build` never needs a database. Portal data is per-user and never cached on the server.
- **Public pages:** a page is a static shell (banner, header, footer) plus content components that call `await connection()` and a cached service, inside `<Suspense>`. Filters and paging come from URL search params, parsed by `src/lib/validations/list-params.ts` (bad values are ignored). An unknown slug renders the not-found page with `noindex` and status 200, because the shell has already been sent. The header navigation is part of the shell; the highlighted item is a style rule streamed in by `ActiveNavStyle`, because reading the path inside the nav would stream the whole nav after the footer.
- **Environment:** `src/env.ts` validates variables with Zod; `next.config.ts` runs it on every start and build, so the app refuses to run with a bad variable.

## Folder structure

```text
.github/workflows/ci.yml      format, typegen, lint, typecheck, knip, build, audit
.husky/pre-commit             lint-staged
docs/                         five documents, plus reference/ (client files, kept until design sign-off)
public/brand/                 OEDF logos only
scripts/                      seed.ts, sync-indexes.ts, reset-for-launch.ts; migrations/ (one-off scripts such as rename-departments.ts, rename-submission-statuses.ts)
src/
  app/                        (site)/ (layout, home, error), portal/(dashboard)/, api/auth/[...all], api/v1/health, not-found, global-error, layout, globals.css, icons
  components/                 ui/ (shadcn), shared/, site/ (header, footer, cards), portal/
  features/                   one folder per public page group: home, about, team, governance, departments, programs, institutions, careers, research, news, faqs, contact, apply, application-status, donate, legal; forms/ (the form engine and its definitions); submission-review/ (portal)
  content/                    typed draft copy (home, about, governance, legal, staff guide)
  hooks/                      use-mobile.ts (shadcn)
  lib/                        constants/ (enums, departments, site, navigation, labels, cache-tags), validations/ (list-params), seo, structured-data, og-image, format, query-string, auth-client
  server/
    auth/                     auth.ts (Better Auth), session.ts (requireSession)
    db/                       connection.ts, define-model.ts, models/ (one per collection, all-models.ts, shared.schema.ts)
    http/                     handler.ts, errors.ts, responses.ts
    lib/logger.ts
    payments/                 ngenius.ts (the donation gateway, Network International N-Genius)
    repositories/  services/
  env.ts
```

- Used by one feature: `src/features/<feature>/`; by two or more: `src/components/shared/` (generic) or `src/components/site/` (public-site specific, such as cards). `src/components/ui/` holds only shadcn CLI output; change looks through tokens and `cva` variants, or wrap in `shared/`.
- Route files stay short: load data, compose components. Alias `@/` is `src/`. No barrel `index.ts` (`all-models.ts` is a list for the index script, not a barrel).
- Only `src/server/storage/cloudinary.ts` talks to the Cloudinary SDK.

## Public forms and security

- **Layers for a form:** the browser validates with the same Zod schema as the API (`src/lib/validations/`), sends JSON through `src/lib/api/client.ts`, and shows server field errors next to the fields. The route handler parses the body, runs the guard, then calls one service function.
- **Guard** (`src/server/security/public-form-guard.ts`): honeypot first, then a per-IP fixed-window rate limit stored in `rateLimits` (the IP only as a hash, a TTL index removes old buckets). The status lookup, requested documents and appeal reference check also limit each reference number, email and phone to 20 tries an hour and 50 a day whatever the IP, so guessing cannot be spread across IPs. Sending an appeal checks its reference again and counts against the same reference-check limit, so the form is not a way round it. No CAPTCHA and no keys (D51).
- **Email** (`src/server/email/`): Nodemailer plus React Email templates. Sending never throws into the caller.
- **Forms** (`src/components/forms/`): fields built on shadcn `Field` with the description and error linked by `aria-describedby`, an error summary that takes focus and links to each field (react-hook-form's own focus is off), and a hidden honeypot. A long form keeps one form instance across its steps, so answers survive Back.
- **Not yet built:** security headers and the Content-Security-Policy (Phase 7).

## Files (Cloudinary)

- **Two kinds of asset.** Public images (news covers, program images) are `upload` assets, delivered through `next/image` with a Cloudinary loader that requests resized copies. Personal documents (every file sent with a public form, and CVs) are `authenticated` assets: neither the original nor any resized copy can be fetched without a signed link.
- **Staff access** to a personal document uses `private_download_url` with `expires_at` five minutes ahead, created per request after the permission check. `cloudinary.url()` is never used for these files, because its signed URLs do not expire.
- **Strict Transformations is off on purpose.** It would block the resized public images the `next/image` loader requests, and it is not needed to protect personal documents, since authenticated assets already need a signature for every delivery, original or resized. Do not turn it on without changing the image loader.
- **Uploads are always signed.** The server signs each upload with a random public ID, the allowed formats and `overwrite=false` (a signature stays valid for an hour, so without it a checked file could be replaced); the size limit (5 MB; for form files the field's limit set in Settings: the form-file limit, 5 MB by default, or the research-file limit, 10 MB by default, each at most 20 MB) is checked before signing and again after the upload; there is no unsigned preset. The folder comes only from `CLOUDINARY_FOLDER` (`oedf-dev` locally, `oedf-preview` on previews, `oedf` in production), so a preview or local build never writes to the production folder.
- **Deleting is restricted.** Public IDs come from the browser, so the server deletes a file only if it is in the folder it signed, still `pending`, and fails the format or size check.
- `globals.css` imports `tw-animate-css` and `shadcn/tailwind.css` (dev dependencies) for the animated shadcn components. The shared gold button is `CtaButton`, a variant wrapper in `shared/`.

## Auth and permissions

Staff sign in with email and password; Better Auth serves `/api/auth/*`. Public sign-up is disabled.

| Setting             | Value                                                                                                                                                                                     |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Minimum password    | 9 characters (`MIN_PASSWORD_LENGTH`; the client's decision, open-questions D31), also on admin-created accounts (a before-hook adds this: the admin `createUser` only checks the maximum) |
| Sign-in rate limit  | 5 attempts per minute, then `429`                                                                                                                                                         |
| Session cookie      | `HttpOnly`, `SameSite=Lax`, `Secure` in production, 7 days                                                                                                                                |
| Cross-site requests | A request with a session cookie from another origin gets `403`                                                                                                                            |
| Accounts            | Created by Super Admin only; deactivated (banned). Deleted only while the person has no work history (D52)                                                                                |

The cookie is `Secure` in production, so over plain `http://localhost` use Chrome or Firefox (Safari rejects it).

| Role          | Who                                   | Scope                                                                 |
| ------------- | ------------------------------------- | --------------------------------------------------------------------- |
| `SUPER_ADMIN` | Technical administrator               | Everything, including users and settings                              |
| `CEO_OFFICE`  | Prof. Omar Farooq and executive staff | Sees all offices, makes final decisions                               |
| `DIRECTOR`    | Head of one office                    | Full control of their office's modules, publishes, makes decisions    |
| `STAFF`       | Office team member                    | Works on their office's items; cannot publish or make final decisions |

- Each user has one role and one office (`departmentId`). Roles are defined once in `ROLES` (`src/lib/constants/enums.ts`); `auth.ts` registers all four with Better Auth's admin plugin (a compile-time check catches a missing one). Only `SUPER_ADMIN` gets the plugin's admin rights. The seeded Super Admin belongs to the Chief Executive Office.
- **Permissions:** strings such as `submissions:review`, `vacancies:publish`, `directives:issue` live in `src/lib/constants/permissions.ts`. One role-to-permission map (`ROLE_PERMISSIONS`) is used by the sidebar, the buttons and the server. A module owned by one office (`OWNING_OFFICE`: scholarship awards for Educational Workforce, Scholarship & Admission; vacancies and job applications for Enterprise, Business & Job Creation; programs and institutions for Vocational Skills and Technical Training; publications for Mental Health, Research & Career Counselling) works only inside that office for Director and Staff; Super Admin and the CEO Office are not tied to an office. Submissions have their own office rule (below). Only Mental Health, Research & Career Counselling may issue directives (`DIRECTIVE_OFFICE`). Every protected route handler calls `requireApiPermission(request, permission)` and every portal page calls `checkPagePermission(permission)`; a missing permission is a `403` from the API and an in-page "Access denied" view from a page (Next's `forbidden()` is still experimental, so it is not used). `src/proxy.ts` only redirects signed-out visitors away from `/portal` (it looks for the session cookie) and is never a security layer.
- **Portal screens.** Everything is built from shadcn/ui, with no other UI or table library (no TanStack). Lists are Server Components that read paging, filters and `sort` from the URL and render the shared `DataTable` (a shadcn Table with a Columns menu to hide columns). A sortable column header is a link to the new order (`sort=field` or `sort=-field`, back to page 1) with `aria-sort`; filters are a plain GET form (`FilterBar`, `FilterSelect`, `FilterInput` in `components/portal/list-filters.tsx`) whose "All" choice means no filter. List schemas share `listQuerySchema`, `filterEnum`, `filterDate` and `sortParam` (`src/lib/validations/common.ts`); a bad value falls back to the default, so an edited link still opens. Short forms (a status change with its reason, a note) open in a Dialog; saves go through `/api/v1` with `apiPost` / `apiPatch`, then a toast and a page refresh. A record that does not exist shows the portal's not-found view (`orNotFound`).
- **Account actions** (sign-in, password change, name change, session revoke, password reset) are Better Auth's own endpoints; an after-hook writes each to the audit log. Invitations and resets are one flow (`requestPasswordReset`, link valid 24 hours, sessions revoked on reset); the invitation creates the account with a random password nobody knows, so no administrator ever chooses or sees a password.

## Forms and submissions

- **One engine for every public form.** Each form is a definition file in `src/features/forms/definitions/`, listed in `form-registry.ts` (which checks every definition when it loads: unique kebab-case keys, a 2 to 6 letter code, camelCase field keys unique across the whole form, `showWhen` targets that exist, and, for every way through the form, at most one location field, applicant fields of the right type, a declaration, and publication and "at least one" fields that are on that path; and no two categories of one office with the same value). A definition holds the key (the form's id and upload folder), office, reference code, title, sections and fields, options, uploads, conditional fields (`showWhen`), "at least one of these" rules per section, and submit label (`form-definition.ts`).
- **Settings per option.** A unified form's option may carry its own applicant fields, declaration (text and checkbox words), `isConfidential` flag, `publication` mapping, `referenceCheck` (an appeal: the reference and mobile fields checked against an earlier submission, and the department and category fields filled from it) `meeting` (a meeting request: approving it records the agreed date, time and type), `createsAward` (a scholarship: approving it records its award in the same transaction), `institution` (a Department 03 branch or affiliation application: name, type with the institution type each choice means, address and district fields), `recommendation` (the Director's recommendation note the option takes: appointment, placement, initiative or proposal; a record only, with no financial or institutional commitment), `vacancy` (an employer's registration: which answers make its vacancy) and `isPlacementCandidate` (a job seeker Job Placement Management can match), and its own reference `code`; what an option leaves out comes from the form (`settingsForChoice` in `form-fields.ts`, used by the page, the API and the portal). Built so far: the CEO Office's form (`definitions/ceo-office.ts`): meeting request, suggestions, review and appeal, and general contact, none confidential, seen only by the CEO Office and Super Admin; Department 01's form (`definitions/department-01.ts`): student registration (courses from the Lists module), teacher / tutor application (`recommendsAppointment`), scholarship application (confidential, `createsAward`) and academic volunteer application; Department 02's form (`definitions/department-02.ts`): job seeker registration (`JSR`, placement candidate), employer / company registration (`EMP`, vacancy mapping), business & entrepreneurship application (`BEA`), internship & apprenticeship registration (`INT`) and business partnership / project proposal (`BPP`); and Department 04's form (`definitions/department-04.ts`), three options of which Mental Health and Research are confidential and Research can be published.
- **Appeals.** The applicant verifies the original reference number with their mobile number ("Verify reference number", `reference-verifier.tsx`); the department and category then show as verified text, never as inputs. The form cannot be sent until the typed pair is the verified one, and the server checks it again on submit, overwrites the department and category from the original and saves `appealOfId`. Unknown numbers and mismatched phones get the same message, and the check is rate-limited. The appeal's portal page shows the original's office, category, status and decision history, with a link when the viewer may open it; of a confidential original only office, category and status (`getAppealedSubmission`).
- **Meeting requests.** Approving one asks for the agreed date and time (Pakistan time, in the future) and type, starting from the applicant's preferred type; it is saved on the submission, shown in its summary, audit-logged and emailed to the applicant.
- **Field types:** text, long text, email, mobile (Pakistani by default, saved as `+923XXXXXXXXX`; `isInternational` also takes other countries' numbers with their code, saved as `+` and the digits), CNIC or B-Form (13 digits, dashes optional, saved without), date (optionally past or future only), number, single choice (radio or drop-down), multiple choice, list choice (`listChoice`: the active items of a Lists module list, single or several; courses grouped by category with description, eligibility and duration; the server checks each id is still active and saves the names), checkbox, file (one or several, narrowed formats, and the form-file or research-file size limit from Settings) and location (the browser's GPS position with an "Open in Google Maps" link; `Permissions-Policy` allows `geolocation=(self)`).
- **One schema per form.** `buildSubmissionSchema(definition)` (`submission-schema.ts`) is used by react-hook-form in the browser and again by `POST /api/v1/submissions`. A field is required only while it is shown (its unified-form option is chosen and its `showWhen` matches; `isFieldVisible` in `form-fields.ts` is the one rule), hidden answers are dropped, and the declaration must be ticked. A section's "at least one" rule (Research: a paper or a book file) puts its message on the first of its fields when every shown one is blank. The required checks run even after another rule fails outright, so each step shows its own missing answers.
- **One public form at `/apply`.** The applicant picks the office (CEO Office, Department 01 to 04), then one of its categories, and only that category's fields open below on the same page; changing either mounts a fresh form, so no answer from another category is kept. A category is a standard form, or one option of a unified form (its question, "How can we help you?" unless the definition words it, heads the categories; confidential ones carry a badge). An office with one category needs no second choice, and one with none shows "Coming soon". Both choices are in the address, `/apply?office=department-04&category=research`, so links open the form already chosen (`applyHref` and `OFFICE_APPLY_KEYS` in `src/lib/constants/departments.ts`); department pages link there, and the old `/apply/department-04` redirects (`src/features/apply/apply-portal.tsx`).
- **Within a form.** A standard form with several sections is one step per section, with progress, a check per step, answers kept on Back, and a review step; a one-section form or a unified form's option is one page, followed by the shared sections. Every form ends with the declaration that applies, its mandatory checkbox and the submit label (`submission-form.tsx`). A choice with "Other" opens a required "Please specify" box (a text field shown with `showWhen`).
- **Saving** (`submission.service.ts`): files are checked with Cloudinary (format, the field's size limit from Settings, the form's folder `<CLOUDINARY_FOLDER>/submissions/<form key>/`, and the field's formats), then the reference number, the file records and the submission (with the chosen option and its confidential flag) are written in one transaction. Reference numbers are `OEDF-<CEO|D1..D4>-<code>-<year>-<6-digit sequence>` from the atomic counter, the code being the option's own (Departments 01 to 03 have one per category) or else the form's. Afterwards the applicant gets an acknowledgement (only if the form asked for an email and they gave one) and the office's notification email gets a notice with a portal link and no answers; for a confidential submission it says only that a new confidential submission arrived, without the form's name.
- **Who sees what** (`submission-access.ts`): an office sees its own submissions and Super Admin sees every office's; the CEO Office sees every office's except confidential ones. Each opening of a confidential submission (its portal page or `GET /api/v1/submissions/{id}`) is audit-logged (`submission.opened`). Staff and Directors of the owning office and Super Admin start reviews, request documents (on research: "Request corrections"), mark submissions verified and add notes; only the owning office's Director (in the CEO Office, its CEO Office accounts) or Super Admin approves, rejects, waitlists, completes, publishes, archives and restores, and records appointment recommendations.
- **Research review and publishing.** A research submission's note can record an academic or editorial review (`notes[].kind`). Publishing (Approved → Published, only for an option with a `publication` mapping) creates a Publication in the same transaction: live at once, titled and summarised from the mapped answers, the applicant first among the authors followed by every co-author (OEDF is never the author), the chosen category as its tag, and linked from the submission (`publicationId`). Its PDF is attached afterwards in Publications; the submitted files stay private. Unpublished research is never on the public site.
- **Statuses** (`SUBMISSION_TRANSITIONS`, `src/lib/constants/submission-workflow.ts`), the client's list: Submitted, Under Review, Documents Required, Verified, Approved, Rejected, Waitlisted, Completed, plus Published (research) and Archived. Submitted or Under Review → any of the next five; Verified → Documents Required or a decision; Waitlisted → Approved or Rejected; Approved → Completed or Published; every status → Archived; Archived → Under Review (Restore). Review moves (Under Review, Documents Required, Verified) are staff's; the rest are decisions. The status page shows each status's label and next step (`publicSubmissionStatus`). A move is one conditional write on the status the page showed (`409` when someone moved it first), needs a reason, and is recorded in `statusHistory` and the audit log (`submission.status_changed`). Documents Required emails the applicant what is missing (reply-to the office) and shows it on `/application-status`, where the applicant (reference number and email) uploads the files: they are saved under the field key `requestedDocuments`, shown on the submission as "Requested documents", the submission moves back to Under Review with a history line by "Applicant", and the office is emailed (reference only). Every other move to Under Review, Verified, Approved, Rejected, Waitlisted, Completed or Published emails the applicant the new status (`status-update-email.tsx`, wording F43) when the submission has an email; the staff reason is never sent. An approved meeting request sends the meeting email instead.
- **Lists module** (`src/lib/constants/lists.ts`, `listItems`, `/portal/lists`): the choices forms offer without code changes: Department 01's course categories, course catalogue (each course with category, description, eligibility and duration) and scholarship categories; Department 02's job, business and internship categories. Each list belongs to an office (`LIST_DEFINITIONS`); its Director (`lists:manage`) and Super Admin add, edit, activate, deactivate and reorder items. Items are never deleted. `/apply` reads the active items (`getListOptions`), dropping courses whose category is inactive. `npm run db:seed` adds the client's starting items (`LIST_SEEDS`) to each empty list.
- **Employers' vacancies.** An employer's registration is never public. Once it is Verified or Approved, Department 02's Director publishes its vacancy (`publishSubmissionVacancy`): a Vacancy, published at once with the employer's name, its description, details and requirements taken from the mapped answers, and the deadline from the employer's date; it and the submission's `vacancyId` are saved in one transaction. /careers shows the employer's name, and job seekers apply through the existing job application flow.
- **Job Placement Management** (`placement.service.ts`, `jobPlacements`, `/portal/placements`): Department 02 matches a registered job seeker (by reference number, or from their registration) with a published vacancy, then records the referral, interviews (each move to Interview Scheduled adds one), employer feedback and recommendation notes, and the status. Every change is audit-logged; the list filters, exports CSV and feeds the overview's monthly and annual counts. Records only: no employment, contract or payment.
- **Institutions from applications.** Once a Department 03 application is Approved, its Director creates the Institution record with one click (`createSubmissionInstitution`): Proposed and not public, from the mapped name, type, address and district; it and the submission's `institutionId` are saved in one transaction, once per application, audit-logged. Staff complete it in Institutions.
- **Location.** A `location` field (Department 03) asks the browser's permission on "Use my current location" and saves latitude, longitude and accuracy, shown with "Open in Google Maps"; there is no map library. It is optional there, and the address and pictures it could replace are required.
- **Required fields** end with an asterisk on the form (the note "Fields marked * are required" heads it); optional ones say "(optional)". After sending, the reference is shown as the "Application Tracking Number".
- **Section notices.** A section's `notice` shows as an alert above its fields, for disclaimers the applicant must see (Department 02's business and partnership notes).
- **Portal per category.** The submissions list filters by category (`category=formKey:option`), so it is also each office's student, teacher, scholarship and volunteer list, and the CSV export follows the filter. The overview shows each visible category's submissions this month and this year (Pakistan time), linked to the filtered list.
- **Privacy:** lists project only the last four CNIC digits in the database query (`$substrCP`); a whole 13-digit CNIC typed in search is matched exactly. The CSV export has no CNIC or contact details. Files open through 5-minute links, each opening audit-logged.

## Vacancies and job applications

- **Vacancies:** Staff write drafts; publishing, closing, reopening and editing a published vacancy need `vacancies:publish` (a Director). A long form gets its own page (`/portal/vacancies/new`, and the form on the detail page). The deadline is a day; it is stored as the last moment of that day in Pakistan time, so the public pages and `effectiveVacancyStatus` close it on time without a job. Every change to a published vacancy expires the `vacancies` cache tag. Description and requirements are plain text shown by `FormattedText`.
- **Archiving:** job applications are never deleted. A scholarship award can be deleted by those with `awards:manage` and `content:delete`. `PATCH /job-applications/{id}` with `{ isArchived }` (the shared `ArchiveButton`) hides one from the default list (`view=ARCHIVED` shows them) and makes it read-only: status moves, notes and the interview time are refused with `409` until it is restored. Each archive and restore is audit-logged.
- **Job applications** follow `JOB_APPLICATION_TRANSITIONS` with the same conditional write as submissions (`409` when someone changed it first). They are archived, never deleted; an archived one is hidden from the default list and read-only until restored. The CV opens like any private file (`PrivateFileLink`, 5-minute link, audit-logged).
- **Shared portal pieces** added here: `ConfirmButton` (an Alert Dialog before publishing, closing, archiving or deleting), `PrivateFileLink`, `apiDelete`, `buildTimeline` (`src/server/lib/timeline.ts`) for every status-and-notes history, and `escapeRegExp` (`src/server/lib/escape-regexp.ts`) for search text.

## Programs and institutions

- **Who does what:** Staff of Vocational Skills and Technical Training create and edit draft programs and non-public institutions, and record agreements and reviews. Publishing a program (any status but Draft), making an institution public, and changing either once it is on the public site need `programs:publish` / `institutions:publish` (a Director). A program can be deleted (a published one by a Director). Institutions are never deleted (set Closed).
- **Photos:** staff upload a public `IMAGE` (signed upload, `upload` delivery, tag `pending` until saved) with a required description. `resolveImage` keeps, replaces (checked with Cloudinary) or removes it; `settleImage` confirms the new file and deletes the replaced one. Public pages get a resized link from `toPublicImage` and render it with `next/image`; `next.config.ts` allows only this account's `res.cloudinary.com/<cloud>/image/upload/` path.
- **Agreements** keep an optional signed copy as a private `AGREEMENT` file (a `fileAssets` row owned by the institution, opened like any private file). Agreements and reviews never reach the public site.
- **Web addresses** for vacancies, programs and institutions come from `uniqueSlug` (`src/server/services/slug.service.ts`): made from the title once, numbered when taken, never changed.

## Publications and directives

- **Publications** follow the program rules (Staff draft, a Director publishes, D39) and add a deletion by a Director. The full PDF is a private `PUBLICATION_PDF` file owned by the publication; staff open it like any private file, and visitors get it from `/research/{slug}/pdf`, a route handler that answers only for a published publication with a 5-minute link (D40). Replacing or removing the PDF deletes the old file after the save.
- **Directives** (`directive.service.ts`) keep one assignment per target office, each with its own status, owner, clarification, `history[]` (status changes with reason) and `updates[]` (progress notes). Every change goes through `moveAssignment`, which writes only while the part still has the status the caller saw and records who, when and why; the allowed moves are in `src/lib/constants/directive-workflow.ts`. Who may act is decided per office (`actsForOffice`) plus the permission: `directives:issue` (Mental Health, Research & Career Counselling), `respond` (the office's Director), `update` (anyone in the office), `resolve` (CEO Office). Overdue directives are counted on the overview, which links to the list filtered to them; overdue rows and parts carry an "Overdue" badge.

## News, FAQs, messages and exports

- **News and FAQs** belong to the CEO Office (`news:manage`, `faqs:manage`); deleting also needs `content:delete` (D43, D44). News follows the content pattern (cover via `resolveImage`, slug from `uniqueSlug`, `revalidateTag` on change). FAQs are short forms in a Dialog; `PATCH /faqs/order` saves one topic's order and refuses a list that does not match the topic, so a stale page cannot drop a question.
- **Team** (`team-management.service.ts`) is the Super Admin's only (`team:manage`, held by no other role): a Dialog form with an optional photo (`resolveImage`/`settleImage`), up/down ordering like FAQs (`PATCH /team-members/order` refuses a list that does not match), and the public `/team` page cached under the `team` tag (D53).
- **Messages** are scoped like the dashboard: Super Admin and the CEO Office read every office's inbox, everyone else their own office's (`message-inbox.service.ts`, D45).
- **CSV exports** (`export.service.ts`) reuse the list services with a larger page, so an export always matches what the list shows. `src/server/lib/csv.ts` writes UTF-8 with a byte-order mark and prefixes cells that start with `=`, `+`, `-`, `@` so a spreadsheet never runs them as formulas (D46).

## Online donations

- **Flow:** the donate page (`/donate`, `src/features/donate/`) and the footer's quick form (`footer-donate.tsx`, a plain GET form that opens `/donate?currency=…&amount=…` filled in) lead to `POST /api/v1/donations`. `donation.service.ts` saves the donation as Pending with a reference from the counter (`OEDF-DON-2026-000001`), asks the gateway for a payment order and returns N-Genius's payment page, where the browser goes next. N-Genius sends the donor back to `/donate/complete?reference=…` (`noindex`), which first reads the order's status from the N-Genius API, then shows only the status from our records, never what the return address says. The optional webhook `POST /api/v1/donations/notifications` triggers the same check. Paid sends the donor a receipt and the general email in Settings a notice.
- **Gateway** (`src/server/payments/`): `ngenius.ts` is the only file that knows Network International's N-Genius: it trades the API key for a short-lived access token, creates a `PURCHASE` order on the outlet (amount in minor units, our reference as `merchantOrderReference`) and reads an order's payment state. Nothing the browser or a webhook sends is trusted; the result is always read back from the API with our key. Until the three `NGENIUS_*` variables are set the donate page hides the online form and shows the bank and wallet accounts from `src/features/donate/donation-accounts.tsx`, and the API answers 503.
- **Status:** Pending, then Paid, Failed or Cancelled, set only by the gateway (staff cannot change it). Each change is one conditional update, so a result checked twice is recorded and emailed once. Paid is accepted from Failed or Cancelled too (the money arrived even if our call timed out), but only when the amount and currency match the donation; a mismatch is logged by reference only and left for staff.
- **Data:** `donations` keeps `amount` in whole units of `currency` (AED or USD), not `…Pkr`: the gateway charges in those currencies (G3). No card or bank details ever reach the app. The portal list (`/portal/donations`, `donations:read`: Super Admin and the CEO Office) is read only and adds up paid donations per currency.
- **Headers:** nothing changes. The donor leaves the site for N-Genius's page as a normal navigation, so no frame, script or `connect-src` source is added, and `payment=()` in the Permissions-Policy still applies to our own pages.

## Search engines (SEO)

- **Metadata:** every public page uses `pageMetadata()` (`src/lib/seo.ts`): title, description, canonical link, Open Graph (site name, `en_PK`, share image) and a large X card. A page's own `openGraph` replaces the layout's, so pages without an `opengraph-image.tsx` name the site-wide one; detail pages pass `hasOwnImage` and use their generated image. The root layout sets large image previews for Google; the portal, its sign-in pages and the status lookup are `noindex`.
- **Files:** `robots.ts` (portal and API disallowed), `sitemap.ts` (static pages plus every published detail page, read on request), `manifest.ts`, `icon.png`, `apple-icon.png`.
- **Structured data** (`src/lib/structured-data.ts`, JSON-LD): home has the organisation (NGO and educational organisation, one `@id`, contact point, social profiles) and the website; detail pages add breadcrumbs (starting at Home) plus a news article or event, report, job posting or educational program; the FAQ page has `FAQPage`.

## Security headers

`next.config.ts` sends the fixed headers from `src/lib/security-headers.ts` on every response, and `src/proxy.ts` sends the Content-Security-Policy on every page: a policy allowing only Cloudinary besides the site, no frames (`frame-src` and `frame-ancestors` `'none'`), HSTS (two years, preload), `nosniff`, `strict-origin-when-cross-origin`, a Permissions-Policy that turns off camera, microphone, location and payments, and `Cross-Origin-Opener-Policy: same-origin`. `script-src` allows only scripts carrying the request's random nonce (`'nonce-…' 'strict-dynamic'`, no `'unsafe-inline'`), which Next.js adds to its own scripts, so every page renders per request (D47); `style-src` keeps `'unsafe-inline'` for Radix's `style` attributes; `'unsafe-eval'` is added only in development, and Zod runs `jitless` so it never probes `eval`. `upgrade-insecure-requests` is sent only when the site URL is https. `dark:` styles are tied to a `.dark` class that is never set: the site has one light theme even on a device in dark mode.

## Coding standards

- **No dead code:** no unused files, exports, components, hooks, dependencies, variables, routes, endpoints or CSS; no commented-out code, `console.log`, `TODO`/`FIXME`, demo pages or abstractions "for later". `npm run knip` reports nothing. (`console.info`, `warn`, `error` are allowed in `scripts/`.)
- **TypeScript:** no `any`, `@ts-ignore` or non-null `!`. Derive types from Zod (`z.infer`) and Mongoose (`InferSchemaType`). Exported service and repository functions declare return types.
- **Naming:** kebab-case files; PascalCase components and types; camelCase functions; UPPER_SNAKE_CASE constants; booleans start with `is`, `has`, `can`, `should`; handlers `handleX`, callback props `onX`; services read verb + noun (`createVacancy`).
- **Shape:** one job per function (about 50 lines) and component (about 150); early returns; no nested ternaries or magic values; handle every promise (`no-floating-promises`); comments explain why, never what.
- **Styling:** theme tokens only (no hex, inline styles or arbitrary values in components); `cn()` to merge classes; Server Components by default.
- **Errors and logs:** throw typed `AppError`s, never swallow; users see friendly messages, logs get detail through pino.
- **Tooling:** ESLint flat config (`next/core-web-vitals`, strict type-checked, `import/order`: builtin, external, `@/`, parent, sibling, alphabetized). One scoped exception: `no-unsafe-class-instance-assignment` is off in `src/server/db/models/` (Mongoose types field options as a class). Prettier with the Tailwind plugin. Husky runs lint-staged on commit.
- **Node ESM:** `package.json` has `"type": "module"` and the `db:*` scripts run in native ESM through `tsx --conditions=react-server` (so `server-only` loads). Mongoose is CommonJS, so use its default import for `models` and `connection`.
- **Git:** Conventional Commits, one logical change per commit, one branch per build phase.
