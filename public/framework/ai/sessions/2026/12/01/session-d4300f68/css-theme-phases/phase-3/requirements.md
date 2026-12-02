# Brief: phase 3, the page root pads nothing; sections own their padding

Budget: $15. Load the `minion` skill first, then `css`, `layout` and `page`. UI work: effort high, and open your own shots.

Card: `css-and-theme-one-simple-system`. Parent task: `../` (css-theme-phases). The approved plan: design.localhost/results/css-theme/, section "5 · Page root and scrolling" and phase 3 in "7 · Migration plan". Read `public/framework/styles/doc/sizing.md` and `public/framework/lew42/readme.md` first. Plan: `plan.md` beside this file.

## The ask

The owner's rule (a hard requirement): **the page root pads nothing.** `.pages` and `.page` have 0 padding, so any section can run the full width. Every section owns its own padding (`--pad`, framework.css) and its content is capped (squeeze, 1600px) so a full-width band still has readable text. The default page is the grey base (`--base`) with cards straight on it.

Today a page's inset comes from `.page`'s own padding and its 40em `main` track (`core/Page/Page.css:170-193`), so every child is held to 40em unless it claims `.wide`. That cap is behind five site-audit width problems this phase also fixes: the header row capped at 640px (#6), the `/system/` panel nesting (#7), the 640px tokens table on `/system/tokens/` (#12), the stacked `/read/` header (#14), and the 520px column on `/results/css-theme/` (#16).

## Do

1. **Framework opt-in, one word on `.app`: `flush`** (name decided; it matches the kit's `.l42-section[data-flush]`, "no padding of its own"). In `core/Page/Page.css`, under `.app.flush`:
   - `.pages` and `.page` pad 0 (the `.default` sheet at Page.css:93 too).
   - Each direct child of `.page` is a section: it pads inline by `--pad`, and runs the page's full width; its content stops at 1600px (pick the simplest: `max-width` on the child with `margin-inline: auto` is NOT it, because the band's own background must still run full width; prefer `padding-inline: max(var(--pad), (100% - 1600px) / 2)` or a grid track, and say which you chose and why in a comment).
   - Prose keeps a readable measure: a `p`/list inside a section stops at a measure in `ch` (decide the number, about 70ch; the no-theme system-ui prose trips about 47 line-length P1s per width on `/results/css-theme/` today, so check that count goes down).
   - The first section gets the top inset, the last the bottom one (`--pad`), so nothing touches the screen edge.
   - `.page > .bleed`'s negative margin is 0 under `flush` (nothing to spend back).
   - The monorepo does NOT wear `flush` in this phase: every monorepo page must be unchanged (that is phase 6).
2. **The design site opts in:** `C:/Code/lew42/design-worktrees/css-phase-3/public/app.js`, `div.c("app", …)` becomes `div.c("app flush", …)`. Then remove the design `styles.css` rules that only fought the 40em column and are now redundant (`.page:has(.l42) > .page-content-list { grid-column: wide }` is written twice; the `.page-content-list` reset; keep what is still needed, and say what you removed).
3. **Lint before and after** every page below at 500,1000,1920,3440, light and dark. Fix every new P0. Open the 1920 and 3440 top shots of each page yourself, before and after, and write one line per pair in your log.
4. **Document scrolling (3b), a census only:** list which framework shells rely on `.pages` being the scroller (`page-column`, `.page.fill`, `.solo`, the 100dvh rail at Page.css:~1181) and whether any design page uses one. Write the list in `scroll-census.md` here (a screen at most) with your recommendation. Do not switch the scroller in this phase.
5. **Docs in the same commits:** `styles/doc/sizing.md` (the flush rule and where it lives), `core/Page/readme.md` (the `flush` word, one line), and a `styles/doc/decisions.md` entry dated 2026-12-01.

## Pages

Design (lint with `--framework C:/Code/lew42/worktrees/qf-1/public/framework --site C:/Code/lew42/design-worktrees/css-phase-3/public`): `/`, `/system/`, `/system/recipes/`, `/system/components/`, `/system/tokens/`, `/layout/padding/`, `/results/css-theme/`, `/models/`, `/three/`, `/results/sofia-concepts/`, `/system/lint/`, `/read/`.

Monorepo, must be unchanged (lint at `http://127.0.0.1:52997`, 1000 and 1920): `/framework/`, `/framework/core/App/`, `/framework/core/Page/`, `/framework/library/`.

Lint: `node C:/Code/lew42/worktrees/qf-1/public/framework/lew42/lint/lint.mjs <url> --widths 500,1000,1920,3440 --modes light,dark --framework … --site …`. Shots land in `qf-1/public/framework/ai/local/lint-out/`; copy the ones you judge into `shots/` here as `before-*` / `after-*`.

## Where

- Monorepo worktree: `C:/Code/lew42/worktrees/qf-1` (branch `worktree/qf-1`). Framework edits go here.
- Design worktree: `C:/Code/lew42/design-worktrees/css-phase-3` (branch `task/css-phase-3` of the design repo). `app.js` and `styles.css` go here.
- Generated pages: `/system/recipes/` and `/system/lint/` come from `tools/recipes.mjs` and `tools/lint-page.mjs`: change the generator, never their page.jsonl.

## Check

- No new P0 on any page against "before"; the monorepo pages' counts are equal.
- `node C:/Code/lew42/worktrees/qf-1/public/framework/lew42/L42.test.mjs http://127.0.0.1:52997` passes.
- `MSYS_NO_PATHCONV=1 node Server/merge.mjs C:/Code/lew42/worktrees/qf-1 --gate-only` passes (run from `C:/Code/lew42/monorepo`).

## Deliverable

Commits on both branches by exact path, one per working step. A one-screen `report.md` here: what changed, the five audit items with a measurement each (before px → after px), the pairs you judged, what you left. Log as you go in `task.jsonl` here. End your turn with one line. Do not merge; the mastermind merges.

## Never

Never kill or restart the dev server. Never drive the owner's tabs. Never `git stash`. Never push. Never `node server.js` or `npm start`. No unscoped `find` or `grep -r`. Don't edit lint. Don't touch the design repo's main tree (`C:/Code/lew42/design`): other helpers work there. Leave no scratch files in either worktree; scratch goes in your session scratchpad.
