# Fix the 16 pages that fail the merge smoke on the live site

Budget: $15. Load the `minion` skill first. Model: Sonnet, effort high.

**Why:** the css-theme phase-5 merge (worktree qf-1) is refused by `Server/merge.mjs`. Its smoke crawl fails 16 pages, and every one of them fails the same way on the live site (`compliance/dev`), checked 2026-12-02 with `node Server/smoke.mjs C:/Code/lew42/monorepo <paths> --base http://monorepo.localhost`. These are old breakages, not phase 5's. Fix their causes so they pass, as one merge of their own. The mastermind merges phase 5 after it.

## The failures

1. **14 legacy pages:** `/alex/styles/bem/`, `/edric/framework/app/`, `/edric/framework/view/`, `/edric/style/{buttons,colors,css,example,forms,layout,media,spacing,tailwind,typography,utilities}/`.
   - Error: `TypeError: Cannot read properties of undefined (reading 'el') at Page.activate (framework/core/Page/Page.class.js:545)`.
   - These pages `export default { link(){…}, render(){ div.c(…) } }`: a plain object whose `render()` builds DOM but returns nothing. `Page.activate` calls `this.render().el`.
   - Fix it in ONE place if you can: wherever a plain-object default export becomes a Page (find it first), or `Page.activate`. A legacy `render()` that returns nothing should have its built view captured as the page's view. Fall back to editing the 14 pages only if the one-place fix is unclean, and say why.
2. **`/michael/branding/`:** `TypeError: app.nav is not a function at Page.content (michael/branding/page.js:20)`. Replace it with the current API, or drop the call.
3. **`/framework/styles/layouts/`:** 10 layout errors, "text touching its box". The selectors involved are `h2`, `.pad.wash`, `.flex.v`, `.flex.gap.v-center.split.pad.wash`, `.wide.wash.pad.flex.v.gap` and `.ui-avatar`, at 0–2px from an edge. Give each box the padding it needs, using existing kit or framework classes. Never add a new CSS class.

## Done when

- `MSYS_NO_PATHCONV=1 node Server/smoke.mjs <your worktree> <all 16 paths>` shows no FAIL. Paste the summary lines into your task log.
- Lint P0 does not rise on those pages: `node public/framework/lew42/lint/lint.mjs <url> --widths 1000,1920`.
- The core Page test still passes (`core/Page/*.test.mjs`).
- Each page you fixed renders its content (look at one 1920 shot of an edric page and of `/framework/styles/layouts/`, and write one line on what you see).
- Any readme or doc your change makes stale is updated in the same commit.

## Rules

- Take your own worktree (`take_worktree`). Commit by exact path. Do NOT merge; the mastermind merges.
- Never kill or restart the dev server, never drive the owner's tabs, never stash (diff instead), never push, never hand-write JSONL (use the log tool), never write the owner's name.
- Findings go in this folder's `task.jsonl` as log lines, not a findings file. Finish with one-screen `report.md` here: what broke, the fix (`path:line`), the smoke and lint numbers, and your worktree and branch.
