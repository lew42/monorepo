# design: the /system/lint/ page (lint before and after)

Budget: $3. Load the `minion` skill first. Repo: `C:/Code/lew42/design` (not the monorepo).

## Why

The owner's #1 problem is web builds with bad layouts. We wrote the layout law (`docs/ui-kit/LAYOUT-LAW.md`), built a checker (`l42-lint`) and fixed the L42 components. This page shows the result: what the checker found on every /system/ page before the fixes, and what it finds now.

## The data (already there; do not re-run the lint)

- `public/system/lint/before/summary.json` and `public/system/lint/after/summary.json`: arrays of rows `{page, width, mode, P0, P1, by_check, shot, findings}`, 72 rows each (9 pages × widths 500/1000/1920/3440 × light/dark). `shot` is a png path beside the json.
- `before` has no `index-2` rows that compare fairly (index-2 was rebuilt in between); show index-2 as "after only".

## The change

1. Write `tools/lint-page.mjs`, copying the shape of `tools/twins-page.mjs` (80 lines; read it first): it reads the two summary.json files and prints the lines for `public/system/lint/page.jsonl`. Each line removes the part it adds first, so the page regenerates in place. Write the lines with `node C:/Code/lew42/monorepo/.claude/hooks/append.mjs public/system/lint/page.jsonl lines.json`, as twins-page.mjs's header says.
2. Add `public/system/lint/page.js`, the same 4 lines as `public/system/twins/page.js` with `/system/lint/`.
3. The page, top to bottom:
   - Title "Lint: before and after", icon 🧹, one sentence: what `l42-lint` checks, with a link to the law (`/docs/ui-kit/LAYOUT-LAW.md` if served, else the GitHub path) and to the checker readme `https://monorepo.lew42.com/framework/lew42/lint/`.
   - A totals card: P0 and P1 before → after, on the 8 pages both runs share (index-2 excluded), and the per-check counts (`by_check` summed) as a before/after table, biggest drop first.
   - One row per page (9): page name linking to the page, P0 before → after, P1 before → after, summed over the 8 width/mode rows.
   - Shots: for each page, the 1000 light `before` shot beside the 1000 light `after` shot (the outlined shots the lint wrote).
4. Link the page from `/system/`: line 35 of `public/system/page.jsonl` is the "Also:" text part listing Rules, Parity, Cutouts…; append a replacement line for that part (same id `more`, through append.mjs) that adds `[Lint](/system/lint/)`.
5. Shoot the page at 500, 1000 and 1920 (headless Playwright, `file:///C:/...` import paths, or the `site` MCP `shot` tool on `http://design.localhost/system/lint/`), save to `public/system/lint/shots/`, and LOOK at each one. Then lint the new page itself: a 5-line node script importing `C:/Code/lew42/monorepo/public/framework/lew42/lint/L42Lint.mjs` (via `pathToFileURL`, as `tools/system-lint.mjs` line 15 does) and calling `await L42Lint.run("http://design.localhost/system/lint/", {widths: [500, 1000, 1920], modes: ["light", "dark"], out: "<scratch dir>"})`; zero P0 is the bar. Fix what it finds in your page data.
6. Add one line to `README.md` "What is where" or the docs index: `/system/lint/` shows the lint before and after, built by `tools/lint-page.mjs`.

## How

- `git pull --ff-only` first. Other agents work in this repo (`public/system/index-2/`, `tools/index2-page.mjs` are someone else's uncommitted edits; leave them alone). Commit by exact path: `tools/lint-page.mjs`, `public/system/lint/` (page.js, page.jsonl, shots, and the `before/` and `after/` folders, which are uncommitted lint output), `public/system/page.jsonl`, `README.md`. Then `git push`.
- Never kill or restart the dev server, never drive the owner's tabs, never `git stash`. Never write the owner's name in any file.
- Log progress as `{"log":{"msg"}}` lines in this folder's `session.jsonl`; end with one line: the commit hash, the push result, the three shot paths, and the page's own lint P0/P1.
