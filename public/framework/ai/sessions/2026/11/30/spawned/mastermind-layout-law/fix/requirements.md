# Lint every /system/ page, fix the L42 components, publish /system/lint/

Budget: $25. Model: Sonnet. Load the `minion` skill first, then `code` and `layout`.

## Why

The owner's #1 problem: agents' web layouts come back broken (padding on the wrong box, text riding an edge, wrong background, raw numbers). The fix is a law plus a machine.

- **The law:** `C:/Code/lew42/design/docs/ui-kit/LAYOUT-LAW.md`. Read it whole; it is one screen.
- **The machine:** `l42-lint` at monorepo `public/framework/lew42/lint/`. Read its readme; run `node public/framework/lew42/lint/lint.mjs <url> --widths 1000 --modes light` (no url prints the usage). On /system/components/ at 1000 light it finds 11 P0, 1 P1 (hand-checked real).
- **Owner's words:** [../session.jsonl](../session.jsonl) line 1.

**Goal: zero P0 on every design-system page.**

## Pages

The 7 pages of the design repo's site: `http://design.localhost/system/`, `/system/components/`, `/system/layouts/`, `/system/tokens/`, `/system/rules/`, `/system/cutouts/`, `/system/parity/`. Widths 500, 1000, 1920, 3440; light and dark (56 runs). Also lint `/system/index-1/` and `/system/index-2/` if they exist when you run (another agent, mastermind-index-twins, is building them now); list the pages in one array at the top of the runner.

## Steps

1. **Before.** A runner in the design repo, `tools/system-lint.mjs` (pattern: `tools/system-shots.mjs`), that lints all 7 pages at 4 widths × 2 modes with `L42Lint.run` and writes `public/system/lint/<run>/` (`before/`, then `after/`): one json + one outlined png per page × width × mode, and `public/system/lint/<run>/summary.json` = `[{page, width, mode, P0, P1, by_check:{…}, shot}]`. Run it as `before`. Commit.
2. **Triage.** Group the P0s by cause. LOOK at the outlined shots (Read the pngs) for at least 6 of them, and decide for each cause: a real component bug, a page-data mistake, or a lint false positive. A false positive is fixed in the lint (`LintChecks.js`), with the reason in a comment, not by silencing a page. Log the grouping as one `log` line per cause in your task.jsonl.
3. **Fix the component, not the page** (law text, "Fix the component"). Component code is monorepo `public/framework/lew42/` (`L42*.js`, `l42.css`). Work in a monorepo worktree (`take_worktree`). Lint your worktree's components against the live design pages with `--framework <worktree>/public/framework` before merge. ⚠ **Collision:** mastermind-index-twins has a minion editing `public/framework/lew42/*.js` and `l42.css` in the MAIN tree right now. Before you merge, merge `compliance/dev` into your worktree and resolve by keeping both changes; tell mastermind-index-twins (`send_to_agent`) one line naming the files you changed. Known already, fix these too:
   - White text on the orange prime button is 2.59:1 (law 6 needs 4.5:1; components page, Primary/Continue/Subscribe/Short/New). Fix the token pair (`--l42-prime` / `--l42-on-color`) in l42.css, in light and dark; pick the smallest change that passes (a darker prime, or dark on-color text), say which in your report, and check the Figma parity page still reads.
   - `L42View.text` shows a markdown link raw: `[Lint](/system/lint/)` renders as those characters (the /system/rules/ and /system/cutouts/ sections). Render `[label](url)` as a link and `` `code` `` as code; nothing else.
   - A card's body children (two text strings) are spaced by `gap`, not `text-gap` (law 12): consecutive text children of a card are one text stack. Look at /system/rules/ top section at 1920 to see it.
   Only fix page data (a page.jsonl line in the design repo) when the page itself asked for the wrong thing.
4. **After.** Merge the worktree (`MSYS_NO_PATHCONV=1 node Server/merge.mjs <worktree>`; the main tree's framework is what design.localhost serves), then run `tools/system-lint.mjs after`.
5. **Publish /system/lint/** in the design repo: `public/system/lint/page.js` (+ `page.jsonl` for the header lines, like the other /system/ pages, which use `Page.Jsonl.load` and L42 parts; read `public/system/rules/page.js` and `public/system/parity/`). It reads `after/summary.json` and `before/summary.json` at load and shows, with L42 components: one row per page with its P0/P1 before → after at each width (light and dark), each cell linking its outlined shot; then the list of remaining findings (law, check, message). Re-running the runner updates the page on reload with no code change. The page itself must pass the lint (lint it). Add `/system/lint/` to the design site's nav/index the way the other pages are listed, and to `public/system/figma-map.json` only if pages are listed there.
6. **Docs, same commits:** `lint/readme.md` (monorepo) gets the thresholds you tuned; the design README "What is where" or `docs/README.md` gets one line for `tools/system-lint.mjs` and /system/lint/.

## Done =

- [ ] Every page at every width and mode: P0 = 0, or each remaining P0 named in your report with why it can't be fixed in a component (a fence, a missing token) and a proposed fix.
- [ ] Screenshots of /system/lint/ at 1000 and 1920, looked at.
- [ ] Commits: design repo (pull `--ff-only` before committing; push when done: `git push`), monorepo merge commit.
- [ ] Report back (one screen): P0/P1 totals before → after, the causes and what fixed each, the commits, what is left.

## Never

Kill or restart a server; drive the owner's tabs; `git stash`; edit Figma; edit `LAYOUT-LAW.md` (propose a change in your report instead). Other agents work in the design repo: commit by exact path only, never `git add -A`.
