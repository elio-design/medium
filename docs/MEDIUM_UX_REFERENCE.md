# Editorial UX Reference — Patterns Studied, Inkwell Decisions

Compiled 2026-12-14 from public descriptions of Medium's product and
marketing surfaces (design-system write-ups and mobile-pattern references
found via web search) plus long-standing, widely documented conventions of
the platform. No Medium assets, logo, copy, illustrations, or proprietary
fonts are used. Patterns are described in original wording; Inkwell keeps
its own name, themes, and identity. Where a pattern is adopted, the mapping
table at the end records the Inkwell decision.

## The core idea worth borrowing

Medium feels premium not because of decoration but because of restraint:
a near-monochrome canvas, one accent color used sparingly, hairline rules
instead of boxes, and typography doing almost all of the hierarchy work.
Chrome (buttons, chips, icons) is quiet; the writing is loud. Inkwell's
previous UI inverted that — blue-tinted surfaces, card shadows, emoji —
which read as "SaaS prototype" rather than "publication".

Design principles distilled:

1. **Type is the interface.** Serif display for marketing and story body;
   a neutral sans for UI chrome, bylines, and metadata.
2. **Hairlines, not cards.** Feed rows are separated by 1px rules on a flat
   background. Elevation is reserved for true overlays (menus, drawers).
3. **One accent, spent carefully.** Links, follow actions, and selection
   states share a single accent; everything else is ink/gray.
4. **Pill geometry.** Primary buttons and topic chips are fully rounded.
5. **Generous, rhythmic spacing.** ~24px feed-row padding, 32–48px section
   gaps, a ~680px reading measure.
6. **Icons are line-drawn, monochrome, and small** (20–24px), paired with
   counts in muted gray. Never emoji.

## Desktop (>1024px)

### Header
- Slim (~57px), white/flat, single hairline bottom border, sticky.
- Left: serif wordmark, then a pill-shaped soft-gray search field with a
  magnifier icon and "Search" placeholder.
- Right: quiet text actions with small line icons — Write (pen icon),
  notifications bell with unread dot/badge, circular avatar opening a menu.
- Signed-out marketing header swaps those for text links plus one filled
  black pill ("Get started").

### Home feed
- Three zones: main feed column (~680–728px of content), a right rail
  (~320–368px) separated by a vertical hairline, generous outer margins.
- Feed tabs ("For you / Following / …") are plain text with a 1px underline
  on the active tab, sitting on a hairline; topic tabs scroll horizontally.
- Story rows: small avatar + author name (+ publication) byline at 13–14px;
  bold headline ~20–24px with tight leading; gray subtitle clamped to two
  lines; metadata row (date · read time) in 13px gray; engagement icons
  (clap, responses) with counts; bookmark and overflow icons right-aligned;
  a ~160×107px thumbnail at the right with small radius.
- Member-only stories carry a small star marker near the metadata.
- Hover states are subtle: headline darkens/underlines, icons darken. No
  lift, no shadow bloom.

### Right rail
- "Staff picks": compact stacked picks (byline + bold title), then a small
  accent-colored "See the full list" link.
- "Recommended topics": wrap of soft-gray pill chips.
- "Who to follow": avatar, name, one-line bio/follower count, outlined
  pill Follow button.
- "Reading list": short explanatory note + link.
- Rail is sticky and independently scrollable; section titles are 16px
  semibold sans, not uppercase micro-labels.

### Article page
- Single centered column, ~680px measure.
- Title ~42px bold sans (marketing uses serif display; story titles are
  sans), gray subtitle ~22px.
- Author row: avatar, name, follow pill, then "read time · date" metadata.
- Action bar between hairlines: clap + count, responses + count on the
  left; bookmark, listen/share, overflow on the right.
- Body: serif, ~20px/1.6, paragraphs spaced ~28px; headings sans.
- Topic/tag chips after the body; author footer card with large avatar;
  responses section below with a quiet composer.

### Landing (signed-out)
- Warm cream ground, oversized serif display headline (clamp up to ~100px,
  tight tracking), one filled pill CTA, hairline-separated sections below:
  trending list (numbered, editorial), topic discovery, footer with small
  gray links.

### Profile / publication / topic
- Large name in display type, bio, follower counts, follow pill; story list
  reuses the same feed rows; tabs (Stories / About / Lists) underlined.
- Publication pages add a masthead band with name, description, and nav.

## Tablet (640–1024px)

- Right rail disappears; feed column centers at reading width with wider
  side padding. This is the single most important breakpoint behavior.
- Header keeps wordmark + search icon/field + Write + bell + avatar; the
  search field may shrink to an icon.
- Feed rows keep the desktop anatomy; thumbnail ~120–140px wide.
- Landing hero type scales down via clamp; trending grid goes two columns,
  then one.
- Touch targets grow: tab rows and icon buttons ≥44px tall.

## Mobile (<640px)

- Header condenses to wordmark + bell + avatar (search becomes an icon or
  moves into a search tab).
- **Bottom tab bar** (app pattern): Home, Search, Write/Library, Profile —
  icon-only or icon + tiny label, filled icon for active, outline for
  inactive, hairline top border, safe-area padding. Creation is prominent
  (center tab or floating compose button above the bar).
- Horizontally scrollable topic chip row under the header; selected chip is
  a filled dark pill, unselected are soft gray.
- Feed cells: byline row, bold 2–3 line headline, gray metadata, small
  square-ish thumbnail right (~96×72px), bookmark/overflow at the row end.
  Subtitle often dropped to keep density scannable.
- Article: title ~32px, body 18–19px serif, action bar remains but icon
  targets ≥44px; responses become full-width sheets/pages.
- Notifications open as a page (Inkwell: drawer is desktop-only, page on
  mobile — already implemented).

## Color & type (reference values, not copied assets)

- Ink near-black (#242424-class), secondary gray (#6b6b6b-class), hairline
  light gray, soft chip fill (#f2f2f2-class), one green accent reserved for
  publish/confirmation states, cream marketing ground.
- Serif display (GT Super-class) → Inkwell uses Georgia/Charter stack.
  Sans UI (Söhne-class) → system sans stack. Serif body (Source Serif-class)
  → Georgia/Charter. No webfont downloads; system stacks only.

## Mapping: pattern → Inkwell decision

| Pattern observed | Inkwell implementation |
| --- | --- |
| Hairline feed rows, no cards | `.story-card` flat rows, 1px `--line` divider, no shadow; hover = title color + thumbnail scale (compositor-only) |
| Serif display + sans UI + serif body | `--display`/`--serif` Georgia-Charter, `--sans` system stack, per-theme stacks preserved |
| Near-monochrome + one accent | Corporate theme retuned to ink-on-white with blue accent spent sparingly; other 4 themes keep identities on same layout |
| Pill buttons & chips | `--radius-button` pill in Corporate/Business/Nord/Dracula (Synthwave already pill); chips soft fill, no border |
| 57px header, pill search, Write/bell/avatar | Kept, icons replaced with stroke SVG set; signed-out shows Sign in + Get started pill |
| Right rail: picks/topics/follow/reading list | Kept; picks gain bylines, writing-prompt card added, rail hidden ≤1024px |
| Feed tabs with underline + topic tabs | Kept; active tab ink underline, horizontal scroll with overscroll containment |
| Clap/response/bookmark line icons + counts | New `Icons.tsx` stroke set replaces all emoji (👏💬🔖★⌕✎) |
| Member star marker | Small filled star SVG + "Member-only" label in meta |
| 680px article measure, 20px serif body | `.article` 700px, body 20px/1.68, drop-cap on first paragraph, hairline action bar |
| Cream hero, huge serif, one CTA | Hero uses `--cream` ground, clamp display type, pill CTA, trending numbered list below |
| Mobile bottom tab bar | New `BottomNav` (Home/Search/Write/Library/Profile), <768px, safe-area inset, active state filled |
| Mobile chip row, filled selected chip | Feed tabs scroll; topic chips in rail/landing use filled selected state |
| Thumbnail right, small radius | 160×107 desktop, 112×84 tablet, 96×72 mobile; gradient cover art with serif glyph until real images |
| Quiet hover, no lift | Hover lift removed from rows/chips; color/opacity transitions only |
| Skeleton mirrors cell geometry | Existing segment skeletons retained; opacity pulse only |

## Deliberate divergences (Inkwell identity)

- Five full themes instead of light/dark; layout/typography shared, palette
  and motion personality per theme.
- Notifications drawer on desktop (Medium uses a page/panel variants);
  boss-requested.
- Accent is Inkwell blue in Corporate, not Medium green.
- Sample content is labeled in UI ("sample" tags) until real writers exist.
