# Inkwell — production codebase

A Medium-style blog platform with its own branding: reading feed, article
pages, author profiles, topics, publications, search, library, notifications,
settings, and a write/publish editor — backed by PostgreSQL (Prisma) and
Auth.js scaffolding for Google + email sign-in.

Launch strategy (agreed): **production core first, advanced features behind
flags, launch free, payments later.** `FEATURE_PAYMENTS` defaults to `false`.

> Status: runnable foundation. The UI runs with clearly labeled sample
> content and no secrets. Database-backed writes fail closed (401/503) until
> `DATABASE_URL` and auth providers are configured. This is **not** yet a
> public production deployment — see the launch checklist below.

## Stack

- Next.js 15 (App Router) + React 19 + TypeScript
- PostgreSQL via Prisma 6 (`prisma/schema.prisma`)
- Auth.js (NextAuth v5 beta) with Prisma adapter — Google OAuth + Resend
  email magic links, providers load only when env vars are present
- Zod validation on every API write (strict schemas, no unknown keys);
  rate limiting (in-memory, or shared via Upstash Redis REST when
  configured) + spam heuristics; nonce-based CSP; CSRF origin checks
- Hand-written CSS design system (serif reading column, green accent)

## Quick start (no database, sample content)

```bash
npm install
npm run db:generate   # generates the Prisma client (no DB connection needed)
npm run dev           # http://localhost:3000
```

Pages render with fictional, labeled sample stories. API reads fall back to
sample data; writes return `503 database_not_configured`.

## Full local setup (Postgres + auth)

```bash
docker compose up -d                 # local Postgres on :5432
cp .env.example .env.local           # fill in values (see below)
npm install
npm run db:generate
npm run db:deploy                    # apply migrations (baseline in prisma/migrations)
npm run db:seed                      # labeled sample authors/posts/comments
npm run dev
```

Environment (`.env.example` documents every variable):

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string |
| `AUTH_SECRET` | Auth.js secret (`openssl rand -base64 32`) |
| `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET` | Google OAuth client |
| `AUTH_RESEND_KEY` / `EMAIL_FROM` | Email magic-link sending |
| `NEXT_PUBLIC_REQUIRE_AUTH` | `true` in production: app pages redirect to `/signin` |
| `FEATURE_PAYMENTS` | Keep `false` for the free launch |
| `FEATURE_PUBLICATIONS` / `FEATURE_HIGHLIGHTS` / `FEATURE_NEWSLETTERS` | Feature flags |
| `TRUST_PROXY_HEADERS` | `true` only behind a proxy that overwrites `X-Forwarded-For` |
| `AUTH_TRUST_HOST` | `true` only behind a proxy that sets Host reliably (self-hosted prod) |
| `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` | Optional shared rate-limit store |

Never commit real secrets. `.env*` is gitignored except `.env.example`.

## Scripts

```bash
npm run dev          # development server
npm run build        # production build (no live DB or secrets required)
npm run start        # serve the production build
npm run lint         # ESLint
npm run typecheck    # tsc --noEmit
npm test             # node:test unit tests (utils/validation/spam/rate-limit/security)
npm run test:e2e     # Playwright journeys + axe scans (needs: npx playwright install chromium)
npm run db:validate  # prisma validate (needs DATABASE_URL set, any value)
npm run db:generate  # prisma generate
npm run db:migrate   # create/apply dev migrations
npm run db:deploy    # apply migrations in production
npm run db:seed      # seed labeled sample content (idempotent)
npm run db:studio    # Prisma Studio
```

CI (`.github/workflows/ci.yml`) runs four jobs on every push/PR: build
(validate → generate → lint → typecheck → build → unit tests), dependency
audit (non-blocking until a baseline is established), migrations against a
fresh Postgres service (`db:deploy` + seed), and Playwright E2E + axe
accessibility scans against the production build.

## Verification status (2026-12-12)

Verified locally (Node 24, no live database, no real secrets):

- `prisma validate` — **pass** (schema valid, placeholder `DATABASE_URL`)
- `prisma generate` — **pass** (Prisma Client 6.19.3 generated)
- `npm run lint` — **pass** (0 errors, 0 warnings)
- `npm run typecheck` — **pass**
- `npm run build` — **pass** (38 routes; static + dynamic, middleware)
- Production smoke test (`npm run start`): `/` → 200, an article page → 200,
  `/api/health` → `{"status":"ok","database":"not_configured",...}`

Note: in the sandbox where this was verified, Prisma's engine download via
Node was reset (`ECONNRESET`); engines were fetched from
`binaries.prisma.sh` with curl instead. A normal `npm install` on a regular
network fetches them via postinstall.

Database-backed flows verified 2026-12-12 against an ephemeral local
PostgreSQL 19 (throwaway credentials, localhost only, deleted after):

- `prisma db push` — **pass** (32 tables created; local engines via
  `PRISMA_*` env vars to avoid the download reset above)
- `npm run db:seed` — **pass** (4 sample users, 7 posts, 10 topics,
  16 tags, 1 publication, 2 comments, 2 user follows)
- `/api/health` with DB configured — **pass**
  (`{"status":"ok","database":"ok","features":{"payments":false}}`)
- Session-authenticated writes (test user + Auth.js session row created
  directly in the DB; this does **not** exercise Google/email provider
  sign-in): create draft (201, `DRAFT`), unpublished read (404), publish
  (200, `PUBLISHED`), read back from DB (200), list posts, clap
  (3 → 5 accumulated), bookmark toggle on/off/on, comment + reply (201),
  bad parent comment (404), follow user + topic, self-follow (422),
  unfollow/refollow, search stories + people (source `database`), report
  (201, `OPEN`), patch own post — all **pass**. Notifications were created
  for clap and follow.
- Error paths: unauthenticated writes — **401**; invalid payloads
  (empty title/content, clap count > 50, bad follow type, empty report
  reason, malformed JSON) — **422 validation errors**, no 500s.
- Reader pages now read from PostgreSQL when configured (sample fallback
  otherwise): DB-published article, author profile, home feed, and the
  signed-in Following feed all render real rows (200).

Remaining pages wired to PostgreSQL and verified 2026-12-12 against an
ephemeral local PostgreSQL 19 (throwaway credentials, localhost only,
deleted after), with a test user + Auth.js session row (this does **not**
exercise Google/email provider sign-in). 44 scripted checks, all **pass**:

- Topic page: DB topic, follower count, follow state, published posts,
  related topics, top writers; unknown topic 404s with a DB configured.
- Publication page: DB publication, followers, writers/members, posts;
  unknown publication 404s.
- Search page: stories/people/publications/topics tabs from DB queries,
  follow states, discoverability setting respected, muted/blocked authors
  hidden for the viewer.
- Library: signed-in user's bookmarks, reading lists + items, reading
  history with progress, and highlights; signed-out prompts sign-in and
  leaks nothing.
- Notifications: real rows with unread state, mark-one/mark-all read via
  `POST /api/notifications/read` (401 unauthenticated, 422 invalid).
- Settings: profile/settings loaded from DB and saved via
  `GET/PATCH /api/settings` (own account only, Zod-validated, username
  conflicts 409, email read-only); changes persist across reload.
- Also wired: landing trending/topics, home topic tabs + right rail,
  header unread badge/profile, author public lists, article follow state,
  responses list (fetched from the comments API), editor topic chips, and
  `sitemap.xml` — all DB-backed with labeled sample fallback when
  `DATABASE_URL` is unset (verified 200s in sample mode too).
- Draft and future-scheduled stories stay hidden from topic/search/feed;
  member-only paywall preview unchanged. Bug found and fixed: the
  published-posts cutoff date was captured at module load, hiding stories
  published after server start; it is now evaluated per query.
- Lint (0/0), typecheck, and production build (40 routes, no DB/secrets)
  re-verified after the changes.

Still unverified: Google OAuth and email magic-link provider flows,
payments/payouts, email delivery, and image storage/CDN — these need
external accounts and configuration. Stories manager and stats pages do
not exist yet (deferred per the launch plan).

Transformation phase 5 — Settings theme option + motion (2026-12-12):
theme selection moved from the header into Settings → Appearance
(first section, five preview radio cards; signed-out visitors get the
same section on /settings with on-device persistence, signing in
syncs to the account), plus platform-wide smooth scrolling (anchor
offset below the sticky header, instant scroll reset on route
changes) and a theme-timed motion system (page transitions,
scroll-reveal slide-up that never hides content, card cover zoom,
button lift/press, menu/dialog entrances), all respecting
prefers-reduced-motion. Unit tests 18/18, lint/typecheck/build pass,
39/39 DB checks + 11/11 sample-mode checks, Playwright/axe suite at
48 tests (execution in CI).

Transformation phase 4 — global 5-theme design system (2026-12-12; see
`docs/DESIGN_SYSTEM.md` and `docs/TRANSFORMATION_REPORT.md`): Corporate
(default), Business, Nord, Dracula, and Synthwave as complete token
themes transforming every surface (components, buttons, tags, forms,
effects, animations), an accessible preview switcher in the header and
a radio-card picker in settings, instant switching with cookie +
`UserSettings.theme` persistence across devices, legacy
System/Light/Dark preferences mapped on read, AA contrast in all five
themes, and no flash of the wrong theme. Unit tests 18/18,
lint/typecheck/build pass, 38/38 DB checks against ephemeral Postgres,
Playwright/axe suite expanded to 41 tests (5 pages × 5 themes;
execution in CI). No schema change, no new dependencies.

Transformation phase 3 — security + testing hardening (2026-12-12; see
`docs/TRANSFORMATION_REPORT.md`): nonce-based CSP (no `unsafe-inline`
scripts), CSRF origin checks on mutating APIs, member-only content no
longer leaks through list/search/single-post APIs or excerpts, strict
write schemas (mass-assignment guard), safe URL/callback validation,
1 MiB JSON body cap, rate-limit coverage on every mutation plus optional
Upstash Redis store, report target validation + dedupe, Prisma migrations
baseline (`20261212000000_init`, verified with `migrate deploy` on a fresh
database), Playwright + axe E2E suite (now 41 tests; browser download is
blocked in the verification sandbox, so E2E executes in CI — discovery
verified locally), and expanded unit tests (18/18). Security regression
checks against ephemeral Postgres: 36/36 pass.

Transformation phase 2 (2026-12-12; see `docs/TRANSFORMATION_REPORT.md`):
dark theme (System/Light/Dark header toggle, cookie + `UserSettings.theme`
persistence, SSR `data-theme` with no flash or CSP change, AA/AAA dark
contrast) and an admin moderation UI (`/admin/moderation` report queue
with status/type filters; reviewing/resolve/dismiss/hide-content/
suspend-author actions, all role-checked server-side, idempotent, and
audit-logged; non-admins get 403/404 with no data leak). Unit tests
10/10, lint/typecheck/build pass, and 43 scripted DB journey checks
against ephemeral Postgres pass. No schema change, no new dependencies.

Transformation pass 1 (2026-12-12; see `docs/TRANSFORMATION_AUDIT.md`,
`docs/DESIGN_SYSTEM.md`, `docs/TRANSFORMATION_REPORT.md`): design-token
consolidation, WCAG contrast fix (`--faint` 2.1:1 → 4.7:1), visible
`:focus-visible` states, skip link, reduced-motion support, larger touch
targets, 16px form inputs, error boundary, segment loading skeletons
(deliberately not root-level, so dynamic 404s stay 404), richer article
metadata, card queries no longer load full article bodies, rate-limiter
memory bound, and the first automated tests (`npm test`, 8 tests). Lint,
typecheck, build, unit tests, and 21 DB-backed journey checks against
ephemeral Postgres all pass. No new dependencies.

## What's implemented

**Pages:** signed-out landing, home feed (For you / Following / Latest +
topic tabs, Staff Picks / recommended topics / who-to-follow / reading-list
right rail), article page (author row, claps, bookmark, share, report,
member-only paywall preview, tags, author footer, responses), author
profiles (Stories/About/Lists), topic pages, publication page, tabbed search
(stories/people/publications/topics), library (saved/lists/history/
highlights), notifications, settings, sign-in, write editor (formatting
toolbar, local autosave, publish panel with topics/license/member-only), and
legal draft pages (terms, privacy, community rules, copyright/takedown).

**Data model:** users/profiles/settings, Auth.js accounts/sessions/tokens,
posts (draft/published/scheduled/archived, member-only, license, SEO),
topics + tags, publications + members, follows (user/topic/publication),
claps (capped at 50/user), bookmarks, reading lists + items, comments with
replies + comment claps, highlights/notes, reading history, notifications,
reports, mutes, blocks, audit log, newsletter subscribers, subscriptions +
payment events (flagged off).

**API routes** (all writes: auth guard → rate limit → Zod validation → spam
check where relevant):

- `GET/POST /api/posts`, `GET/PATCH/DELETE /api/posts/:id` (id or slug)
- `POST /api/posts/:id/publish`, `POST /api/posts/:id/clap`
- `POST/DELETE /api/posts/:id/bookmark`
- `GET/POST /api/posts/:id/comments` (threaded replies, notifications)
- `POST/DELETE /api/follows` (user/topic/publication)
- `GET /api/search`, `POST /api/reports`, `GET /api/health`
- `POST /api/notifications/read` (mark own notifications read)
- `GET/PATCH /api/settings` (own profile + settings only)
- `GET/POST /api/auth/[...nextauth]` (Auth.js)

**Production plumbing:** nonce-based CSP + CSRF origin checks
(`src/middleware.ts`), static security headers (`next.config.ts`),
`robots.ts` / `sitemap.ts`, health endpoint, docker-compose Postgres,
Prisma migrations (`prisma/migrations/`, deploy with `db:deploy`), seed
script, feature flags, route-protection middleware hook, structured API
errors (`{ error: { code, message } }`), Playwright + axe E2E suite
(`e2e/`, runs in CI).

## What's scaffolded or deferred

- **Auth providers** load only when env vars exist; no real Google/Resend
  accounts are configured. There is no dev auth bypass.
- **Payments/membership** models exist; checkout, webhooks, payouts, and tax
  are not implemented and stay flagged off.
- **Email delivery** (magic links, notifications, newsletters) needs a
  verified sending domain.
- **Image upload/storage/CDN** not wired; covers are CSS gradients.
- **Search** is Postgres `contains`; move to Meilisearch/Algolia/pg_trgm at
  scale. **Rate limiting** is in-memory per instance unless Upstash Redis
  REST env vars are set (then counters are shared, with local fallback).
- **Recommendations** are simple sorts (claps/recency/follows), not ML.
- Stats dashboard, import, custom domains, audio,
  and mobile apps are deferred per the launch plan.
- **Legal pages are drafts** marked as needing legal review.

## Deployment checklist (public launch)

1. **Decisions:** wedge/audience, final name + domain (trademark check),
   operating country (payments, tax, privacy, takedown law).
2. **Accounts you must own:** hosting (e.g. Vercel or a VPS), managed
   Postgres, domain/DNS, Google OAuth client, email provider (Resend or
   similar) with SPF/DKIM/DMARC, object storage + CDN, error monitoring
   (e.g. Sentry), analytics.
3. **Configure:** set all env vars in the host, `NEXT_PUBLIC_REQUIRE_AUTH=true`,
   `FEATURE_PAYMENTS=false`, run `npm run db:deploy`, remove sample rows
   (`isSample=true`) or start from an empty database.
4. **Harden:** set `UPSTASH_REDIS_REST_*` for shared rate limiting,
   `TRUST_PROXY_HEADERS`/`AUTH_TRUST_HOST` only behind a trusted proxy,
   CAPTCHA/Turnstile on signup and comments, spam provider, backup +
   tested restore, uptime/status page, dependency updates (make the CI
   audit job blocking once green), security review.
5. **Trust & safety:** moderation queue UI, staffing + response targets,
   appeals, copyright takedown contact/process, account export + deletion
   tested end to end.
6. **Legal:** counsel-reviewed terms, privacy, community rules, cookie
   consent where required.
7. **Launch:** private beta with founding writers, real content replacing
   samples, SEO checks (sitemap, canonical, OG), email deliverability test,
   support inbox, rollback plan.
8. **Later:** memberships/payouts only after retention is proven and a
   payment provider is verified for your country.

## Project layout

```
prisma/            schema, migrations, seed
src/app/           pages and API routes (App Router)
src/components/    header, story cards, right rail, editor, actions…
src/lib/           auth, db, env, flags, validation, rate limit, sample data
src/middleware.ts  nonce CSP, CSRF origin check, route protection
e2e/               Playwright journeys + axe accessibility scans
docker-compose.yml local Postgres
```
