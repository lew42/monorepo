# Brief: phase 2, the design site wears no theme

Budget: $12. Load the `minion` skill first, then `css` and `page`. UI work: effort high, and look at your own shots.

Card: `css-and-theme-one-simple-system`. Parent task: `../` (css-theme-phases). The plan: design.localhost/results/css-theme/. Read `public/framework/styles/doc/sizing.md` and `public/framework/lew42/readme.md` first.

## The ask

The owner: "the framework must look good with no theme." Today the design site (`C:/Code/lew42/design`, design.localhost) wears the monorepo's `lew42` theme in two ways, both in `C:/Code/lew42/design/public/app.js`:

- `config(){ lew42(this); }` (line 22) loads two fonts (`public/framework/styles/layers/theme/lew42/lew42.js`: Montserrat and Material Icons) and the theme stylesheet `lew42.css`.
- `div.c("app theme-lew42", …)` (line 26) turns that stylesheet on (it is scoped to `.theme-lew42`: heading sizes, buttons and more).

Take both off. What the site still needs comes from the framework (`framework.css`) or the kit (`lew42/l42.css`, `lew42/L42*.js`), never from a theme.

## Do

1. **Before.** Lint and shoot the design pages: `/`, `/system/`, `/system/recipes/`, `/system/components/`, `/system/tokens/`, `/layout/padding/`, `/results/css-theme/`, `/models/`, `/three/`, `/results/sofia-concepts/`, `/system/lint/`, at 500,1000,1920,3440, light and dark. Keep the shots as `before-*` in `shots/` here, including 1920x880 and 3440x1240 top shots of the last four (mastermind-design asked for them). `/system/recipes/` and `/system/lint/` are generated (`tools/recipes.mjs`, `tools/lint-page.mjs`): change the generator, never their page.jsonl.
2. **The kit loads its own fonts.** `l42.css:125` sets `font-family: Montserrat, …`, and its code style asks for "JetBrains Mono", but nothing in the kit loads either font. Make the kit load what it names, once, when a kit scope is made (look at `L42Scope.js`/`L42Part.js`, and at `Font.load` as `App.font` uses it in `core/App/App.js:74`). Material Icons: check whether any kit or design page uses it (`git grep`). Load it from the kit only if the kit uses it; otherwise leave it out.
3. **The design app drops the theme.** In the design worktree (below): remove the `lew42` import, the `config` line, and the `theme-lew42` class.
4. **After.** Lint and shoot the same pages with the new code. Open every pair yourself and write one line per pair in your log. What changes and is wrong (unstyled headings or buttons outside the kit, wrong font, broken site bar or title pill) gets fixed in the framework (a default the framework should have) or in the kit (a kit part that leaned on the theme). Never fix it by re-adding theme rules to the design site. If a fix belongs in `framework.css`, lint the monorepo's `/framework/` and `/framework/core/Page/` before and after too: the monorepo still wears the theme and must not change.
5. The framework already has a default primary colour (`--prime`, `framework.css:59`). Confirm in one log line that the kit and the design pages show it with no theme.

## Where

- Monorepo worktree: `C:/Code/lew42/worktrees/qf-3` (branch `worktree/qf-3`). Kit and framework edits go here.
- Design worktree: `C:/Code/lew42/design-worktrees/css-phase-2` (moved from `worktrees/design-css-phase-2` at 22:45: Servex's residue sweep moves any non-monorepo folder under `worktrees/` aside) (branch `task/css-phase-2` of the design repo). `app.js` goes here.
- Lint the pair together: `node C:/Code/lew42/worktrees/qf-3/public/framework/lew42/lint/lint.mjs http://design.localhost<path> --widths 500,1000,1920,3440 --modes light,dark --framework C:/Code/lew42/worktrees/qf-3/public/framework --site C:/Code/lew42/design-worktrees/css-phase-2/public`. Shots land in `qf-3/public/framework/ai/local/lint-out/`; copy the ones you judge into this folder's `shots/`.

## Check

- No new P0 on any page against "before".
- `node C:/Code/lew42/worktrees/qf-3/public/framework/lew42/L42.test.mjs http://127.0.0.1:58726` passes.
- `MSYS_NO_PATHCONV=1 node Server/merge.mjs C:/Code/lew42/worktrees/qf-3 --gate-only` passes (run from `C:/Code/lew42/monorepo`).

## Deliverable

Commits on both branches by exact path, one per working step. Update `lew42/readme.md` (the kit loads its fonts) and the theme's readme (`styles/layers/theme/lew42/readme.md`: the design site no longer wears it) in the same commits. A one-screen `report.md` here: what changed, the pairs you judged, what you left. Log as you go. End your turn with one line. Do not merge; the mastermind merges.

## Never

Never kill or restart the dev server. Never drive the owner's tabs. Never `git stash`. Never push. Never `node server.js` or `npm start`. No unscoped `find` or `grep -r`. Don't edit page.jsonl files or lint. Don't touch the design repo's main tree (`C:/Code/lew42/design`): other helpers work there. Leave no scratch files in either worktree; scratch goes in your session scratchpad.
