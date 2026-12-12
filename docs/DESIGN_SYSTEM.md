# Inkwell Design System

Editorial, typography-first, Medium-adjacent but Inkwell's own identity:
serif reading column and hairline rules, expressed through five complete
themes (below). Tokens live in `src/app/globals.css`, one block per
theme under `[data-theme="…"]`; components consume semantic tokens,
never raw values. DaisyUI's Corporate/Business/Nord/Dracula/Synthwave
themes were the naming/palette reference and shadcn's semantic-token
practice the architecture reference — neither library is installed;
the project has no Tailwind, and a second CSS system would conflict
with the hand-written token CSS.

## Colour — original single-theme values (superseded by the five themes below)

| Token | Value | Use | Contrast |
| --- | --- | --- | --- |
| `--ink` | `#242424` | primary text, filled buttons | 15.5:1 |
| `--ink-soft` | `#3d3d3d` | secondary headings/quotes | 10.9:1 |
| `--muted` | `#6b6b6b` | meta, captions, secondary text | 5.3:1 |
| `--faint` | `#737373` | smallest labels (was `#b3b3b1`, 2.1:1 — fixed) | 4.7:1 |
| `--line` | `#e6e6e6` | hairline borders (non-text) | — |
| `--surface` | `#ffffff` | page background | — |
| `--surface-soft` | `#f9f9f9` | search field, inset panels | — |
| `--surface-chip` | `#f2f2f2` | chips, hover fills | — |
| `--cream` | `#f7f4ed` | hero background | ink 14.1:1 |
| `--green` | `#1a8917` | accent, primary CTA, links | 4.5:1 |
| `--green-dark` | `#156d12` | CTA hover | 6.5:1 |
| `--danger` | `#b3261e` | errors, destructive (was `#c94f4f`, 4.45:1) | 6.5:1 |
| `--focus` | `#1a8917` | focus-visible outline | 4.5:1 |

Semantic rule: colour never carries meaning alone (unread dot pairs with
bold text + aria-label; member-only star pairs with text).

## Typography

- `--serif`: Georgia/Charter stack — wordmark, hero, article body, editor.
- `--sans`: system stack — UI, meta, forms. No webfont download (perf).
- Scale: hero clamp(56–106px), article title clamp(32–42px), page title
  42px, article body 20px/1.65, UI body 15–16px, meta 13–14px, labels
  12px uppercase. Line length: article column 728px max.

## Spacing, radii, elevation

- Spacing scale `--space-1..8`: 4/8/12/16/24/32/48/64px.
- Radii: `--radius-sm` 4px (covers, tags), `--radius-md` 8px (panels,
  inputs), `--radius-lg` 12px (cards/dialogs), `--radius-pill` 999px.
- Shadows: `--shadow-pop` for dropdowns/dialogs only; content is flat.

## Component states (required for every interactive element)

- **Hover:** colour/opacity shift, no layout movement.
- **Focus-visible:** 2px solid `--focus` outline, 2px offset — never
  `outline: none` without a visible replacement.
- **Active/pressed:** `aria-pressed` where toggling (clap/bookmark/follow).
- **Disabled:** 40% opacity + `not-allowed`, still readable.
- **Loading:** route-level skeleton (`loading.tsx`), `aria-busy` region.
- **Empty:** serif headline + one-line guidance + next action.
- **Error:** route boundary with retry; form errors via `role="status"`.
- **Touch:** targets ≥40px where practical; inputs ≥16px font (no iOS zoom).
- **Motion:** smooth scroll only when `prefers-reduced-motion` allows.

## Layout

- Feed grid: content + 368px right rail ≥1080px; rail hidden below.
- Header sticky 57px; search and Write collapse ≤640px.
- Story cards: text + 160×107 cover, 96×72 on mobile, subtitle hidden
  on small screens to protect scannability.

## Dark theme (phase 2, superseded by the five-theme system below)

Preference is System / Light / Dark. The header toggle cycles the three;
the choice persists in the `inkwell-theme` cookie (+ localStorage) and,
for signed-in users, in `UserSettings.theme` via
`POST /api/settings/theme`. The server renders
`<html data-theme="system|light|dark">` (cookie wins, then the stored
setting, then system), so there is no flash and no inline script — the
CSP is unchanged. `system` resolves in CSS via `prefers-color-scheme`.
All surfaces consume tokens, so dark mode is a token redefinition only;
the few remaining hard-coded colours were tokenized (`--on-ink`,
`--on-green`, `--on-danger`, `--surface-chip-hover`, `--warning-*`,
`--code-bg`, `--selection`). Pastel cover artwork is dimmed with a
brightness filter in dark mode.

Dark tokens (contrast computed against `--surface` `#161513` unless noted):

| Token | Value | Contrast |
| --- | --- | --- |
| `--ink` | `#f2efe9` | 15.9:1 |
| `--ink-soft` | `#d8d2c7` | 12.1:1 |
| `--muted` | `#bdb5a7` | 9.0:1 |
| `--faint` | `#a8a093` | 7.1:1 |
| `--green` | `#57c46a` | 8.3:1 (7.6:1 on `--cream`) |
| `--focus` | `#7ee787` | 11.9:1 |
| `--danger` | `#ff9d94` | 9.1:1 |
| `--surface` | `#161513` | — |
| `--surface-soft` | `#1e1c19` | muted text 8.4:1 |
| `--surface-chip` | `#26231f` | — |
| `--cream` | `#211d16` | ink 14.6:1 |
| `--line` | `#37332c` | non-text |
| `--on-green` | `#07130a` on `--green` | 8.6:1 |
| `--on-danger` | `#2b0f0d` on `--danger` | 8.9:1 |
| `--warning-text` | `#f5d98b` on `--warning-bg` `#2a2415` | 11.2:1 |

All body/secondary text pairs exceed WCAG AA (4.5:1); most exceed AAA.
`color-scheme: dark` is set so scrollbars/form controls match, and
reduced-motion and focus-visible rules apply in both themes.

## Five-theme system (current)

Five named themes replace System/Light/Dark. **Corporate is the
default.** Theme selection lives in **Settings → Appearance** (the
first settings section; there is no header switcher): a radio-card
picker lists all five with palette previews and a selected check.
Signed-out visitors see the same Appearance section on /settings —
the choice applies instantly and persists on-device; signing in
additionally syncs it to the account. Selecting applies instantly
(no reload) and persists
in the `inkwell-theme` cookie + localStorage and, for signed-in users,
`UserSettings.theme` via `POST /api/settings/theme` — so it follows
across devices. The server renders `<html data-theme="…">` with
precedence cookie → account setting → Corporate: no flash, no inline
script, nonce CSP untouched. Legacy values map on read
(light → corporate, dark → business, system → corporate); new writes
only accept the five ids (422 otherwise). `color-scheme` and the
`themeColor` meta follow the resolved theme.

| Theme | Identity | Scheme | Radius (button) | Personality tokens |
| --- | --- | --- | --- | --- |
| Corporate | Professional blue on white/gray, subtle shadows | light | 8px | understated hover, blue gradient primary |
| Business | Premium charcoal, steel blue + gold accent | dark | 6px | deep shadows, restrained .35s transitions |
| Nord | Scandinavian gray, icy slate blue, soft surfaces | light | 12px | gentle easing, rounded UI font stack |
| Dracula | Developer dark, violet/pink/cyan | dark | 10px | subtle violet glow, gradient primary |
| Synthwave | Deep navy/purple, neon pink/cyan | dark | pill | selective neon glow, pink→violet gradient, Futura display stack |

### Token architecture

Each theme block defines the full semantic set: `--bg`, `--surface`,
`--surface-elevated`, `--surface-soft`, `--surface-chip(-hover)`,
`--header-bg`, `--cream` (hero), `--ink`, `--ink-soft`, `--muted`,
`--faint`, `--line`, `--border-strong`, `--primary(-hover)`,
`--primary-bg(-hover)`, `--on-primary`, `--secondary`, `--accent`,
`--danger`, `--success`, `--warning`, `--info` (+ warning surface
trio), `--focus`, `--on-ink`, `--code-bg`, `--selection`,
`--gradient-primary`, `--gradient-hero`, `--glow`, `--shadow-pop`,
`--shadow-card`, `--shadow-hover`, `--radius-sm/md/lg/button/input`,
`--serif`, `--sans`, `--display`, `--mono`, `--transition-fast`,
`--transition`, `--ease`, `--hover-lift`, `--cover-filter`. Legacy
aliases `--green`/`--green-dark`/`--on-green` map onto the primary
tokens. Spacing and `--radius-pill` are shared. Typography uses system
font stacks only (no webfont downloads — performance and CSP); each
theme picks a distinct stack character (Georgia/Palatino/Charter/Futura
display, rounded sans for Nord, Avenir for Synthwave).

Every surface consumes tokens: header/footer/nav, cards, article
typography, editor, forms (inputs/selects/checkbox/radio/search,
focus ring, invalid state), buttons (primary gradient, secondary,
outline, ghost, destructive, icon; hover lift, active, focus-visible,
disabled), chips/tags/status pills (success/warning/error/info),
dropdowns (menu-in animation), publish dialog (dialog-in),
skeletons, empty/error/404, paywall, moderation queue, library,
notifications, settings, legal pages, code/pre, selection, scrollbar,
and cover artwork (per-theme `--cover-filter`). Reduced-motion disables
transitions/animations globally. Components that do not exist yet —
tables, toasts, tooltips, drawers, pagination, breadcrumbs — have
token-driven base rules where applicable (table/status/form states) so
future components are on-theme from day one; no fake components were
invented. Remaining hard-coded colours are content artwork only:
author avatar palette and cover gradients in sample/db-content data
(filtered per theme), plus the switcher/picker preview swatches in
`src/lib/theme.ts` (they must show each theme's palette regardless of
the active theme).

### Contrast (computed from the shipped token values)

Ratios against `--bg` unless noted; all body/secondary text ≥ WCAG AA
(4.5:1), most AAA.

| Pair | Corporate | Business | Nord | Dracula | Synthwave |
| --- | --- | --- | --- | --- | --- |
| ink | 17.1 | 16.3 | 10.8 | 13.4 | 16.8 |
| ink-soft | 9.9 | 13.0 | 8.7 | 12.1 | 14.7 |
| muted | 7.2 | 9.4 | 6.4 | 9.4 | 11.2 |
| faint | 5.2 | 7.2 | 4.7 | 7.2 | 8.9 |
| primary (links) | 6.4 | 8.2 | 5.3 | 5.9 | 7.6 |
| accent | 5.7 | 8.8 | 4.9 | 10.3 | 5.5 |
| danger | 6.2 | 9.5 | 5.7 | 6.3 | 8.4 |
| success | 4.8 | 12.8 | 5.1 | 10.4 | 13.6 |
| focus | 4.9 | 10.1 | 5.3 | 6.0 | 11.7 |
| on-primary / primary-bg | 6.7 | 5.7 | 6.1 | 5.9 | 5.1 |
| warning-text / warning-bg | 6.4 | 10.1 | 5.3 | 10.4 | 10.2 |
| ink / hero (`--cream`) | 16.4 | 15.0 | 10.3 | 11.1 | 15.6 |

Gradient primary buttons: text contrast at both gradient endpoints
stays ≥ 4.9:1 in every theme.

### Motion & smooth scrolling

Smooth scrolling is platform-wide under
`prefers-reduced-motion: no-preference`: the page, right rail, tab
strips, editor body, and code blocks. `scroll-padding-top: 73px`
offsets anchor jumps below the 57px sticky header, and
`<html data-scroll-behavior="smooth">` tells the Next.js router to
reset scroll instantly on route changes instead of gliding. Motion
uses each theme's `--transition`/`--transition-fast`/`--ease`/
`--hover-lift` tokens, so timing and personality follow the theme:
page transitions (`src/app/template.tsx` remounts per route,
`page-in` slide-up/fade), scroll-reveal for cards/sections
(`src/components/ScrollReveal.tsx`, IntersectionObserver,
transform-only slide-up — content is never opacity-hidden and is
fully visible without JS), story-cover zoom + title accent on hover,
button lift/press, chip lift, account-menu/publish-dialog/sign-in/
paywall entrance animations, skeleton pulse, and focus transitions.
Transform/opacity only (no layout shift). Reduced-motion disables
smooth scrolling, transitions, animations, and reveal transforms.

### Adding a theme

1. Add the id + metadata (label, description, colour scheme,
   themeColor, preview swatches) to `src/lib/theme.ts`.
2. Add a complete `[data-theme="<id>"]` token block in
   `src/app/globals.css` (copy an existing block; every token).
3. Check contrast for the pairs above; add the theme to the
   Playwright/axe matrix. Validation, switcher, and settings picker
   pick it up automatically from `THEME_IDS`/`THEME_LIST`.
