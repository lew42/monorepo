# The monorepo layout audit page: design.localhost/system/audit/

Budget: $6. Load the `minion` skill first, then the `page` and `content` skills. Card: `public/framework/ai/sessions/2026/11/30/cards/layout-audit-of-the-monorepo-site/`. Parent: `mastermind-monorepo-lint`.

## The ask
The owner, about the monorepo: "I can't tell you how many pages we made that had major layout problems, the wrong tokens being used, it just looked terrible." We linted 243 monorepo pages against the layout law. This page shows the result so the owner can see, in one look, what is wrong and where.

## Where
- The design repo, `C:/Code/lew42/design`: `public/system/audit/page.jsonl`, plus `public/system/audit/shots/`. Copy the shape and the item types of the precedent page `public/system/lint/page.jsonl` (the l42-lint page). Read it and the design repo's readme for how `page.jsonl` pages render, then check yours at http://design.localhost/system/audit/.
- Add it to the /system/ nav the same way `/system/lint/` is listed: `public/system/figma-map.json`, or whatever lists lint.
- Commit and push the design repo (pushing that repo is allowed). Never push the monorepo.

## Data (compute every number with a node script; never type a count)
- `monorepo/public/framework/ai/sessions/2026/11/30/spawned/mastermind-monorepo-lint/audit/summary.json`: `total_P0`, `total_P1`, `check_totals`, `pages` (per page P0/P1 at 1000 and 1920, sorted worst first), `buckets_P0`.
- `audit/causes.json`: the 10 root causes the mastermind picked, each with a regex `match` on a bucket's `key`. A bucket belongs to the first cause whose regex matches. Per cause, compute the P0 count, the pages affected (union of bucket pages), the count per check, and the example page (the largest bucket's `example_url`).
- Outlined screenshots: `monorepo/public/framework/ai/local/lint-out/monorepo-audit-v2/<slug>-<width>-light.png` (the slug is in `files.jsonl` there, or is derived as `run-audit.mjs` does).
- Put the script in the page folder (`public/system/audit/build.mjs`), so the page can be rebuilt from the data.

## Content, in this order
1. **Headline and one paragraph**: what was checked (243 pages, 1000 and 1920px, light), total P0 and P1, the date, a link to `/system/lint/` for what the checks mean.
2. **Summary table**: per check, P0 and P1.
3. **Top 10 causes**: a table or cards with the title, P0, pages, verdict, file and fix status (from `causes.json`), and the example page linked to `http://monorepo.localhost<url>`.
4. **Worst 20 pages**: each with its outlined screenshot (1920 shot; JPEG or WebP, compressed under 250 KB, resized to about 960px wide; `sharp` or Playwright, no new npm dependency in either repo), its P0 at 1000 and 1920, and a link to the live page.
5. **Review & merge**: a placeholder section saying the fixes are being built on branch `audit/layout-fixes` in the monorepo and are not merged. The mastermind fills it in later with before/after numbers.

## Check
- Shots of the page at 400, 1200 and 1920. Read them yourself: no overflow, nothing crowded.
- Run l42-lint on http://design.localhost/system/audit/ (`node public/framework/lew42/lint/lint.mjs <url> --widths 1000,1920 --modes light` from the monorepo). It should add no P0 of its own beyond what the /system/lint/ page shows.

## Never
Never kill or restart a dev server or Servex, never drive the owner's tabs, never `git stash`. In the monorepo, write only `page/report.md` (half a screen: the URL, what is on the page, the lint result) and commit it by exact path.
