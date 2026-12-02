# Brief: the home page's door previews after phase 1

Budget: $5. Load the `minion` skill first, then `css`. UI work: effort high, and look at your own shots.

## The problem

Phase 1 of the CSS theme work (branch `task/css-theme-phases`, monorepo worktree `C:/Code/lew42/worktrees/qf-4`) replaced the kit's Scale modes with one container-unit scale in `public/framework/lew42/l42.css`. On the design home page (`http://design.localhost/`), the six "door" cards changed:

- **Before** (live, `shots/before-home-1920x880.png` in `../../minion-css-phase-1/shots/`): each card's preview strip (a `cols` of images at the top of the card) runs edge to edge across the card, and the titles and buttons are compact.
- **After** (the branch, `after-home-1920x880.png`, same folder): the strip sits inset, about 400 of 557px wide, with white gutters on both sides. Titles and buttons are larger, so the cards are taller and the second row is cut at the fold.

The cards are built from the "doors" content line of `C:/Code/lew42/worktrees/design-css-theme/public/page.jsonl`, roughly: `{"is":"card","class":"nav-card","title":…,"children":[{"is":"cols","n":6,"floor":"5em","gap":"0","fit":false,"children":[images…]}],"buttons":[…]}`, inside a part whose data had `"scale":"mobile"` (that key now does nothing). Compare l42.css before and after with `git -C C:/Code/lew42/worktrees/qf-4 diff ba7bff2053 HEAD -- public/framework/lew42/l42.css`.

## Do

1. Find the cause and say it in one sentence. It is most likely one of these: a width or bleed that reads a size the card's Scale mode used to set (an `em` floor, `--l42-size-*`, `--l42-measure`), or the bleed's negative margin no longer matching the card's padding.
2. Fix it so after matches before at 1920 and 3440: the preview strip bleeds to the card edges again, and the cards are about as tall as before. Fix it in the kit (l42.css, in or above the `.l42-section` rule, or the card/cols rules if the cause is there) when every card with a top preview would break the same way; otherwise use a page-scoped rule in the design worktree's `public/styles.css` (selector starting `.nav-card`, tokens only). Say which you chose and why.
3. Check /system/recipes/ too (same before/after pair names, `*-recipes-*`): it should not change.

## Check

- Shots on the branch: `node C:/Code/lew42/worktrees/qf-4/public/framework/lew42/lint/lint.mjs <url> --widths 1920,3440 --modes light --framework C:/Code/lew42/worktrees/qf-4/public/framework --site C:/Code/lew42/worktrees/design-css-theme/public` writes a viewport shot per width to `qf-4/public/framework/ai/local/lint-out/`. Copy the home and recipes ones into this folder as `after-fix-home-1920.png` etc. Open each one yourself next to its "before" and write one honest line per pair.
- Lint `/`, `/system/` and `/system/recipes/` at 500,1000,1920,3440, light and dark: P0 must be 0.
- `node --test C:/Code/lew42/worktrees/qf-4/public/framework/lew42/` passes.

## Deliverable

A commit on the branch you edited (by exact path), `log` lines in this folder's task log with the cause, the fix and the shot lines, and end your turn with one line.

## Never

Never kill or restart the dev server. Never drive the owner's tabs. Never `git stash`. Never push. Don't edit page.jsonl files, L42*.js, or lint. Leave no scratch files in either worktree.
