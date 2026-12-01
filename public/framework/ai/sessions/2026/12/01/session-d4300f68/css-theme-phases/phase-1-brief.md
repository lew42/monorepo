# Brief: CSS one system, phases 0 and 1 (kit modes and the container-unit scale)

Budget: $15. Load the `minion` skill first, then the `css` skill.

The owner approved this plan. The proposal, which you build from, is **design.localhost/results/css-theme/**, file `C:/Code/lew42/design/public/results/css-theme/page.jsonl`. Read its sections 3 (modes), 8 (sizing), 10 (class ladder), 11 (child themes) and the plan table (section 7). Where this brief and the page differ, this brief wins.

## Where you work

- **Monorepo:** `C:/Code/lew42/worktrees/qf-4`, branch `task/css-theme-phases`.
- **Design:** `C:/Code/lew42/worktrees/design-css-theme`, branch `task/css-theme-phases`. Its `public/framework` is a junction to qf-4's framework.
- **Fence:** you may edit only the files below.
  - In the monorepo: `public/framework/lew42/l42.css`, from the top through the `.l42-section` rule (mastermind-design owns the component rules below it); `public/framework/lew42/L42View.js`, `L42Screen.js`, `L42Sidebar.js` (only for `scale`); `public/framework/lew42/lint/*`; `public/framework/lew42/readme.md` and `doc/`.
  - In the design repo: `tools/tokens-gen.mjs`, `tools/tokens-diff.mjs`, `public/system/tokens/*` and the `data-scale` / `scale:` uses in design pages.
- **Commit** after each working step, by exact path, on these branches. I merge.

## Steps

0. **Lint can test a design worktree.** `lint.mjs` already has `--framework <dir>`, which routes `/framework/**` to a folder (`lint/L42Lint.mjs:35`). Add `--site <dir>`: it routes any other same-origin path to `<dir>/<path>` when that file exists, and falls through to the network otherwise. Add one test to `L42Lint.test.mjs`. Every check below runs with the following, against the live `http://design.localhost/<page>`:

   ```
   node <qf-4>/public/framework/lew42/lint/lint.mjs <url> --framework C:/Code/lew42/worktrees/qf-4/public/framework --site C:/Code/lew42/worktrees/design-css-theme/public
   ```

1. **Phase 0: freeze.** In `lew42/readme.md`, add a short "Class ladder" section, copied from proposal section 10 (the ladder only, plus "where page-specific CSS is fine"). Add one line: "No new token, colour, surface class or `data-scale` outside the kit."

2. **Colour tokens: one block.** Change the generator (`design/public/system/tokens/TokenSync.js`, run by `tools/tokens-gen.mjs`) so the token block is:
   - `:where(.l42, .l42 [data-mode]) { --l42-x: light-dark(<light>, <dark>); … }`, one line per colour token. A mode-invariant token (prime, dark, error…) stays a plain value.
   - Outside the markers, hand-written:
     - `[data-mode="light"]` and `[data-mode="dark"]` set only `color-scheme`. Keep `color: var(--l42-text)` on them.
     - A `[data-mode="primary"]` block: `color-scheme: light`, `--l42-section-fill: var(--l42-prime)`, `--l42-text: var(--l42-on-prime)`, `--l42-muted` and `--l42-link: var(--l42-on-prime)`.
   - Keep `.l42` as the root class. Do not move tokens to `:root`; the design site's `.app` carries `.l42`. Check that with `grep`.
   - Update `TokenSync.test.mjs` and `tokens-diff.mjs`, so the diff page (`design.localhost/system/tokens/`) compares light-dark pairs, and no drift shows after `tokens-gen --apply`.

3. **The scale: one block in container units.** Delete the five Scale-mode blocks (the default, mobile and desktop blocks, and the two `@media` "auto" blocks). TokenSync stops emitting the Scale collection; the diff page lists Scale as "web: container units, see l42.css", not as drift. Hand-write, outside the markers:

   ```css
   :where(.l42, .l42 *) {
     --l42-s:   clamp(var(--l42-s-min, .875rem), .75rem + .4cqi, var(--l42-s-max, 1.25rem));
     --l42-pad: clamp(var(--l42-pad-min, 1.5rem), 4cqi, var(--l42-pad-max, 5rem));
     --l42-gap: clamp(var(--l42-gap-min, 1rem), 2.5cqi, var(--l42-gap-max, 3.75rem));
     --l42-size-0-5: calc(var(--l42-s) * .5);  /* …0-75, 1, 1-5, 2, 3, 4 the same way */
     --l42-h1: calc(var(--l42-s) * 3); --l42-h2: calc(var(--l42-s) * 2); --l42-h3: calc(var(--l42-s) * 1.5); --l42-small: calc(var(--l42-s) * .75);
     --l42-text-gap: var(--l42-s);
   }
   .l42 .l42-section, .l42 .l42-cols > * { container-type: inline-size; }
   ```

   - Find every reader of `--l42-col-min` and make it a fixed `20rem` unless a reader needs otherwise. Say what you chose in the log.
   - Keep `--l42-h4` (`calc(var(--l42-s) * .875)`).
   - ⚠ `container-type` traps `position: fixed` descendants. Grep the kit and design pages for a fixed or sticky element inside an `.l42-section` or a column, and list them in the log. Don't fix the components (they are mastermind-design's); tell me.

4. **Remove `scale`:**
   - `L42View.js`: drop the `scale` option and `fit()` (lines about 9–63), and fix its doc comment.
   - `L42Screen.js` and `L42Sidebar.js`: drop their `data-scale` uses.
   - Every `data-scale` and `scale:` in design pages: `git -C C:/Code/lew42/design grep -n "data-scale\|scale: *\"\|\"scale\""`. The home page and `/system/` use `"mobile"`; delete the option. Commit per file.

5. **Lint rules,** in `lint/LintChecks.js`, each with one test:
   - (a) any `[data-scale]` element: P0;
   - (b) a box with more than 3 translucent darken layers stacked on one opaque surface: P0. Count ancestors whose computed background is `rgba(0,0,0,a<1)` up to the first opaque one.

6. **Prove it.** Lint with the command in step 0 at `--widths 500,1000,1920,3440 --modes light,dark` on:
   - `/`
   - `/system/`
   - `/system/tokens/`
   - `/results/css-theme/`
   - two more `/system/*` pages of your choice.

   P0 must be 0. Shoot `/system/` at 1000 and 1920, before (live, no flags) and after, into this task folder as `shots/`. Log the computed `--l42-pad` and `--l42-s` of one full-width section at 500/1000/1920/3440; they should match the table in proposal section 8. Run `node --test public/framework/lew42/` in qf-4.

## Deliverable

- Commits on both branches.
- `task.jsonl` log lines: what changed, the lint totals, the measured table, the fixed-element list.
- A one-screen `report.md` in this folder. End your turn with one line naming it.

## Never

- Never kill or restart the dev server.
- Never drive the owner's tabs.
- Never `git stash`.
- Never push.
- Never edit outside the fence.
- Update `lew42/readme.md` (and `doc/`) where your change makes it wrong, in the same commit.
