# Server

Dev only — Servex starts it behind its proxy: `http://monorepo.localhost/` (port 80 is
Servex's since 2026-09-23). By hand: `PORT=<n> node server.js` (`PORT` defaults to 80, `HOST` to bind somewhere
other than `0.0.0.0` — Servex passes `HOST=127.0.0.1` to the servers it starts).
Reuse the one already running. ⚠ It used to pin a core (~130%) every few days;
**fixed 2026-09-06**, but a server started before that is still running the old
code — restart it. What it was: [`doc/spin.md`](./doc/spin.md).
Slow or crashing again (2026-10-09 first look): [`doc/perf-2026-10-09.md`](./doc/perf-2026-10-09.md).

Dictation failing while the page will not reload: Whisper died with a Servex restart, now fixed, with the loop that reproduces it: [`doc/transcription-crash-2026-10-12.md`](./doc/transcription-crash-2026-10-12.md).
Clear out landed worktrees, with a plan first and a manifest (`node Server/Worktrees.mjs --plan`): [`doc/worktrees.md`](./doc/worktrees.md).
Worktree dev servers: what stops them, and the list / stop-stale tool (`node Server/worktree-servers.mjs`): [`doc/worktree-servers.md`](./doc/worktree-servers.md).
Branches built but never merged (age, files, owner task, already-on-dev check): `node Server/unmerged.mjs`, [`doc/unmerged.md`](./doc/unmerged.md).
Every task log held in memory and queryable (module, landed, text, raw-log paths): [`doc/session-index.md`](./doc/session-index.md).
`Events.js` is a two-line subclass of [core/Plugin](../public/framework/core/Plugin/readme.md): `Server`, `Socket` and `Servex/*` extend it, so each takes `use()` plugins and has chaining `on/off/emit`. The server therefore imports from `public/framework/core/`. If the server ever moves to its own package, Events (now core/Events plus core/Plugin) moves with it.

The dev socket's server half (`Tail`, `Append`, the numbered append that never writes a line twice): [`plugins/SocketServer/readme.md`](./plugins/SocketServer/readme.md).

The owner-facing server also starts `whisper-server` for dictation on its own —
[`plugins/Whisper.js`](./plugins/Whisper.js), `NO_WHISPER=1` to opt out; see
[`ux/Dictate`](/framework/ux/Dictate/).

`/recite/*` ([`plugins/Recite.js`](./plugins/Recite.js)) is the same-origin door onto recite-server (text to speech, port 8177), with the same LAN guard as `/whisper/*`. Servex starts recite-server, not the dev server ([Servex/ext/recite/readme.md](../Servex/ext/recite/readme.md)); [`audio/Recite`](/framework/audio/Recite/) calls it.

## Routes the dev server adds for the pages

- `GET /dev/page-index?dir=/framework/&depth=2` ([`plugins/PageIndex.js`](./plugins/PageIndex.js)) answers a folder's children and their children with the `nav` (title, icon, description) from their `files.jsonl` lines (`PageNav.mjs` writes it); `core/Page/Index.js` is the one caller ([plan](/framework/core/Page/doc/index-jsonl.md)).
- `GET /dev/folder-names?dir=/framework/ai/sessions/2026/10/20/` ([`plugins/FolderNames.js`](./plugins/FolderNames.js)) answers `{"names": [...]}`, the entry names of one folder under `public/`, always a 200 (a missing folder is `[]`). `ai/AITask/listing.js` asks it once per folder, so opening a task folder checks `session.jsonl`, `task.jsonl`, `page.js` and `requirements.md` without a 404 probe for each. It is a new route: a dev server started before it landed answers no listing, and the pages fall back to the old probes (and their 404s) until the server restarts.

## Scripts (one line each; the full paragraph for every one is in [`doc/script-notes.md`](./doc/script-notes.md))

- `node Server/Snapshots.mjs <file-or-folder> [--write]` — writes `task.snapshot.json` beside a `task.jsonl` / `session.jsonl` (the item's final state and how far into the log it covers) after proving it loads the same as a full replay; dry run unless `--write`; doc `public/framework/core/Item/doc/snapshots.md`.
- `Server/moves/` — one JSON manifest per rename or move: from the Files tab (`<time>-<name>-<hex>.json`, written by `Files.js` through `ModuleMove.mjs`) or from `node tools/move.mjs` (`<date>-<slug>.json`, through `ModuleMoveJson.mjs`); each holds every old to new path and every link edit with its line and column. Both are read by `move_undo` and by `node Server/ModuleMove.mjs --undo <manifest>`; committed on purpose, they are the undo. Folder is made by the first move. Design: [`core/Page/doc/files.md`](../public/framework/core/Page/doc/files.md).
- `Server/ModuleMoveJson.mjs` — `ModuleMove` plus every json string value in `files.jsonl`/`page.jsonl` that names the moved item; the engine of [`tools/move.mjs`](../tools/readme.md), the command agents use to move framework files.
- `node Server/ModuleMove.mjs <from> <to>` — dry run of moving one folder and relinking every path into it; `--apply --manifest <file>`; `--undo <manifest>`. Falls back to a plain rename when git does not track the folder; an undo checks every file before it writes any.
- `node Server/ModuleLog.mjs <path>` — one folder's work log, graded against git; beside `PastWork.mjs`.
- `node Server/Deprecated.mjs` — the deprecation census: every `DEPRECATED (` mark in live code with its live caller count (dry run by default; `--json`, `--write <file>`); test `Deprecated.test.mjs`. The rule: [framework/doc/rules.md](/framework/doc/rules.md).
- `node Server/health.mjs` — optional watcher that headless-checks a page after a file that could break it changes ([health readme](/framework/ai/health/)).
- `node Server/layout-check.mjs <url...>` — shoots pages at four widths, flags wasted space; `on-landing.mjs` runs it on every landing.
- `node Server/ReplayCompare.mjs <other checkout>` — replays every `session.jsonl` and `task.jsonl` with this checkout's Session / Task classes and with another checkout's, on the same records, and lists what differs (state, title, children, fields); run it before merging a change to Item / Task / Session to know whether old records need a migration ([core/doc/status.md](../public/framework/core/doc/status.md)).
- `node Server/PreviewCheck.mjs <deployed url> [--all | /page/ …]` — loads pages of a Cloudflare preview (or production) in a real headless browser and lists every page that is blank, throws, or gets HTML where a JavaScript module should be; exit 1 if any. Optional: use it when you can't open the deploy in a browser yourself (a cloud session, a long list of pages). **Overlaps `smoke.mjs`** (both load pages and read the console; smoke.mjs is the merge gate): fold them into one, a [framework task](../public/framework/tasks/readme.md). Its fast static twin is `node Server/deploy-imports.test.mjs`: no uploaded module may import a file `public/.assetsignore` leaves out (matched as Cloudflare does: case-blind, `!` re-includes).
- `node Server/merge.mjs <worktree>` — finds changed pages, smoke-tests them and their links, merges; `--quick` is the fast path for a one-line voice fix ([`doc/review.md`](./doc/review.md#which-widths)).
- `node Server/window-lint.mjs` — repo-wide sweep for a `spawn`/`exec` missing `windowsHide: true`; `Browser.mjs` is the one Chromium launcher; `window-watch.mjs` is the live catcher ([`doc/browser.md`](./doc/browser.md)).
- `node Server/padding-check.mjs <url>` — does any text sit at 0 from an edge; non-zero exit when it does.
- `Server/on-landing.mjs` — runs on the first `landed_at`: text-check, layout-check, padding-check, `doc-check.mjs` ([`doc/on-landing.md`](./doc/on-landing.md)); `Server/owner-check.mjs` is its last check. The ledger hook refuses a `landed_at` with no `outcome`.
- `node Server/ReadyToMerge.mjs [--json]` — the branches agents marked `ready:` (not yet in compliance/dev), with review phrase and worktree; Servex serves it to the Merge button on [`/framework/ai/merge/`](/framework/ai/merge/) ([`ai/merge/readme.md`](../public/framework/ai/merge/readme.md)).
- `Server/dev-branch.mjs` — the one place the PC's dev branch is named (`DEV_BRANCH`); every script and class imports it. `Server/DevPublish.mjs` — what `merge.mjs` does after a landing: fetch, bring `origin/<dev>` in, push (one retry), and publish to `main` through a pull request only if `Server/publish.json` says `{"main": true}` (off). `node Server/rename-dev-branch.mjs` — dry-run manifest of the branch rename, `--apply` does it ([`git.md`](../public/framework/doc/git.md#merge-mjs-and-github-built-2026-11-03)).
- `node Server/review.mjs <taskdir> [<worktree>]` — a fresh agent says pass or fix before `merge.mjs` takes a branch; run on `compliance/dev` it reviews the task record's worktree or refuses, never a false pass ([`doc/review.md`](./doc/review.md)).
- `node Server/Audit.mjs <taskdir...>` — computes the consensus of several task audits; no AI writes it from memory.
- `Server/AskEach.mjs` `askOnce()` — one cheap Q&A turn, optionally on OpenRouter; ⚠ the SDK mis-prices an OpenRouter turn.
- `Server/Crawl.mjs` — nightly full-site crawl at 1920; failures go to `ai/todo.md`.
- `Server/Council.mjs` — Feedback Council collector and runner; off switch `COUNCIL=off`.
- `node Server/ReadmeOrphans.mjs` — lists every directory with a readme that the readme above it never names (the readme chain cannot reach it); the page-nav twin is `OrphanCheck.mjs`.
- `node Server/SessionIdentity.mjs <session uuid>` — read-only: which transcripts, folders, cost lines and child agents belong to one session; TrackingCheck's check 6 runs it; test `SessionIdentity.test.mjs` ([core/Session/doc/identity.md](../public/framework/core/Session/doc/identity.md)).
- `node Server/ClaudeCodeTranscript.mjs <file> [--from N] [--to N] [--json]` — the owner's own turns from ONE Claude Code / SDK transcript file (local or a cloud copy), numbered; writes nothing; test `ClaudeCodeTranscript.test.mjs` ([doc/transcripts.md](./doc/transcripts.md)).
- `node Server/FoldAccounting.mjs [--root <repo>]` — read-only check of the twins fold: each moved-aside half against the merged record (cost from `cache.jsonl`, tasks from the replay tally); exit 1 on any difference. `Truth.mjs` publishes it on `/live/truth/`; run it against the main tree, since a worktree has no `cache.jsonl` (all `unreadable`). Test `FoldAccounting.test.mjs`.
- `node Server/SessionConsolidate.mjs <session uuid> | --all | --check [--write] [--json]`, plus `[--apply --manifest <file>]` — one session, one folder: folds a session's second folders into one home (the oldest day, then the folder holding most), with a dry run, a manifest and a moved-aside copy; `--all` folds every session held twice, `--check` reports twins (run daily by `Servex/TaskLoop.js`). `session-dir-clash.test.mjs` tests the folder lookup (`DatedFiles.session_dir`), `session-twins.test.mjs` the twin check and the finder. `Servex/agents/turn-costs.test.mjs` tests a session's own turns.
- `node Server/Truth.mjs [--write] [--root <repo>] [--label ...]` — the truth numbers: how true the session and task record is (sessions by id, with a work log / tags only / transcript only, with tasks, complete, done tasks without proof, no commit line, unfiled asks, twins). Counts with the real classes, writes nothing into the tree it reads, refuses to write a line whose parts do not add up to their totals; `--write` appends one line to `public/live/truth/truth.jsonl`, which [/live/truth/](/live/truth/) draws (run daily by `Servex/TaskLoop.js`, `truth_daily`). `Truth.test.mjs` tests it.
- `node Server/DoneCheck.mjs [--dry|--list]` — Haiku check of completed owner asks, "marked done, not done" ([completion](../public/framework/core/Task/doc/completion.md)).
- `node Server/CloseoutWalk.mjs <session> [--dry|--apply|--counts]` — walks a session's open owner asks to done, stopped, or deferred with a home (same doc).
- `node Server/NavCheck.mjs <worktree>` — the click test: every page a branch adds must have an `a[href]` on its parent page, loaded headless; `merge.mjs` runs it and refuses an unlinked page, `--no-nav "why"` overrides ([`doc/nav-check.md`](./doc/nav-check.md)).
- `node Server/OwnCSS.mjs --census` — every page's own CSS outside the kit, most first; `merge.mjs` refuses a branch that adds declarations to a page's own CSS, `--own-css "why"` overrides ([`doc/own-css.md`](./doc/own-css.md)).
- `node Server/LintGate.mjs --repo <dir> --base <ref>` (or `--task <task dir>`) — the lint gate: l42-lint on the pages a change touched, at its base and its head; a NEW layout-law P0 refuses `merge.mjs` (`--no-lint "why"`) and `close_task` (`lint_override`), a legacy one never does ([Servex/doc/landing.md](../Servex/doc/landing.md#lint-gate-a-landing-may-not-add-a-layout-law-p0-2026-12-01)).
- `node Server/LayoutCheck.mjs <base url> <page url>... [--widths 400,1200] [--json] [--baseline]` — a numeric layout check, no screenshots: `analyze()` + `PaddingContract.check()` headless per page×width, BROKEN (high-severity) vs OFF (polish) counts and the top 3 findings; `merge.mjs` runs it on the changed pages right after the smoke run and only ever reports (never refuses a merge).
- `node Server/Tunnel.mjs up|down|status` — the Cloudflare tunnel: `servex.lew42.com` (the voice app's `/mcp/remote`) and `monorepo.lew42.com` (the site from anywhere, through `SiteGateway.mjs`, behind a key cookie); `node Server/TunnelNamed.mjs setup` sets its hosts and DNS ([tunnel doc](../Servex/ext/remote/doc/tunnel.md)).
- [`git-hooks/`](./git-hooks/) — the git hooks every worktree shares, versioned here with a small installer: they log each commit (and a `Session:` trailer) to the session that made it.

## Moved to a doc (verbatim)

The supervisor, watching `public/`, holding reloads, what a browser can ask, the loopback-only socket, and the MCP tools: [doc/readme-sections-2026-10-13.md](doc/readme-sections-2026-10-13.md).

## More

[`doc/architecture.md`](./doc/architecture.md) (decisions and why)
- [`PromptRecords.mjs`](../public/framework/ext/Refine/doc/prompt-records.md) — the per-prompt record (sentences, parts, outcomes); the `live` process runs on Sonnet (`LIVE_MODEL`), `review` on Haiku; its parts brief is `ext/Refine/PartsBrief.js`; test `PromptRecords.live.test.mjs`
- [`RefineQueue.mjs`](../public/framework/ext/Refine/doc/refine-queue.md) — refines the owner's past prompts, one Haiku call per prompt, N at once, onto each session page's Coverage tab (`public/framework/ext/Refine/doc/refine-queue.md`)

- **Scripts census** (what every script under `Server/`, `Servex/`, `.claude/hooks/` is, who uses it, which are stale): [doc/scripts.md](doc/scripts.md)

- **Log lines** (`LogLine.mjs`: the one validated, stamped writer behind the `log` tool and `append.mjs`): [doc/log-line.md](doc/log-line.md)
