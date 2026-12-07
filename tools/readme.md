# tools/: move files without breaking imports, and find imports that are already broken

Command-line tools for agents: move files, find broken imports, and keep the framework's imports relative. They read the real tree, never memory, and run in about a second on a folder (the whole-repo move scan takes about 11 s).

## Move or rename: `node tools/move.mjs <from> <to>`

Moves a file or folder with `git mv` and fixes every path that pointed at it, then checks the imports before and after.

```
node tools/move.mjs --dry-run /framework/ui/old /framework/ui/new   # shows every edit, writes nothing
node tools/move.mjs /framework/ui/old /framework/ui/new             # does it
node tools/move.mjs --undo Server/moves/2026-11-30-old-to-ui-new.json
```

- `<from>` and `<to>` are repo paths (`public/framework/ui/old`) or site urls (`/framework/ui/old`). In git-bash put `MSYS_NO_PATHCONV=1` in front of a url, or the shell rewrites the leading `/`.
- It keeps each import's style: an absolute `"/framework/…"` stays absolute, a relative `"../x.js"` stays relative and is re-aimed. Imports inside the moved files that point outside them are re-aimed too. CSS `url()`, markdown links, and `"class"` urls in `.jsonl` follow.
- In `files.jsonl` and `page.jsonl` every string VALUE that names the moved item is rewritten (`{"file":"nest/page.js"}`, a repo path, a site url), never a key. Dated session history is left alone.
- It prints `imports before: N broken` and `imports after: M broken`, names anything newly broken, and exits 1 when the move breaks any import that worked before.
- The manifest of every old to new path and every edit is `Server/moves/<date>-<slug>.json`; `--undo` replays it backwards.
- Known limit: a parent folder's `files.jsonl` lists only its direct children, so after moving `nest/` into `more/nest/` its old entry reads `"more/nest/"` instead of `"more/"`. Nothing breaks and nothing needs doing: the dev server's file census appends the right entry the next time it scans that folder.
- "New broken" means a broken import whose file and resolved target were not broken before the move (moved files mapped to their new path), not a match on the import text.

## Find broken imports: `node tools/imports-check.mjs [root] [--site public] [--json] [--all]`

Scans every `.js`, `.mjs` and `.css` under `root` (default `public/framework`) for `import … from`, `export … from`, bare `import "x"`, `import("x")`, `new URL("x", import.meta.url)`, CSS `@import` and `url()`, and says which point at nothing.

```
node tools/imports-check.mjs                 # public/framework
node tools/imports-check.mjs public          # the whole site
```

- A site-absolute `/x.js` resolves to `<site>/x.js`; a relative one resolves from the file. A bare package name (`express`, `node:fs`) is skipped.
- Case matters: `../foo.js` for a real `Foo.js` is reported with the real name (it works on Windows and breaks on a Linux host).
- Comments, strings that only look like imports, and `data:`/`http:` urls are not counted. Dated session history (`framework/ai/sessions/YYYY`, `framework/ai/YYYY`) is skipped unless `--all`.
- Output is `file:line  spec  (→ resolved path; why)` and a last line `N broken of M imports in K files`. `--json` prints `{scanned, imports, broken}`. Exit 1 when anything is broken.
- The first run on this repo is in [checker-run.txt](../public/framework/ai/sessions/2026/11/30/spawned/mastermind-move-imports/checker-run.txt): 69 broken under `public/framework`, 74 under `public`. Most are generated or gitignored data, deliberate test fixtures, and retired or sandbox code. Three were live and are fixed (2026-11-30): `framework/dev/DevBar/says.js:25` now imports the composer under its new name `ai/v/3/Composer.js`, and the two `/imagine/design/` pages import their study classes and stylesheets from where the files now live (`/web/nav/doc/study/lab.js`, `/framework/styles/system/studies/color/sections/`).

## Make the framework location-independent: `node tools/relative-imports.mjs [--dry-run]`

Inside `public/framework/`, rewrites every `/framework/…` and `/app.js` import to a relative one (step 1 of [doc/distribution.md](../public/framework/doc/distribution.md), run 2026-11-30). It uses ImportsCheck's lexer to find each specifier and its exact position; there is no second parser. Run it again at any time: it finds any literal `/framework/…` or `/app.js` import that slipped back and does nothing when the tree is clean. It cannot see an import whose path is built at runtime (`import("/framework/x/" + name + ".js")`); `git grep -n 'import(.?[`"]/framework/' -- public/framework ':!**/page.js' ':!*.mjs'` finds those.

```
node tools/relative-imports.mjs --dry-run    # prints file:line  old -> new for every edit and the counts, writes nothing
node tools/relative-imports.mjs              # writes Server/moves/<date>-relative-imports.json FIRST, then the files
```

- `/framework/a/b.js?x#y` becomes `../a/b.js?x#y` (always starts with `./` or `../`; the query and hash stay). It covers static and dynamic imports, `export … from`, `new URL(…, import.meta.url)`, and CSS `@import` and `url()`.
- `import { Page, md, div } from "/app.js"` is split by where each name really lives, read from the `export` lines of `public/app.js` and the files it re-exports: `import { Page, div } from "../core/App/App.js"; import md from "../ext/markdown/md.js"`. Aliases (`x as y`) are kept.
- `View.stylesheet("/framework/ux/Inbox/Inbox.css")` becomes `View.stylesheet(import.meta, "../../ux/Inbox/Inbox.css")`, the form `View.stylesheet(meta, url)` already supports. Other `/framework/` strings (hrefs, labels, doc links) are not imports and stay.
- Left alone: `page.js` and `*.fixture.js` files (consumers; they keep `/framework/…` and `/app.js`), every `.mjs` file (node scripts and tests: their `import("/framework/…")` strings run inside a browser page via `page.evaluate`, where a relative path would resolve against the page URL; the first apply converted them and broke three tests, so they were restored), dated session history, `node_modules`, and any `scratch/` or `shots/` folder.
- Data fetches: a framework module reads its JSON/JSONL as `new URL("<relative>", import.meta.url)` (`.pathname` where a string is needed), never `"/framework/..."`, so a copy served from any folder stays self-contained. Find stragglers with `git grep -nE "[`\"']/framework/[^`\"' ]*.jsonl?" -- 'public/framework/**/*.js' ':!**/page.js'` (the `ai/sessions/20*` folders are records, not code).
- Left for a person, and listed by the run as hand-fix cases: a default import of `/app.js` (`import app, {…}`), a side-effect-only `import "/app.js"`, and a dynamic `import("/app.js")`. After the 2026-11-30 run two remain: `core/new/1/site/a11y/ui.js:1` (`import app, {…}`) and `styles/layouts/space/ruler.js:1` (`import View, {…}`, where `View` is the app object, which looks like an old mistake).
- Reverting is one `git revert` of the conversion commit; the manifest lists every file, line, old and new text.
- Test: `relative-imports.test.mjs` (a temp site, 14 checks).

## What is in this folder

| file | what |
|---|---|
| `relative-imports.mjs` | `class RelativeImports`: plans and applies the relative-import rewrite above; writes `Server/moves/<date>-relative-imports.json` |
| `imports-check.mjs` | `class ImportsCheck`: a light JS lexer (comments, strings, templates, regexes) plus CSS scanning; `run()` returns `{scanned, imports, broken}` |
| `move.mjs` | `class Move`: the door over `Server/ModuleMoveJson.mjs`; writes `Server/moves/*.json`; runs ImportsCheck before and after |
| `imports-check.test.mjs`, `move.test.mjs`, `relative-imports.test.mjs` | core tests (a temp site, a temp git repo); run with `node public/framework/core/Test/TestRunner.mjs tools` |

The moving engine is [Server/ModuleMove.mjs](../Server/ModuleMove.mjs) (also used by the dev server's Files tab, unchanged); [Server/ModuleMoveJson.mjs](../Server/ModuleMoveJson.mjs) extends it for the json values above. Tests: [core/Test](../public/framework/core/Test/readme.md).

## Open

- ⬜ `move.mjs` misses bare same-folder markdown links: moving `public/framework/ai/doc/agent-context.md` (2026-12-07) left `[x](agent-context.md)` in its `doc/` siblings and `[x](doc/agent-context.md)` in `ai/priority.md` unchanged; they were fixed by hand.
