# Brief: phase 1b, one pad token in the framework

Budget: $15. Load the `minion` skill first, then `css` and `layout`. UI work: effort high, and look at your own shots.

Card: `css-and-theme-one-simple-system`. Parent task: `../` (css-theme-phases). The plan: design.localhost/results/css-theme/. Read `public/framework/styles/doc/sizing.md` ("Decided (phase 1)") first.

## The ask

The owner wants the framework to look good with no theme, and few size decisions: **one pad token**. Today there are three:

- `--pad` in `public/framework/framework.css:274`: `calc(clamp(1em, 2.6% - 1.1em, 4em) * var(--size))`, a % of the containing block.
- `--pad-card` in `framework.css:324`: `calc(clamp(1rem, 2.6%, 2em) * var(--size))`.
- `--l42-pad` in `public/framework/lew42/l42.css:77`: `clamp(var(--l42-pad-min, 1rem), 4cqi, var(--l42-pad-max, 4rem))`, container units; its containers are listed at `l42.css:103`, and the cols-column exception is at `l42.css:108`.

The kit's version is the decided one (the owner has seen it on design.localhost/layout/padding/). Make it the framework's.

## Do

1. **Measure before.** List the monorepo pages that use `--pad` or `--pad-card` most: `git grep -c "var(--pad" -- public/framework` and their pages. Pick 6 (include `/framework/`, `/framework/core/Page/`, `/framework/ai/`, and a page with a rail or columns). Lint each at 500,1000,1920,3440 light, and keep the shots as `before-*`.
2. **Build, in the worktree `C:/Code/lew42/worktrees/qf-3`** (branch `worktree/qf-3`, URL `http://127.0.0.1:58726/`):
   - `framework.css`: `--pad: calc(clamp(1rem, 4cqi, 4rem) * var(--size))`. `--pad-card: var(--pad)` (kept as an alias so nothing breaks). Rewrite the long comments above both into a few lines that say the rule now; the history stays in git and in `styles/doc/decisions.md` (add one line there with the date and the reason).
   - `l42.css`: `--l42-pad: var(--pad)`, keeping its `--l42-pad-min`/`-max` knobs only if something sets them (`git grep`), otherwise drop them.
   - Make the framework's own regions size containers (`container-type: inline-size`) where a box's pad should follow its own width: the framework's column children (`.cols > *` or the equivalent; find it) and its section/card wrappers. Before adding one, check that box has no `position: fixed` or `sticky` descendant, and no child sized by `%` height. Rails were deliberately not containers (`rails-as-containers`, search the comments): leave rails alone unless a shot shows them wrong.
   - Move the cols-column exception (`l42.css:108`, pad on the type ramp inside a column) to the framework rule if the framework has columns.
   - Leave `--gap` and `--flow` as they are. Note in your log whether `--l42-gap` could become `--gap`, with numbers, but don't change it.
3. **Measure after.** Same 6 pages, same widths, `after-*` shots, plus the design site's `/` and `/layout/padding/` with `--framework C:/Code/lew42/worktrees/qf-3/public/framework`. Open each pair yourself and write one honest line per pair in your log: what moved, and whether it looks better or worse. Page padding will grow at wide screens (64px at 1920 where it was about 32px): that is intended. Text touching an edge, a broken layout or a lost bleed is not.
4. Fix what broke, in the same files. If a page's change is wrong in a way the token cannot fix, say so and stop there for that page.

## Check

- `node public/framework/lew42/lint/lint.mjs <url> --widths 500,1000,1920,3440 --modes light,dark` on every page you shot: no new P0 (compare with before).
- `node --test public/framework/lew42/` passes.
- `MSYS_NO_PATHCONV=1 node Server/merge.mjs C:/Code/lew42/worktrees/qf-3 --gate-only` passes.

## Deliverable

Commits on `worktree/qf-3`, by exact path, one per working step. Shots and a one-screen `report.md` in this folder: a table of `--pad` before/after at 500/1000/1920/3440 for a full-width region and a card, the pairs you judged, and what you left. Update `styles/doc/sizing.md` and the `framework.css` comments in the same commit as the change. End your turn with one line. Do not merge; the mastermind merges.

## Never

Never kill or restart the dev server. Never drive the owner's tabs. Never `git stash`. Never push. Never `node server.js` or `npm start`. No unscoped `find` or `grep -r`. Don't edit page.jsonl files or lint. Leave no scratch files in the worktree; scratch goes in your session scratchpad.
