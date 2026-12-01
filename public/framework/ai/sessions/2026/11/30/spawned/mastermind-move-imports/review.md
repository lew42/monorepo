verdict: fix
1. [fix] Two root-path dynamic imports are still in library code, and neither the tool nor the hand-fix list mentions them: `public/framework/ext/Panel/templates.js:48` (`import("/framework/styles/sections/" + name + ".js")`) and `public/framework/library/Library.js:104` (a template literal, `` import(`/framework/ext/Figma/${key}/page.js`) ``). The lexer skips concatenated and `${}` specifiers by design, so `distribution.md`'s "location-independent: done" and the `tools/readme.md` line "it finds anything that slipped back" both overclaim. Fix: convert both by hand (`new URL(\`../../styles/sections/${name}.js\`, import.meta.url).href`) and have `plan_file` list any `import(` whose first token is a `/framework/` or `/app.js` string followed by `+`, or a template starting `` `/framework/ ``, as a hand-fix case.
2. [note] The diff implements `requirements-2.md` (phase 2), not `requirements.md` (phase 1, already merged at 7250d2f6cf). I reviewed it against `requirements-2.md`. Every ask is met except item 1 above: 505 `/framework` paths, 169 `/app.js` imports split per name, 6 stylesheets; the checker shows 69/74 broken before and after (0 new); the core-test failures also fail on dev; `load-check.json` shows 0 new errors on the 9 pages; the design.localhost URL list is in the done message.
3. [note] The stylesheet form is `View.stylesheet(import.meta, "<relative>")`, not the brief's `new URL(…, import.meta.url).href`. It is simpler, and `View.stylesheet(meta, url)` already accepts it (`core/View/View.js:440`). The deviation is stated in the report and in `tools/readme.md`.
4. [note] Skipping every `.mjs` file is right (their `import("/framework/…")` runs inside `page.evaluate`; no browser `.js` imports a `.mjs`). But the new Rules bullet in `public/framework/readme.md:55` says a file under `public/framework/` "never" imports `/framework/...`. It should name the exceptions the tool keeps: `.mjs` node scripts and tests, and `*.fixture.js`.
5. [note] The manifest is named `Server/moves/2026-12-01-relative-imports.json`, but the run happened on 2026-11-30 local time. `manifest_file()` (`tools/relative-imports.mjs:176`) takes the UTC date from `toISOString()`. Use the local date so the file name matches the docs' "done 2026-11-30".
6. [note] The phase-2 report (commit `ec10a6955e`, counts, hand-fix cases, design.localhost URLs) exists only as the `done` message in `inbox.jsonl`; `session.jsonl` has no log line with it. The phase-1 review flagged the same gap. A fresh agent can still continue from the inbox, but a one-line `log` in `session.jsonl` would put it where the brief says findings go.
7. [note] 11 non-page framework `.js` files still `fetch("/framework/…")` data at a root path. This is outside step 1's import scope, but it is the next blocker for serving the framework anywhere but `/framework/`. It is worth a line under "Long term" in `distribution.md`.

## Requirements
- 1 "every `/framework/<path>` → relative, keep ?query/#hash" — partly: 505 converted (dry run on the finished tree: 0 edits), but `ext/Panel/templates.js:48` and `library/Library.js:104` are dynamic root imports the tool cannot see (finding 1)
- 2 "`/app.js` → the real module per name; default/side-effect cases listed" — yes: 169 split; 2 hand-fix cases are listed (`core/new/1/site/a11y/ui.js:1`, `styles/layouts/space/ruler.js:1`)
- 3 "root-path stylesheets in library code" — yes: 6 converted; `grep 'stylesheet("/framework'` on non-page `.js` finds none
- 4 "one script with --dry-run, manifest before writing" — yes: `apply()` writes the manifest with status `applying` first, then `done`
- 5 "no new broken imports" — yes: 69/74 before and after (inbox report)
- 6 "core tests compared against dev" — yes: 11 failures, all also failing on dev or in the worktree before the change
- 7 "headless load checks + design.localhost URL list" — yes: `load-check.json` (wt-before, wt-after, dev, 9 pages each); the URL list is in the inbox report
- 8 "one commit for the conversion" — yes: `ec10a6955e`; the docs are in `42fd96a124`
- 9 "docs: distribution.md, framework readme rule, tools/readme.md" — yes, with the overclaim in finding 1 and the missing exceptions in finding 4
- 10 "test for the class" — yes: `tools/relative-imports.test.mjs`, 14 checks; a live-instances page is n/a (a CLI tool with no state)

## Words
- plain, full sentences — yes: the `tools/readme.md` section and the `distribution.md` lines read clearly
- claims match the code — no: "location-independent: done" and "finds anything that slipped back" (finding 1)
