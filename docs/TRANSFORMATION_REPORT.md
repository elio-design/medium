# Inkwell — Transformation Report, Pass 1 (2026-12-12)

Owner: Elio Costa. Existing-project enhancement: audit first
(`docs/TRANSFORMATION_AUDIT.md`), design system (`docs/DESIGN_SYSTEM.md`),
then the highest-priority implementation group. No rebuild, no route or
feature removal, no schema change, no new dependencies, no external
accounts/deployment/spending.

## What was improved

**Design system & accessibility**
- Consolidated tokens in `globals.css`: colour (with measured contrast),
  spacing scale, radii, shadow; hard-coded values replaced where touched.
- `--faint` `#b3b3b1` (2.1:1, WCAG fail for text) → `#737373` (4.7:1);
  `--danger` `#c94f4f` (4.45:1) → `#b3261e` (6.5:1). `--green` verified
  4.53:1 on white; `--muted` 5.33:1.
- Visible `:focus-visible` outline everywhere (previously none; editor
  and search inputs suppressed outlines with no replacement).
- Skip-to-content link + `<main id="main">` landmark target.
- `prefers-reduced-motion` honored (smooth scroll + animation off).
- Touch targets: notification icon and article action buttons ≥40px.
- Form inputs raised to 16px (prevents iOS focus zoom); sign-in email
  gets `autocomplete="email"` + `inputMode="email"`.

**UX resilience**
- `src/app/error.tsx` route error boundary (retry + feed link, no error
  details leaked to readers).
- Loading skeletons for home/library/notifications/settings/search via
  shared `PageSkeleton`. Deliberately **not** a root `loading.tsx`: that
  streamed a 200 shell and turned missing-article 404s into 200s
  (caught in testing, fixed, re-verified 404).
- 404 page: proper `<h1>`, metadata title, search as second action.

**Performance / engineering**
- Card queries no longer load article bodies: `postInclude` (Prisma
  `include` = every scalar, incl. `contentText` up to 200k chars, plus
  full topic/tag rows) replaced with explicit `postCardSelect`;
  `postDetailSelect` adds `contentText` only for the article page.
  View shapes unchanged; `mapPost` body is `[]` for cards.
- Rate limiter: expired buckets pruned past 10k entries (bounded memory
  on long-lived instances; Redis still the pre-launch move).
- Article metadata: canonical URL, OG `article` with publishedTime/
  authors/tags, Twitter card; root metadata gains OG siteName + Twitter.
- First automated tests: `tests/core.test.ts` (Node built-in runner via
  existing `tsx`, no new deps) covering slugify/reading-time/excerpt/
  formatCount/initials, spam heuristics, rate limiting, Zod schemas
  (incl. PATCH partiality), and DB row mapping incl. body-less cards.
  `npm test` script + CI step added.

## Files modified / added

- Modified: `src/app/globals.css`, `src/app/layout.tsx`,
  `src/app/not-found.tsx`, `src/app/signin/page.tsx`,
  `src/app/article/[slug]/page.tsx` (metadata only),
  `src/lib/db-content.ts` (query selects), `src/lib/rate-limit.ts`,
  `package.json` (test script; reformatted to pretty JSON),
  `.github/workflows/ci.yml` (test step), `README.md`.
- Added: `docs/TRANSFORMATION_AUDIT.md`, `docs/DESIGN_SYSTEM.md`,
  `docs/TRANSFORMATION_REPORT.md`, `src/app/error.tsx`,
  `src/components/PageSkeleton.tsx`, `src/app/{home,library,notifications,settings,search}/loading.tsx`,
  `tests/core.test.ts`.

## Functionality preserved

All routes, pages, APIs, schema, auth posture (401/422/503 contract),
sample fallback, feature flags, and business logic unchanged. No schema
migration was needed. Git repo still has no commits/identity configured
(pre-existing state; not changed).

## Dependencies

None introduced, none removed. Directive-listed skills/libraries
(UI UX Pro Max, Impeccable, shadcn, Tailwind, Playwright) are not
installed in this environment and were not installed: the existing
hand-written CSS system is coherent, and swapping it would rewrite
working styling without user-visible gain.

## Tests executed (actual results)

- `npm test` — **8/8 pass**.
- `npm run lint` — **pass** (0 errors, 0 warnings).
- `npm run typecheck` — **pass** (after adding `status`/`deletedAt` to
  the card select, which list filtering needs).
- `npm run build` — **pass**, no DB/secrets; First Load JS ~103–109 kB.
- DB journeys vs ephemeral embedded PostgreSQL (throwaway credentials,
  localhost only, deleted after; schema push + seed; production server;
  test user + Auth.js session row — **not** Google/email provider
  sign-in): **21/21 pass** — health `database:"ok"`; landing/home/
  search/library/notifications/settings/topic render with skip link;
  seeded article body + canonical metadata; create+publish (201) →
  article 200 with body, appears on home feed and topic page;
  unauthenticated write 401; invalid payload 422; missing article real
  404 with h1; settings update persists across reload.
- **Not performed:** visual/browser verification — no headless browser
  or Playwright in this environment. Responsive/accessibility checks
  were HTML/CSS-level (rendered markup assertions, contrast math,
  breakpoint inspection), not screenshots.

## Remaining issues / next phases

1. Stories manager + stats pages (deferred feature, not a regression).
2. Google/email provider sign-in, payments/payouts, email delivery,
   storage/CDN covers — need owner accounts/decisions (wedge, name/
   domain, operating country, hosting).
3. ~~Dark theme CSS, admin/moderation UI~~ — done in phase 2 (below).
4. Playwright + axe in CI once a browser is available; nonce-based CSP;
   Redis rate limiting + spam provider; Prisma migrations baseline;
   `db-content.ts` split; clap-total aggregation at scale; search index.
5. Legal pages remain drafts needing counsel review.

---

# Transformation Report, Phase 2 — Dark theme + moderation UI (2026-12-12)

Owner request: "Add dark theme and moderation UI." Existing-project
enhancement: no rebuild, no route/feature removal, no schema change
(Role/ReportStatus/AuditLog/soft-delete fields and `UserSettings.theme`
already existed), no new dependencies, no external accounts/deployment.

## Dark theme

- System / Light / Dark preference; header toggle cycles the three
  (real `<button>`, `aria-label` announces current + next state,
  keyboard operable, ≥40px target, label collapses on mobile).
- Persistence: `inkwell-theme` cookie + localStorage on the device;
  signed-in choices also saved to `UserSettings.theme`
  (`POST /api/settings/theme`, auth-guarded, rate-limited,
  Zod-validated). The settings page theme select applies immediately
  and persists on save (sample mode applies locally).
- No flash, no hydration mismatch, no CSP change: the server renders
  `<html data-theme="…">` from cookie → stored setting → `system`;
  `system` resolves via CSS `prefers-color-scheme`. No inline script.
- Token-driven: dark values for every custom property under
  `[data-theme="dark"]` and the system media query; remaining
  hard-coded colours tokenized (`--on-ink/--on-green/--on-danger`,
  chip hover, warning banner, code blocks, selection). Header/footer,
  cards, article typography, editor, forms, dropdowns, paywall,
  skeletons, error/404, legal pages all adapt; cover artwork dimmed;
  `color-scheme` + `themeColor` viewport metadata set.
- Contrast (computed): body 15.9:1, secondary 9.0:1, faint 7.1:1,
  accent 8.3:1, focus 11.9:1, danger 9.1:1 on the dark surface — all
  WCAG AA, most AAA. See `docs/DESIGN_SYSTEM.md`.

## Moderation UI

- `/admin/moderation` queue, gated server-side by the ADMIN role read
  from the database user row on every request (never a session claim).
  Signed-out → sign-in prompt; signed-in non-admin → real 404;
  no-DB → honest "needs a database" state, no fake queue. Header nav +
  account-menu entry render only for admins; page is `noindex`.
- Queue: status/type filters with counts, open first; each report shows
  target type/title/excerpt, reason + details, reporter, author,
  timestamp, and links to content/author. Honest empty states.
- Actions: mark reviewing, resolve, dismiss, hide content
  (post → ARCHIVED + soft-delete; comment → soft-delete), suspend
  author (soft-delete user + revoke sessions). Destructive actions
  confirm first. Every action is auth-guarded, role-checked,
  Zod-validated, rate-limited, idempotent (repeats return
  `changed: false`, no duplicate audit rows), and writes an
  `AuditLog` row (`moderation.<action>`) when state changes.
  Guards: admins cannot be suspended (403), self-suspension blocked,
  `hide_content` on USER/PUBLICATION reports → 422.
- Authorization hardening: `getCurrentUser` re-reads the DB row, so
  role changes and suspensions apply immediately even with a live
  session; suspended users fail closed (401). Middleware route
  protection now also covers `/admin` when `NEXT_PUBLIC_REQUIRE_AUTH`
  is on. API: `GET/POST /api/admin/moderation` (401 signed-out,
  403 non-admin with no data leak, 422 invalid, 404 unknown report).

## Files added / modified

- Added: `src/lib/theme.ts`, `src/lib/theme-client.ts`,
  `src/components/ThemeToggle.tsx`, `src/lib/moderation.ts`,
  `src/lib/moderation-shared.ts` (pure helpers, client-safe),
  `src/components/ModerationActions.tsx`,
  `src/app/admin/moderation/page.tsx`,
  `src/app/api/admin/moderation/route.ts`,
  `src/app/api/settings/theme/route.ts`.
- Modified: `src/app/globals.css` (dark tokens + moderation styles),
  `src/app/layout.tsx` (SSR theme), `src/components/Header.tsx`
  (toggle + admin link), `src/components/SettingsForm.tsx` (live theme
  apply), `src/lib/auth-guard.ts` (DB role + suspension check),
  `src/lib/validation.ts` (theme/moderation schemas),
  `src/middleware.ts` (/admin), `tests/core.test.ts`,
  `docs/DESIGN_SYSTEM.md`, `README.md`.
- Note: an admin `loading.tsx` was added then removed — it streamed a
  200 shell and masked the non-admin 404 (same trap as pass 1).

## Tests executed (actual results)

- `npm test` — **10/10 pass** (added theme parse/resolve/cycle and
  moderation authorization/action-rule tests).
- `npm run lint` — **pass** (0/0). `npm run typecheck` — **pass**.
  `npm run build` — **pass**, no DB/secrets (42 route entries incl.
  `/admin/moderation`, `/api/admin/moderation`, `/api/settings/theme`;
  First Load ~103–109 kB).
- DB journeys vs ephemeral embedded PostgreSQL 19 (schema push + seed,
  production server, test users + Auth.js session rows — **not**
  Google/email provider sign-in): **43/43 pass** — theme SSR
  (system default, dark cookie, bogus cookie, DB setting precedence),
  theme API 200/401/422; report creation (post/comment/user);
  queue API/page authorization (401 signed-out, 403/404 non-admin, no
  data leak, admin-only header link); reviewing → hide → article 404 +
  absent from search/feed; idempotent repeat with no duplicate audit
  row; dismiss; suspend → sessions revoked + auth 401; admin-suspend
  403; inapplicable action 422; audit rows for every applied action;
  filters + empty state.
- No-DB sample mode re-checked: moderation page shows the honest
  database-required state, moderation API 503, dark cookie renders
  `data-theme="dark"`, settings 200; dark tokens confirmed in the
  built CSS bundle.
- **Not performed:** visual/browser screenshot verification — still no
  headless browser in this environment. Theme checks were SSR HTML,
  built-CSS, and contrast-math level.

## Preserved / remaining

All existing routes, APIs, schema, sample fallback, feature flags, and
business logic preserved; auth posture strengthened, not weakened.
Remaining: stories manager + stats; provider auth, payments, email,
storage/CDN (owner accounts/decisions); Playwright + axe CI; nonce CSP;
Redis limiter; migrations baseline; legal review. Moderation follow-ups
worth considering: restore/unhide UI, bulk actions, report assignment,
and an appeals flow.

---

# Transformation Report, Phase 3 — Security + testing hardening (2026-12-12)

Owner request: "Harden security and testing next." Existing-project
enhancement: no rebuild, no route/feature removal, no schema change
(migration baseline generated from the existing schema), no external
accounts/deployment/spending. Two devDependencies added for E2E/a11y
testing (justified below); no new runtime dependencies.

## Security findings and fixes (by severity)

**High**
- *Member-only content leaked through APIs.* `GET /api/posts`,
  `GET /api/search` (stories), and `GET /api/posts/:id` returned full
  `contentText`, bypassing the article-page paywall preview; stored
  excerpts were also derived from the full body. Fixed: list/search use
  explicit card selects with no body; single-post API strips member-only
  bodies to the two-paragraph preview for everyone except the author;
  excerpts are now derived from preview paragraphs only for member-only
  posts (`excerptForPost`), including when toggling member-only via
  PATCH. Note: excerpts stored before this fix may contain paid text —
  operators with real member-only rows should re-derive excerpts (no
  production data exists yet).

**Medium**
- *CSP allowed inline scripts* (`script-src 'unsafe-inline'`). Replaced
  with per-request nonce CSP in middleware (`script-src 'self'
  'nonce-…' 'strict-dynamic'`, verified inline Next.js scripts carry the
  nonce), plus `object-src 'none'`, `frame-src 'none'`,
  `worker-src`/`manifest-src`, production `connect-src 'self'` (no ws),
  and `upgrade-insecure-requests`. `style-src` keeps `'unsafe-inline'`
  for style attributes (cover artwork); inline styles cannot execute
  script. Static headers gained COOP/CORP, expanded Permissions-Policy,
  and DNS-prefetch control; HSTS unchanged (preload submission remains
  an operator decision once HTTPS is permanent).
- *No CSRF defence on cookie-authenticated mutations* beyond SameSite
  cookies. Middleware now rejects cross-site mutating `/api/*` requests
  via `Origin` host comparison and `Sec-Fetch-Site: cross-site` (403).
  Auth.js routes are excluded (own CSRF-token/OAuth flow).
- *Mass assignment:* write schemas accepted unknown keys. All write
  schemas are now `z.strictObject` — smuggled `authorId`/`role`/
  `deletedAt` fields return 422.
- *Draft visibility:* draft/scheduled comments and bookmarks were
  reachable by other users; now author-only (404 otherwise). Future-
  dated published posts are filtered from list/search/single APIs.
- *Rate-limit gaps + spoofable identity:* follows, bookmarks,
  publish/edit/delete, and anonymous reads (posts/search) had no limits;
  `clientKey` trusted `X-Forwarded-For` unconditionally. All mutations
  and public reads are now limited with `Retry-After`; proxy IP headers
  are only trusted when `TRUST_PROXY_HEADERS=true`; authenticated
  limits key on user id. Optional shared store via Upstash Redis REST
  (`UPSTASH_REDIS_REST_URL/TOKEN`, no new dependency, in-memory fallback
  on Redis failure — never unlimited).
- *Open redirect:* sign-in ignored `callbackUrl` (safe but broken UX);
  it now honours same-origin paths only (`safeCallbackPath`), and
  Auth.js gets a same-origin `redirect` callback. `trustHost` is opt-in
  via `AUTH_TRUST_HOST=true` (forcing it false broke session resolution
  on plain `next start` — caught in testing, fixed).

**Low**
- Website field regex allowed credential URLs and odd whitespace; now
  parsed with `isSafeHttpUrl` (http/https only, no credentials, no
  control characters — `javascript:`/`data:` rejected).
- License was free text; now an enum. Topics/tags that slugify to empty
  (`"!!!"`) and past `scheduledAt` values are rejected (422).
- `limit=-5` on `GET /api/posts` produced a Prisma error path; limits
  are clamped. Invalid search params return 422 instead of sample data.
- JSON bodies capped at 1 MiB (`readJson`); oversized/malformed → 422.
- Reports accepted nonexistent targets and unlimited duplicates; target
  existence is validated (404) and one open report per reporter/target
  is enforced (repeat returns the existing row, `duplicate: true`).
- Follow/unfollow cycling re-notified the target every time; FOLLOW
  notifications now fire only on a genuinely new follow.
- API responses send `Cache-Control: no-store`; create/patch/publish
  responses return lean `{id, slug, status}` instead of full rows.
- No `dangerouslySetInnerHTML`, no server-side fetch of user URLs, no
  upload surface, and no `NEXT_PUBLIC_` secret leakage were found
  (article/comment/profile text renders as React text — verified inert
  with script/img-onerror payloads). `npm audit` could not run in the
  verification sandbox (registry audit endpoint returns 403 by policy);
  a CI audit job now runs it on GitHub (non-blocking until a baseline
  is established, then to be made blocking).

## Migrations baseline

`prisma/migrations/20261212000000_init/migration.sql` (728 lines,
generated with `prisma migrate diff --from-empty`) +
`migration_lock.toml`. Verified: `prisma migrate deploy` applied cleanly
to a fresh ephemeral PostgreSQL 19 database, `migrate status` reports
up to date, seed and the full app run on the migrated schema.
Production deploys should use `npm run db:deploy`, never `db push`
(README updated). No schema change.

## Testing

- Unit tests expanded 10 → **18**, all passing: security helpers
  (`isSafeHttpUrl`, `safeCallbackPath`, `isCrossSiteRequest`,
  `clampLimit`), proxy-header trust, Redis limiter (mocked REST:
  allow/block/fallback), strict-schema/mass-assignment rejection,
  member-only excerpt non-leakage.
- **Playwright + axe added** (`@playwright/test`, `@axe-core/playwright`
  devDependencies — justified: the roadmap's E2E/a11y gap; runtime deps
  unchanged). `playwright.config.ts` + `e2e/journeys.spec.ts` (landing →
  feed → article, sign-in, editor, theme cycle/persistence, skip-link
  keyboard flow, security-header assertions) and
  `e2e/accessibility.spec.ts` (axe WCAG 2A/AA on 5 pages × light/dark),
  desktop + mobile projects: **24 tests discovered** (`playwright test
  --list` verified locally). **E2E execution is unverified locally**:
  Chromium download is blocked in this sandbox (network timeout), so the
  suite runs in the new CI `e2e` job (installs Chromium, builds, runs
  against sample mode, uploads the report on failure). CI also gained
  `migrations` (fresh Postgres service: deploy + seed) and `audit` jobs,
  and least-privilege `permissions: contents: read`.
- Lint 0/0, typecheck pass, production build pass (no DB/secrets).
- Security regression suite vs ephemeral Postgres (migrate deploy +
  seed, production server, test users + Auth.js session rows — not
  Google/email provider sign-in): **36/36 pass** — CSP nonce/no
  unsafe-inline + inline scripts carry nonce, dark-theme SSR,
  cross-origin and Sec-Fetch-Site CSRF rejection (403), unauth 401,
  mass-assignment/`javascript:`-URL/role-smuggle 422s, member-only body
  absent from list/search/single APIs and article page for anon/other
  users but present for the author, XSS payloads rendered inert, IDOR
  patch/delete/publish 403, own-only settings, draft comments/bookmark
  404 for others, report target 404 + dedupe, moderation 401/403-no-leak/
  admin-queue, follow re-notify guard, limit clamp, invalid search 422,
  oversized body 422, API no-store, health DB ok. (First run 17/36:
  `trustHost: false` broke sessions; second run 32/36: excerpt leak;
  both fixed and re-run green.)
- Sample mode (no DB) re-checked: health `not_configured`, home 200,
  list API body-less, cross-site POST 403, sign-in with hostile
  `callbackUrl` renders safely.
- Cleanup confirmed: servers and Postgres stopped (ports closed),
  throwaway cluster/scripts deleted, no test secrets in the repo.

## Preserved / remaining

All routes, features, schema, sample fallback, feature flags, dark
theme, and moderation behaviour preserved; auth posture strengthened.
Remaining: stories manager + stats; provider auth/payments/email/storage
(owner accounts/decisions); legal review; moderation restore/bulk/
appeals; spam provider + CAPTCHA; search index at scale; make the CI
audit job blocking after its first green run; re-derive excerpts for any
pre-existing member-only rows before launch.

# Transformation Report, Phase 4 — Global 5-theme design system (2026-12-12)

Owner request: a complete global theme system with five fully
customizable themes (Corporate default, Business, Nord, Dracula,
Synthwave) transforming the entire platform, centralized tokens,
preview switcher, persistence across devices, per-theme effects, AA
contrast, full verification. DaisyUI theme names/palettes and shadcn
semantic-token practice were references only — neither library (nor
Tailwind/Motion) was installed: the project uses hand-written token CSS
with no Tailwind, and a second CSS/component system would conflict.
No schema change (`UserSettings.theme` is a plain string), no new
dependencies.

## What was built

- **Token architecture** (`src/app/globals.css`): five complete token
  blocks under `[data-theme="corporate|business|nord|dracula|synthwave"]`
  (Corporate also `:root`, the default) covering background/surface/
  elevated/soft/chip/header/hero, text hierarchy, borders, primary/
  secondary/accent, status colours, focus, code/selection, gradients,
  glow, shadows, radii (incl. per-theme button/input radius), font
  stacks (system stacks only — no webfont downloads), transition
  durations/easing, hover lift, and cover-artwork filter. Legacy
  `--green*` aliases map to primary tokens. Grep audit: no hard-coded
  colours remain in components/pages or non-token CSS; exceptions are
  content artwork (author avatar palette, cover gradients — filtered
  per theme) and switcher preview swatches in `src/lib/theme.ts`.
- **Preference model** (`src/lib/theme.ts`): ids
  corporate/business/nord/dracula/synthwave, Corporate default, legacy
  mapping on read (light→corporate, dark→business, system→corporate),
  metadata (label/description/colour scheme/themeColor/swatches).
  Validation (`themeUpdateSchema`, settings schema) accepts only the
  five ids; seed defaults to corporate; stored legacy values are
  normalized when settings load.
- **Switcher** (`src/components/ThemeSwitcher.tsx`, replacing
  ThemeToggle): accessible menu (`aria-haspopup`/`aria-expanded`,
  `menuitemradio` + `aria-checked`, arrow/Home/End/Esc/Tab handling,
  outside-click close, focus return) listing all five names with
  palette previews and a selected check. Applies immediately via
  `data-theme` + cookie/localStorage and POSTs to the account when
  signed in (graceful signed-out/no-DB). Settings page now has a
  radio-card picker with previews; header and settings stay in sync
  via a theme-change event. SSR precedence cookie → account setting →
  Corporate, no flash, no inline script, nonce CSP untouched;
  `themeColor` meta follows the resolved theme.
- **Per-theme personality**: radius/shadow/glow/gradient/hover-lift/
  easing/font-stack tokens — Corporate understated blue, Business deep
  shadows + gold accent, Nord soft/rounded/gentle, Dracula violet glow
  + pink/cyan, Synthwave neon glow + pink→violet gradient + pill
  buttons. Menu/dialog entrance animation; reduced-motion respected.
- **Surfaces**: header/footer/nav, cards, article, editor, forms
  (incl. focus ring + invalid state), buttons (primary gradient,
  secondary, outline, ghost, destructive, icon; hover/active/focus/
  disabled), chips/tags/status pills (success/warning/error/info),
  dropdowns/menus, publish dialog, skeletons, empty/error/404,
  paywall, moderation, library/notifications/settings, legal, code/
  pre, selection, scrollbar, cover filter. Absent components (tables,
  toasts, tooltips, drawers, pagination, breadcrumbs) were not
  invented; token-driven base rules exist for tables/status/forms.
- **Contrast**: computed from shipped tokens for all five themes —
  body text 10.8–17.1:1, muted 6.4–11.2:1, faint 4.7–8.9:1, primary
  links 5.3–8.2:1, on-primary 5.1–6.7:1, focus 4.9–11.7:1; all AA,
  most AAA. Full table in `docs/DESIGN_SYSTEM.md`.

## Files

Added `src/components/ThemeSwitcher.tsx`; removed
`src/components/ThemeToggle.tsx`. Modified `src/lib/theme.ts`,
`src/lib/theme-client.ts`, `src/lib/validation.ts`,
`src/lib/db-content.ts` (settings theme normalization),
`src/components/Header.tsx`, `src/components/SettingsForm.tsx`
(preview picker), `src/components/StoryCard.tsx` (neutral avatar),
`src/components/Responses.tsx`, `src/app/layout.tsx` (default +
themeColor), `src/app/globals.css` (five token blocks + component
tokenization), `prisma/seed.ts`, `tests/core.test.ts`,
`e2e/journeys.spec.ts`, `e2e/accessibility.spec.ts`, docs, README.

## Tests (actual results)

- `npm test` — **18/18 pass** (theme test rewritten: five ids, legacy
  mapping, Corporate default, write-schema rejection of legacy/invalid,
  metadata/colour schemes/swatches, cycling).
- Lint 0/0, typecheck pass, production build pass (no DB/secrets,
  First Load ~103–109 kB, unchanged).
- Playwright/axe suite updated: switcher journey (five options,
  selected state, apply + persistence, keyboard open/move/select/Esc),
  legacy-cookie mapping, axe WCAG 2A/AA on 5 pages × 5 themes.
  **41 tests discovered** (`playwright test --list`). E2E execution
  remains CI-only: no Chromium/browser is available in this sandbox
  and none was downloaded; not claimed as executed locally.
- DB journeys vs ephemeral embedded PostgreSQL (migrate deploy + seed,
  production server, test user/admin + Auth.js session rows — not
  Google/email provider sign-in): **38/38 pass** — health DB ok,
  Corporate default SSR, CSP nonce intact, SSR for all five cookie
  themes, legacy cookie mapping (light/dark/system/bogus), theme API
  accepts + persists all five ids, SSR from DB setting, legacy/invalid
  writes 422, unauth 401, cross-origin CSRF 403, settings PATCH +
  picker, moderation authz (non-admin 403/404, admin 200), key pages
  200 under Synthwave.
- No-DB sample mode: all five cookie themes SSR correctly, Corporate
  default, health `not_configured`, theme API 503, pages 200, settings
  picker renders.
- Cleanup: servers and Postgres stopped, throwaway cluster/scripts
  deleted, no test secrets in the repo.

## Preserved / remaining

All routes, features, schema, auth posture, CSRF/CSP, sample fallback,
moderation, and business logic preserved. Remaining: stories manager
+ stats; provider auth/payments/email/storage (owner
accounts/decisions); legal review; moderation restore/bulk/appeals;
visual screenshot verification once a browser is available (CI E2E
covers interaction + axe).

# Transformation Report, Phase 5 — Settings theme option + motion (2026-12-12)

Owner request: "put the theme option in the settings. and for the
entire platform I want smooth scrolling and effects animation" —
syncing the clickable prototype's latest UX change into production.

## Theme option in Settings

- Removed the header `ThemeSwitcher` (component + menu CSS deleted);
  no landing switcher existed in production. Theme selection now
  lives only in **Settings → Appearance**, the first settings
  section: five preview radio cards (`src/components/ThemePicker.tsx`,
  extracted from the settings form), selected check, instant apply.
- Signed-out path (evidence-based decision): with a database
  configured, /settings previously showed signed-out visitors only a
  sign-in prompt, which would have stranded them with no theme
  choice. The Appearance section now renders for signed-out visitors
  too — applies instantly, persists on-device (cookie/localStorage),
  with copy explaining sign-in syncs across devices. Account
  settings below still require sign-in; no private data is exposed.
- Persistence unchanged: cookie + localStorage, account save via
  `POST /api/settings/theme` when signed in (picker POSTs on select;
  the settings form PATCH also carries the theme), SSR precedence
  cookie → account → Corporate, legacy light/dark/system mapping,
  nonce CSP untouched. The picker opens on the theme actually
  applied (page resolves cookie → account → Corporate, same as the
  layout).

## Smooth scrolling + motion system

- `scroll-behavior: smooth` under
  `prefers-reduced-motion: no-preference` for the page, right rail,
  feed/search tab strips, editor body, and code blocks;
  `scroll-padding-top: 73px` for anchor jumps below the sticky
  header; `<html data-scroll-behavior="smooth">` so Next.js resets
  scroll instantly on route changes rather than gliding.
- Page transitions via `src/app/template.tsx` (remounts per route):
  theme-timed `page-in` slide-up/fade; header/footer stay put.
- Scroll-reveal (`src/components/ScrollReveal.tsx`,
  IntersectionObserver + MutationObserver for route/async content):
  cards, report cards, landing sections, list/notification rows,
  theme options, rail authors, responses slide up 12px on entry.
  Transform-only, never opacity-hidden — content is fully visible
  without JS/observer; reduced-motion users get no transform.
- Micro-interactions, all driven by per-theme
  `--transition`/`--ease`/`--hover-lift` tokens: story-cover zoom
  (scale 1.04 + lift + glow) and title accent on hover, button
  lift/press (scale .98), chip lift, nav/icon/toolbar transitions,
  account-menu `menu-in`, publish-dialog/sign-in/paywall
  `dialog-in`, skeleton pulse (existing), focus-outline transition,
  list/notification hover fills. No toast/drawer components exist in
  production; none were invented. Transform/opacity only.

## Files

Added `src/components/ThemePicker.tsx`,
`src/components/ScrollReveal.tsx`, `src/app/template.tsx`; removed
`src/components/ThemeSwitcher.tsx`. Modified
`src/components/Header.tsx` (switcher + prop removed),
`src/app/layout.tsx` (data-scroll-behavior, ScrollReveal),
`src/app/settings/page.tsx` (Appearance for signed-out, current-theme
resolution), `src/components/SettingsForm.tsx` (Appearance first,
picker extraction), `src/app/globals.css` (scroll/motion system,
switcher CSS removed), `src/lib/theme-client.ts` +
`src/app/api/settings/theme/route.ts` (comments),
`e2e/journeys.spec.ts`, `e2e/accessibility.spec.ts`, docs, README.

## Tests (actual results)

- `npm test` — **18/18 pass** (theme logic unchanged); lint 0/0;
  typecheck pass; production build pass (no DB/secrets, First Load
  ~103–109 kB).
- Playwright/axe updated: Settings-based theme journey (no header
  toggle, five radios, apply + persistence + keyboard arrows),
  smooth-scroll/anchor-offset/page-animation/reveal checks with
  reduced-motion emulation, axe matrix extended to /settings
  (6 pages × 5 themes). **48 tests discovered**
  (`playwright test --list`). E2E execution remains CI-only: no
  Chromium in this sandbox; not claimed as executed locally.
- DB journeys vs ephemeral embedded PostgreSQL (migrate deploy +
  seed, production server, test user/admin session rows — not
  provider sign-in): **39/39 pass** — no header toggle, Corporate
  default, `data-scroll-behavior`, CSP nonce intact, motion CSS in
  built asset, signed-out Appearance with all five radios + cookie
  theme SSR/checked state and no account form, signed-in Appearance
  before Account, theme POST persists + SSR from DB setting, picker
  reflects DB theme, invalid 422, unauth 401, cross-origin CSRF
  403, settings PATCH theme persistence, moderation authz intact
  (non-admin 404/403, admin 200), Synthwave home 200.
- No-DB sample mode: **11/11 pass** — Appearance first in sample
  settings, five cookie themes SSR, theme API 503, pages 200.
- Cleanup: server and Postgres stopped, throwaway cluster/scripts
  deleted, no test secrets in the repo.

## Preserved / remaining

All routes, features, schema, themes, persistence, auth/CSRF/CSP
posture, sample fallback, and moderation preserved. Remaining:
stories manager + stats; provider auth/payments/email/storage
(owner accounts/decisions); legal review; moderation
restore/bulk/appeals; visual screenshot verification once a browser
is available (CI E2E covers interaction, motion, and axe).
