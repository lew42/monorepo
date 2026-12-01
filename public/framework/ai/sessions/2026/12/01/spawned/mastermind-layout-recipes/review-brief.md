Budget: $4. Load the `review` skill first. You are a fresh reviewer: you have not seen how this was built.

## The original request (the owner's goal, Dec 1)

"A minimal set of components that always work really well together, so we never again have 'why is this layout so broken?'" Agents keep inventing layouts and getting them wrong; give them known-good patterns to copy.

The job: **design.localhost/system/recipes/**, a cookbook of 8–10 layout recipes (hero + CTA, 3-up card grid, article 65ch + aside, sign-in form, settings in panels, app shell, dashboard with stats/table/card, 50/50 split, avatar/cutout callout, mobile screen). For each: render it live as L42 parts in page.jsonl; show the exact copyable page.jsonl line (L42 parts and options only, no custom CSS); lint at 500/1000/1920/3440 light and dark with P0 0 and a badge; one line on when to use it; link the Figma twin where one exists. When a recipe needs something the components can't do: a small opt-in option on the component, with a test. Never page CSS.

## What was built

- The one source: design repo `tools/recipes.mjs` (`pages`, `lint`, `index`). It writes `public/system/recipes/<id>/page.jsonl` (line 2 is the recipe), the cookbook `public/system/recipes/page.jsonl`, and `public/system/recipes/lint.json`.
- Component and lint changes: monorepo worktree `C:/Code/lew42/worktrees/qf-1`, commit `22df0f9a3a` (`git -C C:/Code/lew42/worktrees/qf-1 show 22df0f9a3a`). Its message lists each change and why.
- Docs: design `docs/ui-kit/LAYOUT-LAW.md` ("Start from a recipe", law 3), design `README.md`, starter `README.md`, monorepo `public/framework/lew42/readme.md` and `lint/readme.md` (in the worktree).
- /system/ got a nav card row first (id `system-pages`) with a Recipes card.

## How to look

design.localhost serves the monorepo MAIN tree's framework, and the fixes are still on the worktree branch. So shoot with the worktree's framework: the screenshots already taken by the linter are in `%TEMP%/l42-recipes/<id>/*.png` (full page, magenta outlines = findings), with four-width contact sheets at `%TEMP%/l42-recipes/sheet-<id>.png`. To re-lint one recipe yourself: `node C:/Code/lew42/design/tools/recipes.mjs lint <id> --framework C:/Code/lew42/worktrees/qf-1/public`.

## What to answer (one screen, in your task log as `log` lines, then a short reply)

1. Does each recipe look right at 500 and 1920 (a broken-looking layout the lint missed is the most valuable finding)? Name the recipe, the width and what is wrong.
2. Is each copyable line really minimal and built only from L42 parts and options?
3. Is any component change risky for the existing /system/ pages (Index 1, 2, 3, components, cutouts)? The cover card's `overflow: clip` and the navbar links' `flex-basis: 0` are the two most likely.
4. Pass, or the fixes, ranked. Suggest the simplest fix; don't edit files.

Never kill or restart the dev server, never drive the owner's tabs, never `git stash`.
