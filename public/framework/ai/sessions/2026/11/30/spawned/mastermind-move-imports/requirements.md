# Import checker + move tool (phase 1)

Budget: $8. Load the `minion` skill first. Card: `public/framework/ai/sessions/2026/11/30/cards/import-checker-and-move-tool-for-the-fra/`. The owner's words: the `assign` line and first prompt of `session.jsonl` beside this file.

**Do NOT restructure anything and do NOT convert imports from absolute to relative.** Tooling only. Phase 2 (the conversion) comes later and will use these tools.

Work in your worktree (given in your prompt). Commit by exact path after each working step. Never kill or restart the dev server, never drive the owner's tabs, never `git stash`. Do not merge; report back to `mastermind-move-imports` and it merges.

## Home and names (decided)

A new top-level folder `tools/` at the repo root (the owner's words: `node tools/...`). Files:

- `tools/readme.md` — what the folder is, both commands, one example each (law 9: exact structure, who writes what).
- `tools/imports-check.mjs` — `export default class ImportsCheck` + CLI.
- `tools/move.mjs` — `export default class Move` + CLI.
- `tools/imports-check.test.mjs`, `tools/move.test.mjs` — core tests (`public/framework/core/Test/Test.js`, see `public/framework/core/Test/readme.md`). Each well under a few seconds.

## 1. Import checker: `node tools/imports-check.mjs [root] [--site <dir>] [--json]`

- `root` (default `public/framework`) is the folder scanned; `--site` (default `public`) is the folder `/` resolves to, the way `express.static("public")` serves it in `Server/server.js:43`. So `/framework/x.js` → `public/framework/x.js`, `/app.js` → `public/app.js`; `./` and `../` resolve against the importing file's folder.
- Scans `.js`, `.mjs`, `.css`. Finds in JS: `import … from "x"`, `import "x"`, `export … from "x"`, `import("x")` with a plain string literal, and `new URL("x", import.meta.url)`. In CSS: `@import "x"`, `@import url(x)`, and `url(x)`.
- Skips: bare specifiers (`node:fs`, `express`), `http(s):`, `data:`, `#…`, protocol-relative `//`, template literals with `${`, and matches inside comments (a light scanner that knows strings vs comments; `"http://…"` inside a string is not a comment). Strips `?query` and `#hash` before resolving.
- Skips folders: `node_modules`, `.git`, and dated history records (`public/framework/ai/sessions/YYYY/…`, `public/framework/ai/YYYY…` — same idea as `ModuleMove.HISTORY` in `Server/ModuleMove.mjs:33`); `--all` includes them.
- A target counts as present only if that exact path exists as a file (case-sensitive name check: on Windows `fs.existsSync` ignores case, but the deploy does not; compare each path segment against `readdirSync`). Report a case mismatch as broken, with the real name.
- Output: one line per broken import `file:line  specifier  (→ resolved path)`, then a count. `--json` prints `{scanned, imports, broken:[{file,line,spec,resolved,why}]}`. Exit 1 if any are broken, 0 if clean.
- Export the class so `move.mjs` and tests call it (`new ImportsCheck({root, site}).run()` → the same object as `--json`).
- **Run it on the current tree** (`public/framework`, and once on `public` to see the whole site). Write the raw output to `checker-run.txt` beside this brief. Fix a broken import only if the fix is trivial and obviously right (a typo'd path where the real file is plain to see); list every fix in your report. Leave the rest.

## 2. Move tool: `node tools/move.mjs <from> <to> [--dry-run] [--undo <manifest>]`

**Reuse `Server/ModuleMove.mjs`; do not write a second mover (law 6).** It already does `git mv` (with a plain-rename fallback, case-only renames), rewrites relative tokens in and out of the moved item, `/framework/…` urls and `public/framework/…` repo paths, `.md` links, keeps each path's style, writes a manifest first, rolls back on failure, and has `--undo`. Read all 258 lines first. `tools/move.mjs` is a thin door over it (like `Server/ProjectMove.mjs` is over DatedFiles):

- `<from>`/`<to>` accept a repo path (`public/framework/ui/foo`) or a site url (`/framework/ui/foo`), turned into the repo path.
- Default applies; `--dry-run` prints the plan (`ModuleMove.summary()` plus every file and edit, `from → to`, readable) and changes nothing.
- Apply writes the manifest to `Server/moves/<YYYY-MM-DD>-<slug>.json` (where the Files tab already keeps them).
- Before applying, run `ImportsCheck` over the scan (`public` by default); after, run it again. Print both counts. Exit 1 if the after-count is higher, listing the new broken imports (compare by `file + spec`, mapping moved files to their new path).
- **Extend ModuleMove** (small, in its own file) for what the owner asked and it lacks: in `files.jsonl` and `page.jsonl` outside dated history, every JSON string value that names the moved item (repo path, `/framework/…` url, or a relative path) is rewritten, not only the `"class"` key. Keep the JSON valid; the files stay one object per line. Check how `files.jsonl` looks first (`public/framework/core/Page/tools/files.jsonl` is one) and what writes it.
- Do not change ModuleMove's existing behaviour for its other caller (`Server/plugins/SocketServer/Files.js`); if a change could, keep the old path and add an option.

## 3. Tests (a temp fixture tree, `fs.mkdtempSync(os.tmpdir())`, `git init` in it so `git mv` is exercised)

Fixture: `public/app.js`, `public/framework/core/A/A.js`, `public/framework/ui/deep/nest/Thing.js` + `Thing.css` + `readme.md`, a `files.jsonl` and a `page.jsonl` naming the nest, and files importing it in both styles: one importer uses `/framework/ui/deep/nest/Thing.js`, another uses `../ui/deep/nest/Thing.js`; `Thing.js` itself imports `/app.js`, `/framework/core/A/A.js` and `../../../core/A/A.js` (one in each style), and `Thing.css` has a relative `url()`.

- `imports-check.test.mjs`: clean fixture → 0 broken, exit 0; break one path → 1 broken with the right file and line; an import inside a comment and a bare `node:fs` are not counted; a case-wrong path is caught.
- `move.test.mjs`: move the nest **down** a level (`ui/deep/nest` → `ui/deep/more/nest`) then **up** two (`→ ui/nest`), checking after each move that: the checker passes; each import kept its style (absolute still starts with `/`, relative still starts with `.`); the readme link, `files.jsonl` and `page.jsonl` paths follow; `git status` shows a rename. Also a `--dry-run` changes nothing on disk.
- Run `node public/framework/core/Test/TestRunner.mjs tools` and paste the PASS/FAIL lines into your report.

## 4. Docs

- `tools/readme.md` (above). Link it from the root `readme.md` Systems list (one line) and from `public/framework/readme.md` (one line in "The systems": both tools, what they do).
- `public/framework/ai/agents.md:42`, the "Moves and renames" bullet: add the rule in the owner's words, "To move or rename framework files, use `tools/move.mjs`, never a raw `mv`." (The owner asked for this edit; it is allowed.) Same sentence in `public/framework/ai/doc/agent-rules.md:15`.
- `Server/ModuleMove.mjs` header: one line saying `tools/move.mjs` is its command-line door.

## Report (one screen, to mastermind-move-imports via your task log + end of turn)

What you built (files), the current broken-import count for `public/framework` and for `public` with the top few causes, any trivial fixes you made, the test PASS lines, and your commit shas. Findings go in `session.jsonl` as `log` lines, never a separate findings file.
