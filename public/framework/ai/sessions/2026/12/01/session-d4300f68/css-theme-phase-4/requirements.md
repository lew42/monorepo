# Brief: CSS and theme, phase 4: the monorepo's old colour names read the kit

Budget: $25. Load the `minion` skill's never-list, then `css`, `color` and `layout`. UI work: effort high, and open your own shots.

Card: `css-and-theme-one-simple-system`. Parent: mastermind-css-theme (I review and merge). The approved plan is section 7 of the proposal at design.localhost/results/css-theme/ (`C:/Code/lew42/design/public/results/css-theme/page.jsonl`, the last `plan` line), row 4 "Bridge (monorepo)". Phases 0–3 landed: the design site runs on the kit alone and wears `.app.flush`. Reports: `../css-theme-phases/phase-{1b,2,3}/report.md`.

## The ask (row 4 of the plan)

The monorepo still paints with the old names in `framework.css` (`--ink`, `--subtle`, `--surface`, `--wash`, `--line`, `--prime`, `--dark`…) plus the old lew42 theme (`styles/layers/theme/lew42/lew42.css` + `lew42.js`, applied by `lew42(this)` in the monorepo `app.js`). Make the old names **point at the kit's tokens** (`framework/lew42/l42.css`, `--l42-*`) in `framework.css` `:root`, e.g. `--ink: var(--l42-text)`, `--subtle: var(--l42-muted)`, `--surface: var(--l42-card-fill)`, `--wash: var(--l42-base)`, `--line: var(--l42-panel-border)`, and `--pad`, `--gap`, `--flow` read the kit's scale. Then **delete the old theme** and drop `lew42(this)` from the monorepo `app.js`. A colour shift on monorepo pages is expected, once, here.

Fold in (queued from phases 1–3):
1. Muted text at 60% black (plan row 1 said so; not yet done). Check AA contrast in light and dark.
2. `--pad-card` folds into `--pad` where it is only an alias; leave it where it is a real different formula, and say which.
3. The lint test's `--site` fixture writes `lew42/lint/site-fixture/` into the repo; move it to `os.tmpdir()`.
4. `--l42-link` is 4.08:1 in light (under AA): note it in the report for the Figma file (the kit's colours are generated from Figma; do not hand-edit `l42.css`).

## Do

1. **Look first** (`past-work` skill, a short answer in `past-work.md`): every reader of the old names (`git grep -n -- "--ink\b" -- public/framework` etc.), what `lew42.js` does besides colours (fonts? classes?), and what breaks if `lew42(this)` goes.
2. **`plan.md`** beside this file: the exact mapping table old → kit, what lew42.css/js carry that must move first, the ~20 pages you will shoot, the cost. Then build; don't wait for a reply.
3. **Worktree:** `take_worktree` (never plain `git worktree add`). Commit by exact path after each working step.
4. **Before/after:** lint (`node public/framework/lew42/lint/lint.mjs <url> --widths 1000,1920 --modes light,dark`) and viewport shots (1920×880, 3440×1240) of about 20 key monorepo pages: `/framework/`, `/framework/core/App/`, `/framework/core/Page/`, `/framework/library/`, `/framework/ai/`, `/live/`, `/`, plus the ones your census shows use the old names most. Also re-lint the 12 design pages (they must stay P0 0; the design site already reads the kit). P0 must not rise anywhere.
5. **Docs in the same commits:** `styles/doc/decisions.md` (dated entry), the framework.css / theme readme lines this makes stale, `styles/doc/sizing.md` if `--pad` changes.
6. **Land to ready-to-merge:** `report.md` here, one screen: what changed, the mapping, before → after lint totals, the pairs you looked at (a `seen:` line per page you judged), what you left. Then message me; I run review and merge.

## Never

Never kill or restart the dev server, never drive the owner's tabs, never `git stash`, never push, never `node server.js`/`npm start`, no unscoped `find`/`grep -r`, no python heredocs, never hand-write JSONL (use the item or log tool), never write the owner's name in files. A site stylesheet in `@layer site` that sets `padding` beats framework padding regardless of specificity (bit three times in phase 3): set backgrounds there, never padding. Log as you go in this folder's log (the `log` tool, path this folder).
