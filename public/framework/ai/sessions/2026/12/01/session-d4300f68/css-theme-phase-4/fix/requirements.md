# Brief: phase 4 regressions, measured

Budget: $10. Load `css` and `color`. Effort high; open your own shots. Card: `css-and-theme-one-simple-system`. Parent: mastermind-css-theme, which reviews and merges.

**Context.** Phase 4 (`../report.md`) pointed framework.css's old colour names at the kit (`lew42/l42.css`), put `l42` on `.app` and deleted the old theme. It is in worktree `C:/Code/lew42/worktrees/qf-1` (branch `worktree/qf-1`, served at `http://127.0.0.1:52997`), not merged. The live site `http://monorepo.localhost` is the before state. Lint now emulates the OS dark preference on `--modes dark` (commit `d7c19f4cdb`); the earlier phase-4 lint never really ran dark.

**The A/B lint is in this folder** (`*.json`: `monorepo-localhost-*` = before, `127-0-0-1-52997-*` = after, 1920, light and dark). Three regressions to fix, nothing else:

1. **Syntax-highlight contrast in light mode, inside dark preview cards.** `/framework/core/App/` gains 20 P0s (`contrast span.hljs-*`) and `/framework/core/Page/` 5 more. The `.page-preview.page-surface-dark` cards (`core/Page/Page.css`) hold code whose highlight palette reads the page's light scheme on a dark card. Probable fix: the dark surface also says `color-scheme: dark` (or `data-mode="dark"`) so the kit tokens and the hljs palette resolve dark inside it. Prove it with the hljs P0 count back to the before value.
2. **`/framework/ui/` in dark: 0 → 16 P0** (`ui-badge` text-edge, `ui-decision-because`/`-why` bg-no-pad and clip, `datagrid-head-cell` and `ui-menu` overflow, plus sidebar/drawer/dictate overflow). First check which of these are real by A/B on the same widths (the sidebar/drawer/dictate overflows also appear in light before, so they may be flaky); fix the real ones at their cause (most likely a token that is now translucent or now differs in dark).
3. **118 new `raw-color` P1s** on `/framework/` (`div.page-preview.page-surface-dark`, its links, icons, titles): from the phase-4 rule `.page-preview.page-surface-dark { background: var(--dark-bg) }` in `core/Page/Page.css`. Use a kit or framework token the lint accepts, so the count returns to the before value.

**Done when**, per page, for `/`, `/framework/`, `/framework/core/App/`, `/framework/core/Page/`, `/framework/library/` and `/framework/ui/`, at 1920 in light and dark: after P0 ≤ before P0, with the same lint command. Show the two numbers per page in your report. Then open the 1920 dark and light shots of `/framework/core/App/` and `/framework/ui/` yourself, and write one `seen:` line each.

**Command:** `cd C:/Code/lew42/worktrees/qf-1 && MSYS_NO_PATHCONV=1 node public/framework/lew42/lint/lint.mjs <url> --widths 1920 --modes light,dark --out <scratch dir>`.

**Deliverable:** commits in qf-1 by exact path, one per fix; a short `report.md` in this folder (the per-page table, what each fix was, the seen lines). Then message mastermind-css-theme and stop.

**Never:** kill or restart a dev server, drive the owner's tabs, `git stash`, push, run `node server.js` or `npm start`, unscoped `find` or `grep -r`, hand-written JSONL, or the owner's name in files. Don't touch `lew42/l42.css` between its `tokens:begin`/`tokens:end` markers (generated from Figma).
