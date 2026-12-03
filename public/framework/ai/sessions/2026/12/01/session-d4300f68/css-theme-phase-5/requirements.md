# Brief: CSS and theme, phase 5: delete the duplicates

Budget: $20. Load the `minion` skill's never-list, then `css` and `color`. Effort high; open your own shots. Card: `css-and-theme-one-simple-system`. Parent: mastermind-css-theme (I review and merge).

**Context.** The approved plan is section 7 of the proposal at design.localhost/results/css-theme/ (`C:/Code/lew42/design/public/results/css-theme/page.jsonl`, the last `plan` line), row 5. Sections 9 and 10 of the same page name the kit/framework pairs and the duplicate-rule lint check. Phases 0–4 landed: the monorepo's old colour names now read the kit (`framework/lew42/l42.css`), `.app` wears `l42`, and the old lew42 theme is deleted. Phase 4's report: `../css-theme-phase-4/report.md`.

**Worktree:** `C:/Code/lew42/worktrees/qf-1` (branch `worktree/qf-1`, served at `http://127.0.0.1:63555`). I hold it, so don't take or return one. Commit there by exact path after each step.

## The ask (row 5), in this order, smallest first

Delete each duplicate **only once a grep shows 0 readers**. Where readers remain, rename them **by a node script with a dry run and a manifest** (old → new, per file), never by hand. Census at 16:55 (`git grep`, excluding `public/framework/ai`):

1. `ext/Figma/tokens.css`: 0 readers. Delete it, and fix any readme line that names it.
2. The alias ladders: `--prim` (6 readers), `--bg` (157), `--lighten-N` (16), `--darken-N` (32). Each reader is renamed to the kit or framework name it aliases. Read the definition to find which name that is, then delete the definition.
3. The `.bg-*` grounds (`bg-white`, `bg-gray`, `bg-prime`, `bg-dark`, about 74 uses in JS): they become `data-mode` or the kit surface the plan names. If one has no clean kit equivalent, say so and leave it, with the reason.
4. The themes.css twin, and the guide demo themes `paper.css` and `terminal.css` (replaced by `data-mode` on the guide demo).
5. The kit/framework pairs from section 9 (card, cols, list rows, table, code): only where one side has 0 readers after the steps above. Otherwise list the pair and its reader count in the report; don't force it.
6. The duplicate-rule lint check (section 10): add it only if it fits in the remaining budget, as its own commit with a fixture pair (bad/good), as in `lew42/lint/`.

Stop at the budget. A step not reached goes in the report with its reader count.

## Done when

- `node tools/imports-check.mjs` is clean.
- Lint, P0 at 1920, light and dark: after ≤ before on `/`, `/framework/`, `/framework/core/App/`, `/framework/core/Page/`, `/framework/library/`, `/framework/ui/`, and on every page whose files you touched. Command: `cd C:/Code/lew42/worktrees/qf-1 && MSYS_NO_PATHCONV=1 node public/framework/lew42/lint/lint.mjs <url> --widths 1920 --modes light,dark --out <scratch>`. Before = `http://monorepo.localhost`, after = `http://127.0.0.1:63555`. Watch for a 502 "before" (a page that never loaded reads as P0 0); rerun it.
- Viewport shots (1920×880 and 3440×1240), before and after, of `/framework/` and two pages you changed most. Open them yourself and write one `seen:` line each.
- The design site still reads the monorepo framework: lint its 12 pages with `--framework C:/Code/lew42/worktrees/qf-1/public/framework` against `http://127.0.0.1:3121`. P0 must stay 0.

## Deliverable

Commits in qf-1, one per step. Docs in the same commits: the readmes and `styles/doc/decisions.md` lines your deletions make stale. Then a `report.md` in this folder, one screen: what was deleted, each rename manifest (a file link), the lint table, the `seen:` lines, and the steps not reached with their counts. Put scratch output in your scratch dir, and only the manifests and the report here. Message mastermind-css-theme, then stop.

## Never

Never kill or restart a dev server, drive the owner's tabs, `git stash`, push, run `node server.js` or `npm start`, use unscoped `find` or `grep -r`, hand-write JSONL, or write the owner's name in files. Don't touch `lew42/l42.css` between its `tokens:begin`/`tokens:end` markers (generated from Figma). A stylesheet in `@layer site` that sets `padding` beats framework padding at any specificity, so set backgrounds there, never padding. Move or rename files with `node tools/move.mjs`, never a raw `mv`.
