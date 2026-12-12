# Inkwell — Transformation Audit (pass 1, 2026-12-12)

Owner: Elio Costa. Existing-project enhancement; nothing here authorizes a
rebuild, destructive change, or external account/deployment.

## What exists (inspected before modifying)

- **Stack:** Next.js 15.5 App Router, React 19, TypeScript (strict via
  `tsc --noEmit`), PostgreSQL via Prisma 6.19, Auth.js v5 beta
  (Google + Resend providers, env-gated), Zod on API writes, hand-written
  CSS (329 lines, one file), no Tailwind/shadcn — deliberately lean:
  7 runtime dependencies.
- **Routes:** landing, home feed, article, author, topic, publication,
  search, library, notifications, settings, sign-in, write editor, 4 legal
  drafts, sitemap/robots, custom 404. APIs: posts CRUD/publish/clap/
  bookmark/comments, follows, search, reports, notifications/read,
  settings, health, Auth.js handler.
- **Data:** 32-table Prisma schema, sensible uniques/indexes (post
  status+publishedAt, author+status, notification recipient+readAt+createdAt,
  follow/clap/bookmark uniques), soft-delete fields, audit log, flagged-off
  subscriptions/payment events. No migration files yet (`db push` used in
  testing; `db:migrate` exists).
- **Auth/authz:** no dev bypass; writes fail closed 401 without session,
  503 without DB; account-scoped reads require user id; mute/block
  filtering on discovery; draft/scheduled visibility enforced in queries.
- **Design:** Medium-style editorial layout, serif reading column, green
  accent, cream hero, labeled sample fallback when no DB. Aria labels,
  roles, `aria-pressed`, sr-only labels already present in most components.
- **Ops:** security headers + CSP in `next.config.ts`, env validation
  (lenient for build), feature flags (payments off), docker-compose
  Postgres, CI (validate → generate → lint → typecheck → build).
- **Verified before this pass:** lint/typecheck/build pass; 44 scripted
  DB checks against ephemeral Postgres passed.

## What's already correct — preserve

Framework/stack choice, route structure, schema shape, auth fail-closed
posture, Zod validation + 401/422/503 error contract, sample-fallback
honesty, feature-flag launch strategy, lean dependency set, editorial
visual identity. None of these need replacement.

## Findings

### Critical
- None found that break existing journeys (DB checks passed pre-pass).

### High
1. **List queries load full article bodies.** `postInclude` in
   `src/lib/db-content.ts` uses Prisma `include`, which selects every
   scalar — including `contentText` (up to 200k chars) — for feed/search/
   library cards that never render it. Topics/tags also load full rows.
   Fix: explicit `select` for card queries; body only on article detail.
2. **No automated tests.** Zero test files; CI has no test step. Pure
   logic (utils, validation, spam, rate-limit) is untested.
3. **Keyboard focus is invisible.** No `:focus-visible` styles anywhere;
   several inputs set `outline: none` (header search, editor fields).
4. **Contrast failure:** `--faint: #b3b3b1` is 2.1:1 on white but used for
   real text (account note, sample tag). WCAG AA needs 4.5:1 for small text.
5. **No error/loading boundaries.** No `error.tsx`/`loading.tsx`; a DB
   hiccup on a force-dynamic page yields Next's default error screen, and
   navigations show no progress state. 404 uses `<h2>` with no `<h1>`.
6. **Rate-limiter memory growth:** in-memory bucket map never prunes
   expired entries (unbounded growth on a long-lived instance).

### Medium
7. Design tokens are partial: 9 variables, but ~30 inline styles and many
   hard-coded colors/radii/shadows/spacing values in CSS and JSX.
8. No skip link; `<main>` has no id/target. Touch targets for icon
   buttons are below 40px. Form inputs at 14–15px trigger iOS zoom.
9. `prefers-reduced-motion` not honored (smooth scroll always on).
10. Article metadata lacks canonical, OG article dates/authors/tags,
    Twitter card; root metadata lacks Twitter card.
11. Sign-in email input lacks `autocomplete="email"`/`inputMode`.
12. `db-content.ts` is 866 lines mixing mapping + queries for every page —
    maintainable today, split when it grows (not in this pass).
13. Clap totals are summed in JS from per-user rows; fine at current
    scale, denormalize or aggregate if clap volume grows.
14. CSP allows `'unsafe-inline'` scripts/styles (Next requirement without
    nonces) and `img-src https:` broadly — revisit with nonce CSP later.
15. `x-forwarded-for` trusted for rate-limit keys — spoofable unless the
    host strips/sets it; document per-host before launch.

### Optional / future
16. Stories manager + stats pages (don't exist yet).
17. Dark theme (settings enum exists; no dark CSS yet).
18. Cover image upload/storage/CDN (CSS gradients today).
19. Playwright/axe browser testing (not installed; no headless browser in
    this environment — visual verification this pass is HTML/CSS-level).
20. Redis rate limiting, spam provider, nonce CSP, migrations baseline,
    pagination UI beyond current `take` caps, full-text search index.

### Skills/libraries check
UI UX Pro Max, Impeccable, shadcn/ui, Tailwind, Playwright skills are
**not installed** in this environment (checked by parent). Per directive,
they were not blindly installed: the existing hand-written CSS system is
coherent and small, and adding Tailwind/shadcn now would be a rewrite of
working styling with no user-visible gain. Guidelines were applied from
first principles (WCAG contrast/focus, semantic HTML, Core Web Vitals
payload discipline). No new dependencies were added in this pass; tests
use Node's built-in runner via the already-present `tsx`.

## Roadmap (this pass = items 1–11 where safe)

- **Critical:** none.
- **High:** query select refactor, tests + CI step, focus-visible,
  contrast fix, error/loading boundaries, rate-limit pruning.
- **Medium:** token consolidation, skip link, touch targets, reduced
  motion, metadata, form autocomplete.
- **Optional/next phases:** stories manager/stats, dark theme, storage/
  CDN covers, provider auth verification, payments, email delivery,
  Playwright + axe in CI, Redis limiter, migrations baseline.

## Risks & dependencies
- Query refactor must keep view-shape mapping identical (DB re-test).
- Token changes must not shift layout (values preserved, names added).
- External blockers unchanged: wedge/name/domain, operating country,
  hosting/Postgres/OAuth/email/storage accounts, legal review.
