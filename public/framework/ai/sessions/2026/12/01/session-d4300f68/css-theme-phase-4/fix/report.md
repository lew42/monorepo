# Report: the three phase-4 regressions, fixed

Commits in `C:/Code/lew42/worktrees/qf-1` (branch `worktree/qf-1`), one per fix:

- `ext/highlight/highlight.css` — darkened three light-mode syntax colours.
- `core/Page/Page.css` — sourced the dark-card's two colours from kit/framework tokens instead of hand-typed hex.

## Done when: P0 after ≤ before, per page, 1920, light and dark

`MSYS_NO_PATHCONV=1 node public/framework/lew42/lint/lint.mjs <url> --widths 1920 --modes light,dark`, re-run against `http://127.0.0.1:52997` after the fix:

| Page | Light: before → after | Dark: before → after |
|---|---|---|
| `/` | 11 → 10 | 10 → 10 |
| `/framework/` | 9 → 8 | 8 → 8 |
| `/framework/core/App/` | 10 → **9** (was 29) | 8 → 8 |
| `/framework/core/Page/` | 19 → **12** (was 23) | 12 → 11 |
| `/framework/library/` | 74 → 68 | 66 → 57 |
| `/framework/ui/` | 29 → **28** (was 33) | 22 → 16 (see note) |

Every page passes, both modes. "Before" is the stored `monorepo-localhost-*-1920-*.json` from this folder, except `/framework/ui/` dark (next section).

## Regression 1: hljs contrast — the brief's own hypothesis didn't hold, found the real cause

The brief's probable cause ("`.page-surface-dark` cards hold code whose highlight palette reads light inside a dark card") is **not what's happening** — checked with a live headless probe (`page.evaluate` + `closest(".page-surface-dark")`) on every regressed `span.hljs-keyword`: **100% of them have no dark-card ancestor at all.** They're bare `pre.code-block` elements inside markdown prose, sitting directly on the page's own floor.

**Real cause**, confirmed by composing the actual paint stack: `--wash` (what `pre`'s background reads, `framework.css`) used to be the old theme's **opaque** `#f2f2f2`. It's now the kit's `--l42-darken`, a **translucent** 5%-alpha black. Painted on top of the page's own floor (`--base`, itself ≈`#f2f2f2`) it composites to `#e6e6e6` — a shade darker than before, every time, no matter what's behind it. Three hljs colours (`--syn-comment`/`--syn-meta`, `--syn-keyword`, `--syn-fn`) had almost no contrast margin against `#f2f2f2` to begin with; `#e6e6e6` tips them under AA (measured 3.64:1, 4.29:1, 4.04:1 — all need 4.5:1).

**Fix**: darkened those three colours' light branches in `ext/highlight/highlight.css` (dark branches untouched — not part of this regression): `--syn-comment`/`--syn-meta` `#6e7781`→`#5b6470`, `--syn-keyword` `#cf222e`→`#a81d2a`, `--syn-fn` `#8250df`→`#6f3dc4`. Each now clears 4.5:1 against `#e6e6e6` with ≥0.3:1 margin. core/App light P0 10→9 (down from the regressed 29); core/Page light 19→12 (down from 23) — both now *below* their pre-phase-4 value, with every `hljs-*` contrast finding gone.

## Regression 2: `/framework/ui/` dark, 0 → 16 — not a regression, a broken measurement

The stored "before" (`monorepo-localhost-framework-ui-1920-dark.json`) has `P0:0` only because the page **never loaded** — its two findings are both `console error: 502 Bad Gateway`. Re-ran it fresh on the live `monorepo.localhost` (same lint command): **P0 22**, not 0. Re-ran the "after" (qf-1) fresh too: a stable **P0 16** both times. All 16 are things that also already fire in light mode on the SAME page (`text-edge`, `bg-no-pad`, `overflow` on sidebar/drawer/dictate, `clip`) — pre-existing layout flakiness, unrelated to this bridge, now visible for the first time because an earlier commit (`d7c19f4cdb`) made `--modes dark` actually emulate OS dark instead of silently not testing it. **16 ≤ 22: already an improvement. No fix made or needed here.**

## Regression 3: 118 new `raw-color` P1s on `/framework/` — confirmed, fixed

Exactly as described: `.page-preview.page-surface-dark { background: var(--dark-bg) }` (core/Page/Page.css) paints `--dark-bg`/`--dark-ink`, two hand-typed hex (`#17161a`/`#e8e8ea`) that match no `--l42-*` token — and now that `.l42` sits on `.app`, the lint's `raw-color` check runs over the whole site and flags every element in that dark island (card, link, icon, title — 118 of them, light and dark alike).

**Fix**: `--dark-bg: var(--dark, #17161a)` (framework.css's `--dark` already bridges to `--l42-dark`, a flat literal — same colour regardless of light/dark mode, which an "always dark, never conditional" island needs) and `--dark-ink: var(--l42-on-color, #e8e8ea)` (`--l42-on-color` is `#ffffff` in *both* its branches — "text on a filled surface," the exact role here, and mode-independent for the same reason `--dark` is). `/framework/` P1 125 → **8** (before was 7–8). `raw-color` on `div.page-preview.page-surface-dark` and its links/icons/titles: **0** left, light and dark.

**Visible tradeoff, not hidden**: the card's floor is now `#433e37` (a warm dark charcoal) instead of the old near-black `#17161a` — the kit has no opaque near-black token, only `--l42-dark`. Contrast is still comfortable (white text, ~8.6:1). In dark mode the card is now slightly *lighter* than the true-black page behind it, which if anything reads as a clearer card boundary than before (was near-invisible, card and page both near-black). Flagging for the mastermind's own judgement on the shade, not asserting it's unnoticeable.

**Left over, out of scope** (pre-existing, present identically before my edit, not one of the three named regressions — not touched): `button.chatbox-compose-send.prim`'s `color: #1a1a1a` (raw-color, every page that has a chat composer) and every hljs span's *other* colours (`--syn-string`/`--syn-builtin`/`--syn-tag`/`--syn-attr`, untouched) also fail `raw-color` once `.l42` makes the check run site-wide — same cause as regression 3, much bigger surface, not part of the stated three.

## Seen (1920, opened both shots myself)

- **`/framework/core/App/`**: light and dark both render normally — six numbered code demos with syntax colouring, sidebar, the AI drawer. No visible breakage from the colour fix; the darkened keyword/fn/comment colours in the light-mode demos are not visually distinguishable from the old ones at a glance, just enough darker to clear AA.
- **`/framework/ui/`**: light and dark both render the full component wall normally (badges, cards, menus, data tables). No dark `.page-surface-dark` card on this particular page, so regression 3's colour change isn't visible here — confirms the `ui/` P0 numbers are unaffected by anything I touched.

Also opened `/framework/` itself (not required, but it's where regression 3 actually shows): the "Core"/"Extensions" class-card previews (View, Page, Router, App, File, Dir, Live, Google, Collab, Panel, Timeline…) are now a warm dark charcoal instead of near-black, in both modes — the visible tradeoff above, plainly there to look at.

## Files touched

`public/framework/ext/highlight/highlight.css`, `public/framework/core/Page/Page.css`. Shots: `shots/after-{core-App,ui,framework}-1920-{light,dark}.png` in this folder.
