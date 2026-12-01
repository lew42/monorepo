# tools/: move files without breaking imports, and find imports that are already broken

Two command-line tools for agents. Both read the real tree, never memory, and both run in about a second on a folder (the whole-repo move scan takes about 11 s).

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
- It prints `imports before: N broken` and `imports after: M broken`, names anything newly broken, and exits 1 when the move leaves more broken imports than it found.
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
- The first run on this repo is in [checker-run.txt](../public/framework/ai/sessions/2026/11/30/spawned/mastermind-move-imports/checker-run.txt): 69 broken under `public/framework`, 74 under `public`. Most are generated or gitignored data, deliberate test fixtures, and retired or sandbox code. Three are live and were left for a follow-up (their targets were never in git, so no fix was trivial): `framework/dev/DevBar/says.js:25` (the composer `ai/v/3/compose.js`; the error is caught, so it silently never loads), `imagine/design/navigation/page.js:2` and `imagine/design/color/sections/page.js:2`.

## What is in this folder

| file | what |
|---|---|
| `imports-check.mjs` | `class ImportsCheck`: a light JS lexer (comments, strings, templates, regexes) plus CSS scanning; `run()` returns `{scanned, imports, broken}` |
| `move.mjs` | `class Move`: the door over `Server/ModuleMoveJson.mjs`; writes `Server/moves/*.json`; runs ImportsCheck before and after |
| `imports-check.test.mjs`, `move.test.mjs` | core tests (a temp site, a temp git repo); run with `node public/framework/core/Test/TestRunner.mjs tools` |

The moving engine is [Server/ModuleMove.mjs](../Server/ModuleMove.mjs) (also used by the dev server's Files tab, unchanged); [Server/ModuleMoveJson.mjs](../Server/ModuleMoveJson.mjs) extends it for the json values above. Tests: [core/Test](../public/framework/core/Test/readme.md).
