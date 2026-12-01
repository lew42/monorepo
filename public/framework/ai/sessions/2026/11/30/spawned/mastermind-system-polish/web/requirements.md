# Web: /system/ lint P0 to 0, then the twin drift

Budget: $25. Load the `minion` skill first, then the `css` and `layout` skills. Your parent is `mastermind-system-polish`; its log is `../session.jsonl`. Log your own progress as `log` lines in your task's `session.jsonl` every ~10 minutes.

**The owner's goal (Dec 1):** a design system that "works and works well, always", with Figma and web as twins. Full authority overnight, non-destructive.

## Where things are

- Components and tokens: monorepo `public/framework/lew42/` (`L42*.js`, `l42.css`; [readme](/framework/lew42/readme.md)). **Edit them in the monorepo MAIN tree** (`C:/Code/lew42/monorepo`, branch `compliance/dev`): `design.localhost` serves that tree's `/framework/` through a junction, and nothing else in the monorepo imports `lew42/`, so the main tree is the only place the pages, the lint and the twin shots can see your change. Commit by exact path after each working step. **Never push the monorepo** (GitHub push protection is blocking it; never rewrite history).
- The checker: `public/framework/lew42/lint/` ([readme](/framework/lew42/lint/readme.md)): `LintChecks.js` (browser checks), `lint.mjs` (CLI).
- Pages and tools: design repo `C:/Code/lew42/design` (branch `main`; commit by exact path and **push** when a step works, never force). `tools/system-lint.mjs after` lints all nine /system/ pages × 500/1000/1920/3440 × light/dark and writes `public/system/lint/after/summary.json`; `tools/lint-page.mjs` builds [/system/lint/](http://design.localhost/system/lint/) from it; `tools/twin-check.mjs` and `tools/system-shots.mjs` do the twins and shots.
- The law: design repo `docs/ui-kit/LAYOUT-LAW.md` ("Fix the component, not the page").
- Who did what before you: `../../mastermind-layout-law/session.jsonl` (the lint and its fixes) and `../../mastermind-index-twins/session.jsonl` (the twins; its `review/report.md`). Read the last ~30 log lines of each, not the whole file.
- Another agent, `mastermind-monorepo-lint`, is linting monorepo pages tonight in worktree `qf-3`. It was told you own `lew42/`. If you change `LintChecks.js`, tell it in one line (`send_to_agent`).

## 1. Lint P0 to zero (the main job)

1. First run `node tools/system-lint.mjs after` (design repo) and save that summary as the **before** numbers (copy `public/system/lint/after/summary.json` to `public/system/lint/before-polish.json` and log the totals: P0, P1 and raw-color, per page). The last recorded run said 178 P0 across the nine pages (146 on the eight pages both earlier runs shared; Index 1 and Index 2 were 22 and 62 by the twins agent's count). Group the P0 by check and selector (a 10-line node script); the biggest groups were:
   - `text-edge` on `span.material-icons.icon` and a `span` near y≈30 at 500 and 1000 on every page (the site chrome at the top: find what it is; if it is a design-repo page shell rather than an L42 component, fix it where that shell lives, still not as one page's CSS)
   - `bg-no-pad` on `aside.l42-sidebar` (no top padding) and `section.l42-section` (no left padding)
   - `contrast` on icons at 2.59:1 (orange on white: an icon on a primary button or a link that missed `--l42-on-prime` / `--l42-link`)
   - `overflow` on `input.l42-ctl` (922px in a 920px box) and on `.l42-buttons` on /system/tokens/
   - `text-edge` on `code` (/system/tokens/), `contrast` on `h4.l42-h4` and a span in Index 2 dark mode
2. For each group, decide: a real violation, or the checker measuring wrong. Prove it with a measurement (the element's rect and its padding), not a guess.
   - **Real:** fix it in the L42 component or `l42.css`. Never page-only CSS. Index 3 (`/system/`) must keep its approved look: if a fix would visibly change it, make it an opt-in prop.
   - **Checker wrong:** fix `LintChecks.js`, and add a bad/good pair to `fixture.html` and `L42Lint.test.mjs` for it (the readme's "Add a check" section). Never silence a whole check, and never widen an exemption past what the measurement shows.
3. Then the P1 `raw-color` (680 last time): find the few sources that produce most of them (a colour that should be a token). Fix the top sources the same way. This is second priority: P0 first.
4. Rerun `system-lint.mjs after`, then `tools/lint-page.mjs`, so [/system/lint/](http://design.localhost/system/lint/) shows before → after. Repeat until P0 is 0 or every remaining P0 has a written reason a reader would accept (log it, and say it on the lint page).

## 2. The bottom-tab label contrast (web side: check only)

The Figma side is another agent's job. On the web, `l42.css:275` already colours the active bottom tab with `--l42-link` (4.57:1 on white, 4.52:1 on the dark section fill). Confirm with the lint (no `contrast` P0 on `.l42-tab-bar[data-bottom] .l42-tab[data-active]` in light or dark) and log the measured ratio. Fix only if it fails. The chosen look on both sides: the active tab's icon and label both in the link colour.

## 3. Twin drift (after the lint is done)

Source: `public/system/twins/twins.json` and [/system/twins/](http://design.localhost/system/twins/). Left from last time:
- Index 2 **Media** (score 32.9, heights already match 1560/1558) and **Layout** (28.6, web 3591 vs Figma 3743): pixel differences.
- Index 2 **Double Wide**: web 1511 vs Figma 1344 (+12%).
- Index 3 **Lists**: web 1223 vs Figma 882 (+39%). **Keep Index 3's approved look**: explain the difference, don't flatten it.

For each: look at the Figma / web / diff images side by side, find what differs, and decide which side is wrong.
- The web is wrong: fix it at the cause (page data in `tools/index2-page.mjs`, or the component).
- Figma is wrong because it breaks the layout law (white text on orange, text touching an edge, a wrapper and a card both padded): **don't edit Figma.** Add it to a "Figma needs a look" list. Make that list a visible section on /system/twins/ (written by the twins page tool, so a rerun keeps it), one row per item: section, Figma node id, what is wrong, which law. Seed it with the items in `../../mastermind-index-twins/session.jsonl` (search "Figma needs a look").
- Then rerun the twin check, reshoot (`system-shots.mjs index-1`, `index-2`, and Index 3), and log before/after scores per section.

## 4. Tests

`node public/framework/lew42/L42.test.mjs` (26 passing now) and `node public/framework/lew42/lint/L42Lint.test.mjs` stay green. Add a test for every component behaviour you change (an opt-in prop gets one assert that it is off by default and on when set).

## Look at everything

Screenshot every page you changed at 500, 1000, 1920 and 3440, light and dark, and **open the images and look** before you call a step done. A number going to 0 while the page looks worse is a failure.

## Then

- Update `public/framework/lew42/readme.md` and `lint/readme.md` where your change makes them stale, in the same commit.
- Close with an outcome in your task log: before → after (P0 total, per page, raw-color; twin scores per section), every commit hash (monorepo local, design pushed), what is left and why.
- Never kill or restart the dev server or Servex. Never drive the owner's browser tabs. Never `git stash`. Don't write the owner's name anywhere.
