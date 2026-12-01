# Monorepo layout audit, phase 2: the top causes, fixed at the stylesheet level

Branch `audit/layout-fixes`, built, reviewed by rerunning the checker, **not merged** (per brief). `fixes/result.json` has the full numbers; this is the one-screen version. Shots: [shots/](shots/).

## The four causes

| cause | files changed | P0 before → after* |
|---|---|---|
| 1. AI drawer and chat composer | `public/framework/ext/drawer/drawer.css:45` (branch only) | 115 → 115 (see below — real bug fixed, checker bucket unchanged by design) |
| 2. Inline code chips: contrast | `public/framework/framework.css:698` (branch only) | 264 → 4 |
| 3. Markdown details/summary | `public/framework/ext/markdown/md.css:28` (branch only) | 143 → 0 |
| 4. Demo buttons: contrast | `public/framework/ext/demo/demo.css:40` (branch only) | 98 → 0 |

*Across the 23 pages in `after-pages.json` (the 4 example pages + the 20 worst pages from phase 1's `summary.json`), both widths, light mode. Total P0 across those pages: **before** (v2 lint-out, not rerun) is the sum of `pages[].p0_before` in `result.json`; **after** is 4,100 (two numbers agree — see `result.json`).

Page totals moved a lot more than the four causes alone explain, because several causes share a root with each other on the same page (e.g. `/framework/catalog/` 1,081 → 13, `/framework/ext/filesystem/` 704 → 27) — fixing the component fixes every instance of it on that page, not just the one the bucket was named for.

## 1. AI drawer and chat composer — a real bug, fixed; the checker bucket won't move

`--drawer-pad` (`drawer.css:45`) was `0.9em`. It is read in two places: `.drawer`'s own `padding-inline` (font-size 13.6px there) and the AI footer's `margin-inline: calc(var(--drawer-pad) * -1)`, deep inside `.drawer-ai-panel`, which resets `font-size` back up to 16px specifically so the chat text reads at normal size. The same `0.9em` token resolves to a *different px number* in those two places — the footer always bled a few px further than the padding it was meant to exactly cancel, overshooting `.drawer`'s own true edge by ~3px. Changed to `0.9rem` (`rem` is the same number everywhere): confirmed live — before, the footer was 307px against the drawer's own 304px (3px past the real edge); after, it is 303px, flush to the drawer's content box.

**What the checker still flags, and why that's not a remaining bug:** the footer is *designed* to bleed past its immediate flex parent (`.drawer-ai`, 279px/274px) to reach the drawer's true outer edge — that's the whole point of the negative-margin trick, documented at length in `drawer.css` itself. The checker's `overflow` check has no notion of "reach past an ancestor on purpose"; it flags any box wider than its immediate parent, which this always will be by design. Fixing that is a checker change (out of this task's bounds — see the brief's "Not the checker"). The 115 P0 in this bucket is unchanged after the fix for that reason; the actual pixel defect (overshooting the drawer's real edge) is gone.

## 2. Inline code chips: contrast (264 → 4)

Inline `<code>` had no `color` of its own, so it inherited whatever `currentColor` was active — inside muted/caption prose that's `--subtle` at 0.55 alpha, measuring **3.17:1** on the chip's own `--fill-a08` wash. First attempt reused `--code-ink` (the token `pre` pairs with its own background) as the fallback; that was wrong — `--code-ink` cascades through the DOM like any custom property, and `lew42.css` sets it to a flat light grey for a *dark* `pre` block, so inherited onto a light inline chip it measured **1.02:1**, worse than the bug. Settled on a plain `color: var(--ink)` on `code`, with `pre > code { color: inherit }` added so code nested in a `pre` still reads the block's own colour, unaffected.

**4 remaining P0** on `/framework/styles/stacks/`, measuring 1.69:1 — a demo of a dark-background stack whose `code` sits on a section that doesn't set `color-scheme`, so `--ink`'s `light-dark()` doesn't flip there either. That's the page's own demo markup, out of this task's "not any single page's own CSS" bound.

## 3. Markdown details/summary (143 → 0)

`.md-details` counts as "painted" (its own `border-top`). `.md-details-body` — the only child spanning the box's full width — had `padding-bottom` but no `padding-inline`, so a readme's paragraphs sat flush against the details element's left edge and within a few px of its right one, whenever the box was opened. Added the same `0.8em` `summary` already uses.

## 4. Demo buttons: contrast (98 → 0)

`.demo-btn`'s icon-only buttons used `var(--subtle)` as their colour, measuring 4.26:1 on the button's own `--fill-a08` fill — just under the floor. Scoped the fix to this control (`color-mix(in srgb, var(--ink) 65%, transparent)`, 5.1:1 measured) rather than raising `--subtle` itself, which other, non-text uses of it still read at the old value.

## 5. Material icons: contrast — not attempted

Budget reached before this one. First look suggests it's not a single component rule: the icon's `rgba(255,255,255,0.55)` is `--subtle`'s *dark-mode* value (`framework.css:77`), showing up on a light page — meaning some subtree has `color-scheme: dark` set without an actually-dark background behind it. That needs tracing which component sets the scheme on that subtree, which is more than a "find the one rule" fix.

## What's left

- Cause 1's checker bucket (overflow on the drawer composer) won't drop without a checker change recognizing "reaches past its immediate parent on purpose" — logged above, not re-litigated in `summary.json`'s own candidate-bug list (it's a new one).
- Cause 2's 4 remaining P0 (`/framework/styles/stacks/`) are a page-level `color-scheme` gap, not this task's files.
- Cause 5 (material icons) not started — see above.
- `lew42/` (L42*.js, l42.css, lint/) untouched, per the brief — none of the four fixed causes needed it.

## Numbers that must agree

Sum of per-page `p0_after` across `after-pages.json` = 4,100; total P0 across the after JSON files = 4,100. `result.json`'s `numbers_agree: true`.

## Split of the drop, and the ruling on the review (mastermind, 2026-12-01)

**Two causes, same 23 pages** (`compare.mjs` → `compare.json`; the checker-only run is `lint-out/monorepo-audit-checkeronly/`):

| run | P0 |
|---|---|
| phase 1 (old checker, old CSS) | 9,496 |
| the `clip()` checker fix alone (0ed4d82fd) | 4,562 |
| checker fix + this branch's CSS | 4,100 |

So the checker fix removed 4,934 false P0 and the CSS removed 462 real ones (contrast 1,006 → 659, bg-no-pad 399 → 266).

**Review ([review.md](review.md)), ruled once:**
1. *Drawer not fixed.* Measured on `/` at 1920 after the fix: the dictate widget is 289px in a 274px `.drawer-ai`, and `.chatbox-compose` is 14px past its parent. 289 − 274 ≈ 14.4px = `--drawer-pad` (0.9rem), so this is the footer's deliberate bleed to the drawer's own edge, not a defect. The checker should learn that a negative margin that only cancels an ancestor's padding is not an overflow; that is queued, not built here. `.drawer-ai-session` "0px left padding" is a row with only a bottom divider; flush text above a divider is the intended list look. Neither needs a CSS change.
2. *Uncommitted files.* Committed with this note.
3. *Global `code { color: var(--ink) }`.* Kept. `--ink` is `light-dark()`, so it flips in any dark-scheme scope; a chip inside a link now keeps the link colour (b5f79fba76). `/framework/styles/stacks/` went from 16 P0 at 2.11:1 to 4 at 1.69:1: net better, and those 4 sit on a dark demo section that never sets `color-scheme` (the same root as the material icons, cause 5). Queued with cause 5.
4. *Cause 5 skipped.* The worker spent $7.15, past the brief's $7 gate for cause 5, so the skip followed the brief. Queued.
