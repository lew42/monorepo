# Monorepo layout audit, phase 2: fix the top causes at the stylesheet level (branch `audit/layout-fixes`, NOT merged)

Budget: $10. Load the `minion` skill first, then the `css` skill (read framework.css as it says) and the `color` skill before touching a colour. Card: `public/framework/ai/sessions/2026/11/30/cards/layout-audit-of-the-monorepo-site/`. Parent: `mastermind-monorepo-lint`.

## Where this comes from
Phase 1 linted 243 monorepo pages at 1000 and 1920 (light) with l42-lint and found 17,807 P0. Read `../audit/report.md` (one screen) and use `../audit/summary.json` (`buckets_P0`, each `{check, key, count, pages, example_url, example_selector, example_rect}`). Raw per-page JSON and outlined PNGs: `public/framework/ai/local/lint-out/monorepo-audit-v2/` (`<slug>-<width>-light.json/.png`). The checker and its law: `public/framework/lew42/lint/readme.md`.

## Setup
1. `node Server/worktree-up.mjs audit-layout-fixes --task public/framework/ai/sessions/2026/11/30/spawned/mastermind-monorepo-lint/fixes`, then in that worktree `git checkout -b audit/layout-fixes`. All edits happen there. Commit after each cause, by exact path.
2. Add `--framework <dir>` and an `AUDIT_PAGES=<file>` env option to a COPY of the runner, `fixes/run-after.mjs` (copy `../audit/run-audit.mjs`; `L42Lint.run(url, {framework})` already lints the live pages with another tree's framework, see the lint readme). Do not edit the audit folder.

## The fixes, in order (each is one component or stylesheet; never an individual page)
For each: open the example page's outlined PNG and the JSON finding, find the CSS rule that causes it (the browser's `getComputedStyle` plus the CSSOM, or `git grep` on the class), fix it at that rule, and check the look didn't get worse (shot before/after at 1000 and 1920).

1. **AI drawer and chat composer**, 1,706 P0, on every page (`/` is the example). The right-hand drawer is 279px but its content is 293px wide (`div.drawer-ai.flex` "content (293px) spills past its own box"), `div.chatbox-compose` sticks out of its parent's right edge by 14px, and `div.drawer-ai-session.flex` paints a box whose text sits 0px from its left edge. Files: `public/framework/ext/drawer/drawer.css` (~159-172), `public/framework/ext/Chat/Chat.css` (`.chatbox-compose` ~56), the dictate widget (`git grep -n "ux-dictate-widget-shell" -- '*.css'`). Likely one min-width or padding rule; find the one.
2. **Inline code chips: contrast**, 930 P0 on 66 pages (example `/framework/audio/MicStream/`): `code` text `rgb(106,106,106)` on `rgba(0,0,0,0.08)`. Find the rule that gives inline `code` that colour (try `git grep -n -E "(^|[ ,>(])code\b" -- 'public/framework/**/*.css'`, and core/Page/Page.css ~897). Use a token that passes 4.5:1 on that wash (the `color` skill says which).
3. **Markdown details/summary**, 1,178 P0 on 104 pages (example `/framework/`): `details.md-details` paints a background with 0 padding (889), and `summary` fails contrast (216). Find the `.md-details` styling (`git grep -n "md-details" -- '*.css' '*.js'`).
4. **Demo buttons: contrast**, 504 P0 on 70 pages (example `/`): `button.demo-btn` 4.26:1, needs 4.5:1. `public/framework/ext/demo/demo.css:36`.
5. **Material icons: contrast**, 795 P0 on 168 pages (example `/framework/ai/2026/11/30/index-3-honest-layout-sofia-textures/`): icon `color: rgba(255,255,255,0.55)` in light mode. Find which component sets that and fix it there. Do this one only if 1-4 are done within $7.

## Out of bounds
- **`public/framework/lew42/` (L42*.js, l42.css, lint/) belongs to mastermind-system-polish tonight.** If a cause's rule is there, do not edit it: write the rule, file:line and the fix you would make into your task log, and move to the next cause.
- Not Servex. Not any single page's own CSS or page.js. Not the checker (clip-in-scroll-box false positives are being handled separately; ignore `clip` on `hljs`, `code` inside `pre`, and icon clip).

## Before and after
- Pages: the example page of each cause plus the 20 worst pages in `summary.json.pages` (dedupe), written to `fixes/after-pages.json`.
- Before = the v2 numbers already in lint-out (do not rerun). After = `fixes/run-after.mjs --framework <worktree>/public/framework` into `public/framework/ai/local/lint-out/monorepo-audit-after/`.
- Deliverable `fixes/result.json`: per cause `{cause, files:[file:line], commit, p0_before, p0_after}` counted over the same pages by the same bucket keys, plus per page `{url, p0_before, p0_after}`, plus `shots: [{url, width, before_png, after_png}]` for one example per cause (copy those PNGs into `fixes/shots/`, compressed to under 300 KB each, e.g. a 1000px-wide crop of the affected area with `sharp` if it is installed, else `npx`-free Playwright clip shots).
- Two numbers that must agree: sum of per-page `p0_after` = total P0 across the after JSON files.
- `fixes/report.md`: one screen. A table of causes (before, after, the file changed), what you could not fix and why.

## Never
Never kill or restart the dev server or Servex, never drive the owner's tabs, never `git stash`, never push, never merge `audit/layout-fixes`. Update the readme of any module whose CSS you change if its text says something your change makes untrue (same commit). Commit `fixes/` (not the PNGs over 300 KB, not lint-out) on compliance/dev in the main tree by exact path when done; the CSS commits stay on the branch.
