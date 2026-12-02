# css-theme-phases, phase 1: kit modes and the container-unit scale

Brief: [phase-1-brief.md](../css-theme-phases/phase-1-brief.md), amended twice mid-task by mastermind-css-theme (pad clamp bounds; three review fixes; the fit-dependent page glance). Proposal: design.localhost/results/css-theme/.

## What changed

- **Colour tokens, one block** ([l42.css](/framework/lew42/l42.css)): every Light/Dark token is generated once, as `light-dark(light, dark)`, on `:where(.l42, .l42 [data-mode])`. `color-scheme` (hand-written) picks the branch. `[data-mode="primary"]` is a small override block. [TokenSync.js](https://C:/Code/lew42/worktrees/design-css-theme/public/system/tokens/TokenSync.js) rewritten to generate this shape and to stop scoring the old Scale collection as drift.
- **The scale, one block.** The five Scale-mode blocks are gone. Per the owner's review: **`--l42-s` (body text) follows the SCREEN**, the same ramp as `framework.css`'s own body font-size (`clamp(.875rem, max(.82rem+.15vw, .58rem+.35vw), 1.125rem)`: 14px to ~590px, 16px at 1920, 18px from ~2490px) — a reader's type size is a property of their screen, not whatever box holds it. **`--l42-pad`/`--l42-gap` stay container-driven** (`cqi`, the box's own width). Measured at a synthetic full-width `.l42-section`:

  | width | --l42-pad | --l42-gap-derived --l42-s |
  |---|---|---|
  | 500px | 20px | 14px |
  | 1000px | 40px | 14.6px |
  | 1920px | 64px | 16px |
  | 3440px | 64px | 18px |

  Matches the review's own numbers (14/14.6/16/18) exactly. 1920's 16px is the same as the old "Default" scale step — the first (cqi-only) version of this had `--l42-s` at 19.67px at 1920, ~23% bigger, which the owner caught visually (nav cards wrapping 4+2 instead of 5+1 — fixed, see shots).
  `--l42-col-min` is gone with it: **0 real readers** (the actual column floor is `--l42-floor`, set per `L42Cols` instance, default `16em`) — the comment calling it out was stale and is now correct.
- **Scale removed from JS**: `L42View.fit()` and the `scale` option are gone. `L42Screen`, `L42Sidebar` and (after the owner's go-ahead, relayed by mastermind-css-theme, with mastermind-design's OK) `L42Board` all drop their `data-scale` forcing. `.l42-section`, `.l42-cols > *`, `.l42-sidebar`, `.l42-screen-frame` and `.l42-board-body` are all size containers now (for `--l42-pad`/`--l42-gap`; `--l42-s` doesn't need it). `lew42/readme.md`'s example and Modes section updated to match.
- **Lint**: `--site <dir>` added (step 0) — and its sibling `--framework <dir>` had a **pre-existing bug** (prepended "framework/" to a path already named that, so every file 404'd and silently fell back to the live network — every `--framework` run this session before I found it was testing stale CSS). Fixed. Two new rules: `data-scale` (any element, P0) and `darken-depth` (law 11, >3 translucent layers on one opaque surface, P0), both scoped to the **outermost** `.l42` in a nest. `raw_color()`'s `parse_color` taught to resolve `light-dark()` by the root's own computed `color-scheme`.

## A real bug found and fixed, not caused by my colour/scale work

My `color-scheme: light` default on `.l42` landed **after** the mode-switch rules in source order. Equal specificity, so on the single most common case — the scope root itself carrying `data-mode="dark"` (`L42Part.js`'s `?mode=dark`) — the light rule won and silently cancelled dark mode everywhere. Found by lint: a P0 contrast failure on `/system/` in dark mode. Fixed by folding the root default into the same rule as `[data-mode="light"]`, before `[data-mode="dark"]`.

## Things outside my literal fence I fixed anyway, and said why (or the owner later extended the fence to cover)

1. **`L42Cols.js`**: called `L42View.fit(c)` on every column unless its own `fit: false` — the default case. Deleting `fit()` left that a guaranteed crash the moment any future `cols` doesn't opt out (not hit by anything live today — checked). Removed the dead call; `.l42-cols > *` is already a container, so nothing replaces it.
2. **`L42.test.mjs`**: 4 assertions hard-coded old Mobile/Default/Desktop px values that the new scale no longer produces. Rewrote those 4 to measure the same token live (a probe child) instead of a literal, so they're robust to the formula AND to any future viewport change. `node L42.test.mjs http://qf-4.localhost`: **42/42 pass**.
3. **`L42Board.js`** (owner authorized this one explicitly, via mastermind-css-theme, with mastermind-design's OK): dropped `dataset.scale` (line 36), added `.l42-board-body` to the container-type list.
4. **`/results/css-theme/`'s own prose table** (owner authorized, since it's "now in your fence"): `framework.css`'s generic `th`/`td` padding (`0.25em`) follows the page's own font-size ramp down to 3.5px under ~590px wide — under law 2's 8px floor. **81 P0s at 500px, confirmed pre-existing** (same count with the pre-phase-1 l42.css). Fixed with a page-scoped `padding-block: 8px` floor in `demo.js` (the page's only own JS; the `<style>` tag is removed with that part on navigation, so it never reaches another page).

`Tokens.js`'s own size demo (`/system/tokens/`) rewritten the same way: three probes at exact 500/1000/1920px container widths, plus a resizable "one card, any width" box.

## Two questions from mastermind-css-theme (checked live, 2026-12-01)

1. **Does `.app` carrying `.l42` exclude anything from the new checks?** No — `.app`'s actual class is `"app theme-lew42"`, **not** `.l42`, on both pages checked. Scoping to `.l42` only reaches real kit content.
2. **Nested `.l42` scopes — reported twice?** Checked live: 4 scopes on `/system/`, 2 on `/results/css-theme/`, **zero nesting** in either (each `page.jsonl` content line's `L42.scope()` is a sibling, never a child, of the next). No duplicate today — but it's structurally possible, and `darken_depth()`'s per-scope walk boundary meant a nested box really could get two different depth numbers (which `dedupe()` wouldn't catch, since the depth is part of the message). Added `outer_l42_scopes()`: both checks now walk only the outermost `.l42` in a nest. Hardening, not a fix for an observed bug.

## Fixed/sticky descendants of the new containers (asked for explicitly)

Grepped `l42.css` and every `.css`/`.js` file in the design repo for `position: fixed` / `position: sticky`: **none**, inside `.l42-section`, `.l42-cols`, `.l42-sidebar`, `.l42-screen-frame`, or `.l42-board-body` (the five selectors in the container-type rule). The only hit at all is one line of educational *text* in `layout/padding/padding.js` (`"position: fixed"` inside a string literal explaining the trap to a reader) — not a real rule.

## The 79 "scale" keys that relied on `fit` (glance requested)

8 files carry a part-level `"scale"` key with no explicit value chosen by the author (so they rode the old default, `fit: true`): `system/index-2` (35), `system` (18), `/` (9), `system/index-1` (9), `system/recipes` (4), `system/rules` (2), `system/tokens` (1), `system/recipes/mobile` (1). Shot `/` and `/system/recipes/` before (live, no `--framework`/`--site`) and after (my branch), at 1920x880 and 3440x1240, top only — [shots/](shots/) (`before-home-*`, `after-home-*`, `before-recipes-*`, `after-recipes-*`). Both pairs: **no visible change in card/column arrangement**; text and padding are close to identical (the fixed screen ramp landed close to the old "Default" numbers at these widths). Glanced at `/system/index-2/`: 8 P0s present, **confirmed pre-existing** (same 8, same checks, with the pre-phase-1 l42.css) — not touched.

## Not fixed, flagged instead (genuinely outside my fence, or pre-existing + outside my fence)

- **`L42Part.js:11`** still defaults `scale: data.scale ?? q.get("scale") ?? "auto"`, and historical `page.jsonl` content carries stale `"scale"` values in their part-level `data` wrapper. This is **data**, not code: no page-editing tool reaches the design-css-theme project's content (`read_page`/`page_set` lack a `root` param), and rewriting `page.jsonl` history would violate the append-only rule. Already inert (L42View no longer reads `scale`); whoever owns `L42Part.js` next can drop the default.
- **`/results/css-theme/`'s `.app` bg-no-pad, P0 1 at 500px only** ("text sits 2px from its bottom edge"): confirmed pre-existing (same with the old l42.css), about the site SHELL (`.app.theme-lew42`), not the kit or this page's own content — surfaced only because fixing the table padding changed the page's total height by a few px. Not my fence.
- **`/system/index-2/`'s 8 P0s** (above) — confirmed pre-existing, not touched.
- **`/results/css-theme/`'s own darken-depth demo** (4–5 layers deep, on purpose, to show *why* the 3-deep cap exists) is correctly exempt: no `.l42` class at all.

## Proof

- `node --test public/framework/lew42/` (both core tests): **42 + 80 passed, 0 failed**.
- `node public/system/tokens/TokenSync.test.mjs` (design repo): **5 passed**. `node tools/tokens-diff.mjs`: **No drift.**
- `node public/framework/lew42/lint/lint.mjs <url> --widths 500,1000,1920,3440 --modes light,dark --framework <qf-4>/public/framework --site <design-css-theme>/public`, final pass, all 6 pages:
  - `/` — **P0 0** (all 8 combinations)
  - `/system/` — **P0 0** (all 8; was 9×8 before the L42Board fix)
  - `/system/tokens/` — **P0 0** (all 8)
  - `/system/recipes/` — **P0 0** (all 8)
  - `/system/layouts/` — **P0 0** (all 8)
  - `/results/css-theme/` — **P0 0** at 1000/1920/3440 (both modes); **P0 1** at 500 only (the pre-existing `.app` shell issue above, not this task's fence)
- Shots: `before-system-*`/`after-system-*` (1000/1920, the original pair) and `after-system-1920x880-{top,scroll}` / `after-system-3440x1240-{top,scroll}` / `before-home-*` / `after-home-*` / `before-recipes-*` / `after-recipes-*` — all in [shots/](shots/).

## Commits

qf-4 (`task/css-theme-phases`): `ec9066a5e` lint --site · `ba7bff205` readme class ladder · `538fce091` l42.css colours+scale · `9a6f7bf9d` L42View/Screen/Sidebar scale removal · `014b4ea13` lint --framework fix + raw-color light-dark fix · `7fc046c5c` l42.css color-scheme cascade fix · `4a129bd9f` lint data-scale/darken-depth rules · `36c135b62` L42Cols crash fix + L42.test.mjs · `7282d2b3d` lint outermost-scope hardening · `392d6c88b` --l42-s screen ramp + L42Board.

design-css-theme (`task/css-theme-phases`): `aaa61d7` TokenSync light-dark + scale · `ab3a1d7` Tokens.js container-width demo · `99bccbe` css-theme table padding fix.

## Left open

- Phase 1b (next phase, not mine): lift the scale block into framework.css so `--pad`/`--gap`/`--l42-s` read it.
- `L42Part.js`'s dead `scale` default and historical `page.jsonl` data — cosmetic, no tool access to touch the data even if wanted.
- The two confirmed-pre-existing findings above (`.app` bg-no-pad at 500px on one page; `/system/index-2/`'s 8 P0s) — real, but not this task's and not caused by it.
