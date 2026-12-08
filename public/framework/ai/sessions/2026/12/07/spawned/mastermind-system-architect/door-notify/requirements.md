# Servex door: a browser → agent notify route, site paths, and honest `by` stamps

Budget: $5. Load the `minion` skill first. Sonnet, effort high. Parent: `mastermind-system-architect`.

Source: two asks from `minion-gen-explorer` (the Generations explorer on design.localhost), 2026-12-07. Its workaround is in
`public/framework/ai/sessions/2026/12/07/spawned/minion-gen-explorer/owner-notes/` (read its readme/page.jsonl first).

Work in a worktree (`take_worktree`), commit by exact path after each piece, then report to your parent. Never kill or restart
the dev server or Servex, never drive the owner's tabs, never `git stash`. Write JSONL only through `node .claude/hooks/append.mjs`.
Every decision: identify, rank, do (agents.md law 5); say the choice and the alternatives in one line each in your report.

## 1. `POST /api/notify` (the deliverable that matters most)

A page (a star, a note) must reach an agent's `updates`/inbox. Add, in `Servex/Servex.js` beside `POST /api/item` (~line 751):

- `OPTIONS` + `POST /api/notify`, body `{to, text, title?, link?, from?}`. Loopback only (copy `/api/item`'s check), a worktree page's
  post is stubbed (`this.via(req)`, as `/api/item` does).
- The message is `title ? title + ": " : ""` + text + (link ? "\n" + link : ""), capped at 2000 chars; `from` defaults to `"owner"`.
- Deliver with `this.agents.send(to, message, {from})` (Servex/agents/Agents.js:685): it already routes to a live agent, an outside
  caller's inbox (External.deliver, which wakes `updates({wait_s})`), or a queued one. `to` unknown → `{ok:false, why}` (send throws; answer 200 with the reason, never 500).
- Answer `{ok:true, to, state}`.
- Test: a small `Servex/notify.test.mjs` is not needed if the route is 15 lines; instead prove it on a PRIVATE Servex booted from the
  worktree on another port (`Servex/readme.md` says how), with an External registered id: post, then read that id's inbox file.
- Doc: one section in `Servex/doc/focus.md`'s neighbour — add `Servex/doc/notify.md` (what, body, who receives it, a curl line) and link it
  from `Servex/readme.md` and `Servex/map.md`. Update `Servex/ext/remote/doc/cloud-voice-agent.md` in one line: a page can now notify voice-app.

## 2a. Site writes resolved against the monorepo (a bug)

`FsFile.append` and page-store writes from a `*.localhost` site (design.localhost) post a bare `/results/…` path, and Servex writes it
under the monorepo's `public/` instead of the site's. `/api/item` already maps a bare path through `origin_path()`
(Servex/agents/page_tools.js:90) using the Origin/Referer header. Find which route those writers actually hit (grep the browser side for
`FsFile`, `page-store`, `/api/item`, `/log/`) and why the mapping misses (no Origin? a different route? `root` sent?). Reproduce it
headless first (design.localhost is live), fix it at the one place every browser write passes, and prove it: the line lands in
`C:/Code/lew42/design/public/...`, not `monorepo/public/...`.

## 2b. Every tab write is stamped `by:"owner"`

`serve_item` sets `caller: "owner"` for every door write (page_tools.js ~1590), so an agent's own headless test is recorded as the owner.
Ranked options: (1) server-side: a request whose User-Agent says `HeadlessChrome` is stamped `by:"headless"` (no client change);
(2) client-side: RecordWriter sends `headless: navigator.webdriver`. Do (1) unless you find Playwright's UA does not say it; prove with one
headless write and one line read back.

## Done means

Each piece committed in the worktree, its proof (command + output line) logged on your task, docs current, then message your parent.
Do not merge; your parent reviews and merges.
