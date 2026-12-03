# CSS/theme step 5b: one of each kit/framework pair (card, cols, list rows, table, code)

Budget: $25. Model: Sonnet, effort high. Parent: mastermind-css-theme. Card: `css-and-theme-one-simple-system`.

Load the `minion` skill first, then the `css` skill.

## The ask

The owner approved the plan's phase 5: "the kit/framework pairs (card, cols, table, code), so only one of each survives". The plan is section 9 of the design site's proposal page: `C:/Code/lew42/design/public/results/css-theme/page.jsonl`, the part after the heading "9 · The kit against the framework, class by class". It says:

- **Table and code (about −12 lines):** the kit's rules in `public/framework/lew42/l42.css` restate the framework's `table` and `code` rules with kit colours. Since phase 4, `framework.css` reads the kit's colours through the bridge (`--line: var(--l42-panel-border)` and the rest). So the kit keeps only what differs: bottom rules only and no header fill for tables. Delete the rest.
- **Card, cols and list rows (about −21 lines):** these pairs do the same job with different code. The framework's `.card`, `.cols` and `.page-row` keep their names. The kit's version becomes their body, and the old body is deleted. The kit components (`L42Card`, `L42Cols` and the list rows) then use the framework class, so there are two names for nothing. If one pair really cannot merge without breaking pages, keep both, write down why in your report, and move on.

The row-by-row source: `public/framework/ai/sessions/2026/12/01/spawned/mastermind-css-theme/xref/xref.json` and its `report.md`.

## How

1. Take your own worktree (`take_worktree`). Never merge; the mastermind merges.
2. **Census first.** For each pair, count the readers of both sides: CSS selectors, JS class strings and the `L42*.js` components, in the monorepo and in `C:/Code/lew42/design/public`. Write the counts as a `log` line in this folder's `session.jsonl` (log tool).
3. **One pair per commit**, so each one can be reverted alone. Order: table and code, then card, cols and list rows.
4. **Look before and after.** Shoot about 8 pages that use each pair, at 1920×880 and 3440×1240, before and after. Pick monorepo pages that use `.cols`/`.card` (the census tells you which) and the design site's `/system/` pages. Put the shots in `shots/` here (it is gitignored). A change in look is fine where the plan wanted it (kit looks win). A broken layout is not.
5. **Lint gate:** `node public/framework/lew42/lint/lint.mjs <url> --widths 500,1000,1920,3440 --modes light,dark`. To test kit changes on the design site from your worktree, add `--framework <your worktree>/public/framework`; that is how phase 1 tested them. P0 must not rise against the same pages on live.
6. Update the docs your change makes stale, in the same commit: `public/framework/lew42/readme.md` (or the kit's doc) and the card/cols docs (`core/Page/card/doc/system.md`, `styles/layouts/cols/`).
7. Run the core tests for any class you touch (`L42Card.test.mjs` and so on, if they exist).

## Done when

- Each pair has one survivor, or a written reason it cannot have one yet.
- Lint P0 has not risen on the pages you shot.
- `report.md` in this folder: the conclusion first, a table (pair · survivor · lines cut · readers moved · commit), and the before/after shots linked. One `seen:` line per key page, naming the shot you opened.
- Everything is committed by exact path in your worktree. Tell the mastermind (your parent) the branch name.

## Never

- Never kill or restart the dev server, never drive the owner's tabs, never stash (diff instead), never push, and never `rm -rf` outside your worktree.
- Never hand-write JSONL; use the log tool.
- Never write the owner's name in a file.
