# l42-lint: stop two `clip` false positives (with tests)

Budget: $5. Load the `minion` skill first. Card: `public/framework/ai/sessions/2026/11/30/cards/layout-audit-of-the-monorepo-site/`. Parent: `mastermind-monorepo-lint`. The file's owner tonight, mastermind-system-polish, said go (its terms are below).

## Why
The monorepo audit (`../audit/report.md`, section "Checker bugs suspected"; data in `../audit/summary.json`, raw JSON and outlined PNGs in `public/framework/ai/local/lint-out/monorepo-audit-v2/`) shows about 3,000 P0 from `clip` that are probably not real:
- **(a) Descendants of a deliberate scroll box.** An ancestor with `overflow: auto` or `scroll` on an axis (a `pre` code block, `.pages`, `.demo.wide`) scrolls its content on purpose, so a child cut off on that axis is not clipped. Examples: `span.hljs-*` ×1,343 on /framework/audio/Recite/, `code` ×436 on /framework/core/Sidebar/, `strong`/`p` on /framework/catalog/ and /framework/core/Search/.
- **(b) No clipping ancestor at all.** `span.material-icons.icon` ×806 on /framework/ai/2026/11/30/index-3-honest-layout-sofia-textures/ has computed `overflow: visible` and no ancestor that clips. Find out what the check is measuring (likely the glyph's ink box or a font-metric overhang against its own box) before you change it.

First, prove each case. Open the example page, find the flagged element by its `rect`, and confirm the cause in the browser, headless, with Playwright. If one turns out to be a real clip, say so and leave it alone.

## Do
1. Check that `git status public/framework/lew42/lint` is clean. If it is not, stop and send mastermind-system-polish one line.
2. Read `public/framework/lew42/lint/readme.md`, `LintChecks.js` (the `clip` check), `fixture.html` and `L42Lint.test.mjs`.
3. Fix (a) and (b) in `LintChecks.js`. Each fix gets a good/bad pair in `fixture.html` and a line in `L42Lint.test.mjs`. Keep `L42.test.mjs` green (29 passing) and `L42Lint.test.mjs` green.
4. Rerun the lint on the 3–4 example pages above, before (numbers already in lint-out v2) and after. A real clip must still be caught: the "bad" fixture proves that.
5. Update the readme's list of what the checker deliberately does not flag, in the same commit.
6. Commit only `public/framework/lew42/lint/` files, by exact path, in the main tree on compliance/dev. Never push.
7. Write `checker/report.md` (half a screen): what each case really was, the change, and the before/after P0 on the example pages. Commit it too.

## Never
Never kill or restart the dev server or Servex, never drive the owner's tabs, never `git stash`, never edit outside `public/framework/lew42/lint/` and this `checker/` folder.
