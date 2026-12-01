# P1 triage on /system/: the top 3 checks

Budget: $12. Load the `minion` skill first, then `css`. Your parent is `mastermind-twins-round-2`; log progress as `log` lines in your own task's `session.jsonl` every ~10 minutes.

**Context:** the design system's nine /system/ pages (design repo `C:/Code/lew42/design`, served at http://design.localhost/system/) lint at P0 0 and raw-color 0, but **1,048 P1**. The checker is in the monorepo at `public/framework/lew42/lint/` ([readme](/framework/lew42/lint/readme.md)): `LintChecks.js` (the checks, run in the browser), `lint.mjs` (CLI), `fixture.html` + `L42Lint.test.mjs` (bad/good fixture pairs). The law: design repo `docs/ui-kit/LAYOUT-LAW.md`.

The last run (`design/public/system/lint/after/summary.json`, 9 pages × 500/1000/1920/3440 × light/dark), P1 by check:
- `fixed-width-text` 460 (`a` 176, `span` 130, `span.material-icons.icon` 114, `span.l42-t.l42-label` 34)
- `clip` 204 (`span.l42-t.l42-body` 114, `span.l42-t.l42-small` 90)
- `line-length` 164 (`span.l42-t.l42-body` 52, `p.l42-t.l42-body` 38, `span.l42-t.l42-small` 36)
- then same-on-same 156, raw-space 48, others 16.

## The job

1. Copy `summary.json` to `design/public/system/lint/before-p1.json`.
2. For each of the top 3 checks, group the findings (a small node script in your scratchpad), pick 3–5 representative ones, and **measure** them in a headless page (rect, computed width, padding, overflow, the text): a real Layout Law violation, or the checker measuring wrong?
   - An icon glyph (`span.material-icons`) in a fixed box is probably not "fixed-width text"; a link in a sized nav slot may be real; a `clip` on text inside a scroll box, or an ellipsis by design, may not be. Prove each with numbers.
3. **Checker wrong:** fix `LintChecks.js` narrowly, and add a bad/good pair to `fixture.html` plus an assert in `L42Lint.test.mjs`. Never silence a whole check; never widen an exemption past what the measurement shows.
4. **Real:** do NOT edit `l42.css` or `L42*.js` (a sibling agent, `../twins/`, is editing them tonight). Write each real one as a `log` line in your task: selector, page, width, the measurement, and the one-line component fix you would make. Your parent hands them on.
5. `clip` changed recently (commit 0ed4d82fdc, from `mastermind-monorepo-lint`'s worker): read that commit first and build on it. `mastermind-monorepo-lint` (dormant) lints other monorepo pages with the same checker; after you change `LintChecks.js`, tell it in one line (`send_to_agent`) what changed.
6. Rerun `node tools/system-lint.mjs after` and `node tools/lint-page.mjs` (design repo). Report P1 before → after, per check. **P0 must stay 0.** Also run the checker on 2–3 monorepo pages before and after your change (e.g. `node public/framework/lew42/lint/lint.mjs http://monorepo.localhost/framework/ --widths 1000,1920`) and compare P0 and P1 counts, to show you did not hide real findings elsewhere.

## Commits

Monorepo main tree (`C:/Code/lew42/monorepo`, `compliance/dev`): commit `lew42/lint/` files by exact path after each working step. **Never push the monorepo, never rewrite history.** If `git status` shows an uncommitted edit to `LintChecks.js` when you start that is not yours, log it and leave those hunks alone (commit only your own change, or wait and ask your parent). Design repo: commit the lint output by exact path and push (never force). `node public/framework/lew42/lint/L42Lint.test.mjs` and `node public/framework/lew42/L42.test.mjs` stay green. Update `lint/readme.md` where your change makes it stale, in the same commit.

Close with an outcome in your task log: P1 before → after per check, the real ones listed for the component fix, commit hashes. Then stop. Never kill or restart the dev server or Servex, never drive the owner's tabs, never stash, don't write the owner's name anywhere.
