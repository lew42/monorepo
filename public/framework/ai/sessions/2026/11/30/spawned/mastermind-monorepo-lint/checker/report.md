# l42-lint: two `clip` false positives, fixed with tests

## What each case really was

Both (a) and (b) turned out to be the same bug, confirmed in the browser (headless, by walking the real ancestor chain, not from computed-style guesses):

`clip()` found the first ancestor **anywhere up the chain** whose `overflow`/`overflowX`/`overflowY` was `hidden`, then compared the element's box to that ancestor's box — skipping past any nearer ancestor that was merely `overflow: auto`/`scroll`. But a nearer `auto`/`scroll` ancestor already owns the overflow (scroll to see it); a farther `hidden` one is irrelevant once something nearer is scrollable.

- **(a) `.pages`/`.demo wide` scroll wrapper** (`strong`/`code`/`p`/`div.sidebar` etc. on `core/Sidebar/`, `catalog/`, `audio/Recite/`): the real nearest non-visible ancestor was a `pre`/`.pages` with `overflow: auto` (or `auto hidden`, scrollable on the axis that matters), but the check kept walking past it to a farther `overflow:hidden` ancestor and flagged against that box instead.
- **(b) `span.material-icons.icon` ×806** on the sofia-textures index: the icon rows sit inside `div.inbox-rows` (`overflow: auto`, a normal scrolling list). The check walked past it to a fixed-height `div.page--ai.full.fill` ancestor (`overflow: hidden`, sized to the viewport) further up and flagged every row past that boundary — exactly the same bug as (a), not a glyph/font-metric issue.

## The change

`LintChecks.js`, `clip()`: per axis (X, Y), walk up from the element and stop at the **nearest** ancestor whose overflow on that axis isn't `visible`. If that nearest ancestor is `hidden` and the element's box exceeds it, it's a real clip (P0). If it's `auto`/`scroll`, the overflow is a deliberate scroller — skip that axis, regardless of what's further up. The board-scaffold exemption (`.l42-board*`) moved inline, per axis.

Added a fixture pair (`fixture.html` + `L42Lint.test.mjs`): `good-clip-scroll` (inside an `overflow:auto` box that itself sits inside a farther `overflow:hidden` ancestor — must stay silent) and `bad-clip-no-scroll` (same farther `overflow:hidden` ancestor, no scroll box in between — must still fire). Both core tests stay green: `L42.test.mjs` 29/29, `L42Lint.test.mjs` 45/45 (was 43; +2 for the new pair).

## Before / after, the four example pages

| page | clip P0 before | clip P0 after |
|---|---|---|
| `/framework/ai/2026/11/30/index-3-honest-layout-sofia-textures/` | 253 | **0** |
| `/framework/core/Sidebar/` | 218 | **0** |
| `/framework/catalog/` | 348 | **0** |
| `/framework/audio/Recite/` | 4 | **1** (real — `span.audio-recite-label` text genuinely overflows its `overflow:hidden` track by ~3px, no scroll box involved; left alone) |
| `/framework/core/Search/` | 1 | 0 |

A real clip still fires: the `bad-clip-no-scroll`/`bad-clip-inner` fixture pairs confirm it, and the one surviving finding on Recite above is a genuine case the fix correctly left alone.

## Readme

Added a line to "What it does not flag, and why" in `public/framework/lew42/lint/readme.md` explaining the nearest-ancestor-per-axis rule and the before/after numbers.

Scratch probe scripts used to confirm the cause live in this session's task folder (`probe.mjs`, `probe2.mjs`, `compare.mjs`), not committed to `public/framework/lew42/lint/`.
