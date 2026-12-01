# Phase 2: the framework's internal imports become relative

Budget: $12. Load the `minion` skill first. This is step 1 of `public/framework/doc/distribution.md` ("Long term", item 1), approved by the owner by voice. Phase 1 (`tools/imports-check.mjs`, `tools/move.mjs`, `tools/readme.md`) is merged on `compliance/dev`; read `tools/readme.md` first and reuse `ImportsCheck`'s lexer (`ImportsCheck.js_specs`, `css_specs`) to find every specifier and its exact position. Do not write a second parser.

Never kill or restart the dev server, never drive the owner's tabs, never `git stash`. Do not merge; report to `mastermind-move-imports`.

## What changes

**Scope:** every `.js`, `.mjs` and `.css` under `public/framework/`, except:
- `page.js` files (doc and site pages are consumers: they keep `/framework/...` and `/app.js`);
- dated history (`public/framework/ai/sessions/YYYY/…`, `public/framework/ai/YYYY…`; `ImportsCheck.HISTORY`), `node_modules`, `*.patch`, anything under a `scratch/` or `shots/` folder.

**Rewrites (all specifier positions the lexer finds: static/dynamic imports, `export … from`, `new URL(…, import.meta.url)`, CSS `@import`/`url()`):**
1. `/framework/<path>` → the relative path from the importing file (`../View/View.js`; always starts with `./` or `../`). Keep any `?query`/`#hash`.
2. `/app.js` → the real module, per imported name, from the re-exports in `public/app.js` (`export * from "./framework/core/App/App.js"` and the named `export { … } from …` lines). One `/app.js` import may split into two or three import lines when its names come from different modules. A side-effect-only `import "/app.js"` and a default/`app` import (`import app, {…} from "/app.js"`, e.g. `core/new/1/site/a11y/ui.js:1`) cannot be pointed elsewhere: leave them, and list each in the report as a hand-fix case (fix it by hand only if obviously safe).
3. **Root-path stylesheets in library code** (`View.stylesheet("/framework/…css")`, `App.stylesheet("/framework/…")`, distribution.md counts 6; known: `core/Page/ext/Inbox/Rail.js:6`, `ext/tabs/switcher.js:9`): → `View.stylesheet(new URL("<relative>", import.meta.url).href)` (check what `stylesheet()` accepts first: `core/View/doc/method/stylesheet.md`). Find the rest with the lexer: a string literal starting `/framework/` and ending `.css` passed to a `stylesheet(` call. Other `/framework/` strings (hrefs, labels, docs links like `core/Layout/layouts.js:99`) are NOT imports: leave them.

## How

- One script, `tools/relative-imports.mjs [--dry-run]`, kept in `tools/` as the record of the change (and for a project copying the framework later). `--dry-run` prints every planned edit (`file:line  old → new`) and the counts; apply writes a manifest `Server/moves/<date>-relative-imports.json` (every file, line, old, new) BEFORE writing files.
- Run the dry run, read a sample, then apply in your worktree.
- `node tools/imports-check.mjs public` must show no NEW broken imports versus its own run in your worktree BEFORE the change (counts differ per checkout: 69 in a worktree, 57 in the main tree, because of gitignored files); fix anything the change broke. Report the before/after counts.
- Run all core tests: `node public/framework/core/Test/TestRunner.mjs` (compare against `compliance/dev` for any failure: a failure that already fails on dev is not yours; say which).
- **Headless load checks** (Playwright, headless, `file:///C:/…` import paths for playwright from the repo's `node_modules`; your worktree's server URL is in your prompt): load each page, wait for it to settle, record console errors and failed requests (any same-origin 404 is a fail). Pages: on your worktree server `/`, `/framework/`, `/framework/core/`, `/framework/ext/`, `/framework/ui/`, `/framework/core/Page/`, `/framework/ai/`, `/framework/ai/sessions/`, `/live/`. On **design.localhost** (`http://design.localhost/`, `/system/`, every sub-page linked from `/system/`, `/sofia/`): design.localhost serves `/framework/` from the MAIN checkout, not your worktree, so check it after the merge instead; list the URLs you would check in your report and the mastermind will run them post-merge. Compare each against `compliance/dev` (the main server, `http://monorepo.localhost/`) so an error that already exists there is not counted as yours. Save the raw results as `load-check.json` beside this brief (in your worktree).
- **One commit** for the conversion (the script, the manifest and the converted files), so it reverts in one step. Docs in a second commit is fine, or the same.

## Docs (same branch)

- `public/framework/doc/distribution.md`: mark step 1 done (date, the script, the counts), and the line in "Short term" that says no relative change is needed yet.
- `public/framework/readme.md`: the import rule. Inside the framework, import with relative paths; pages (consumers) import `/framework/...` and `/app.js`. Put it in Rules (the "Traps" bullet or its own short bullet), and fix the "Watch out" line about `core/` vs `core/new/` if it is now stale.
- `tools/readme.md`: a section for `relative-imports.mjs`.

## Report (one screen)

Files changed and import lines rewritten (by kind: `/framework`, `/app.js`, stylesheets), checker before/after, core test pass/fail (and which fail on dev too), load-check results, every hand-fix case, the commit sha, and the design.localhost URL list.
