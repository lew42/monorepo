Budget: $12

# UI focus for the voice agent, and less update noise

Load the `minion` skill first. You build in a worktree: `call({tool:"take_worktree"})` (never plain `git worktree add`), commit by exact path after each working step, never push, never stash (diff, don't stash), never kill or restart the dev server or the live Servex, never drive the owner's browser tabs (headless only). Parent: mastermind-system-architect. Log findings as `log` lines in your own task log, not a findings file.

## The owner's ask (voice, 2026-12-07)

The cloud voice agent (`voice-app`, Claude app on the phone, reached through `/mcp/remote`) only runs when the owner speaks; it cannot poll or be woken. It calls `updates` at the start of each turn, and every Servex tool result already appends "N new updates" (`Servex/ext/remote/RemoteMCP.js` `hint()`). The owner wants:

1. **UI context into the voice session**: when the owner navigates on a site (design.localhost first, the monorepo site too) or selects an item (e.g. clicks the card `SM2-06`), the voice agent should know "the owner is on /system/mouse/, selected SM2-06", so he can say "this mouse". Navigation and selection only, not every micro-interaction. **No files written to disk for it**: in memory only.
2. **Less noise**: each voice agent gets only what it follows.
3. **Agents never forget to check updates.**

## Decided design (build this; the top of three options)

A **last-value focus channel, in memory**: a class `Focus` in `Servex/Focus.js` holding, per owner (one owner today), the latest `{site, page, title?, item?: {id, label?}, at}`, coalesced (a new value replaces the old; a burst of navigations is one value). Browser → Servex: the framework's page code (shared by both sites: the design repo's `public/app.js` imports the monorepo framework; design's `server.js` runs the monorepo's dev server class with its socket) reports a route change and an explicit selection. Find the cheapest existing door: the page socket (`Server/plugins/SocketServer/`, `public/framework/dev/Socket/`) relaying to Servex, or a direct `POST` to Servex (`servex.localhost` / port 80; check CORS from design.localhost). Servex → agent: (a) `updates` (`Servex/agents/External.js` ~436) returns a `focus` field when it changed since that caller's last `updates` (per caller+conversation cursor, in memory); (b) the "N new updates" hint line also says `Owner is on <page> (selected <item>)` when focus changed since that caller last saw it; (c) a `focus` tool reached through `call` returns the current value. Alternatives rejected (say so in the doc): nav lines written to a session file, as the local voice seats do today (`Servex/agents/Sessions.js` `nav()` ~1350; the owner said no files); a `follow` on a log (same).

For "selection": find what already marks a selected item in the framework (a card click, `?item=`/hash, a selected class); report it from one place (Router/App or the card's click seam), never per component. If nothing exists, a `data-focus-id` attribute convention plus one delegated click listener is fine.

For noise (2): read what lands in `voice-app`'s inbox today (`logs/inbox/voice-app.jsonl` under Servex home; `updates` with `peek:true, raw:true`), count by sender/kind over the last day, and write the numbers as a log line. If one cheap filter removes most of the noise (e.g. a per-agent `mute`/`only` list kept beside its follows, applied in `updates`), build it; else write the proposal into the doc.

For (3): consider letting the hint carry the newest one or two update lines themselves (short) rather than only a count, so a forgetful agent still hears them. Build it if it is small and does not double-deliver (advance the cursor only for what was really shown); otherwise propose it.

## Proof (a floor, not a ceiling)

- A core test `Servex/Focus.test.mjs` (one instance, set/coalesce/read-since-cursor, under 1 s).
- Boot a private Servex from the worktree on another port (see `Servex/readme.md` / `Servex/doc/`), open a page headless, navigate and click a card, then call `updates` and a plain tool over that Servex's MCP as caller `voice-app` and show the `focus` field and the hint line. Paste the two outputs into a log line.
- `node --check` every changed file; no file written to disk by the focus path (show `git status` clean apart from your code).

## Docs (same commits)

Write `Servex/doc/focus.md` (what it is, the on-disk structure: none, who writes, who reads, the alternatives) and link it from `Servex/readme.md` and `Servex/ext/remote/doc/cloud-voice-agent.md` (one line: what `focus` is and that it arrives with `updates`). Add one line to `RemoteMCP` instructions only if needed.

## Done

Report one screen as your final message: what you built, the worktree branch and commits, the two proof outputs, what you left as a proposal and why. Do not merge; mastermind-system-architect reviews and merges. Close your task with outcome and evidence.

## Added 2026-12-07 22:35: long-poll `updates` (voice-app measured it; budget +$3)

voice-app measured: its own tool calls run one at a time, but Servex jobs run in parallel. Job completions now land in its inbox (mastermind-system-architect, commit 01f3356057 on `worktree/qf-1`, `Servex/agents/Jobs.js`; not yours to touch). The owner wants a "next update" loop: **`updates({wait_s})`**. When nothing is new for that caller and conversation, wait until something arrives (an inbox `deliver`, a focus change), or `wait_s` runs out, then answer exactly as now. Cap `wait_s` at 45 (a claude.ai tool call may time out near 60 s); 0, the default, keeps today's behaviour. Wake on an in-memory signal (an EventEmitter or a waiter list on `External`, fired by `deliver()` and by `Focus.set`), never a poll loop over the file. Followed files need not wake it; they are re-read when it returns. Add it to the remote `updates` tool schema and to `cloud-voice-agent.md` in one line ("say a sentence, then `updates({wait_s: 30})` to wait for the next result"). Proof: a test that starts a wait, delivers a line 200 ms later, and gets it back in under 1 s.

## ⚠ Scope cut 2026-12-07 22:40 (the owner via voice-app: "keep it SIMPLE"); this section overrides everything above

Build only two things:
1. **Focus:** the last page and the selected item, in memory, coalesced (`Servex/Focus.js` + its test). The browser reports it; it is read with ONE small call, `call({tool: "focus"})`, or the item tool if that is cheaper. **Drop:** the `focus` field in `updates`, the hint-line text, the mute/only noise filter, and the hint carrying update lines.
2. **Long poll:** `updates({wait_s})` holds the request open and returns the moment anything new arrives in the caller's inbox, or returns empty at `wait_s` (cap 45 s, default 0 = today's behaviour). Use an in-memory signal fired by `External.deliver()`; no request ids, no job plumbing.

The proof is the two tests and the private-Servex run of both. The doc is `Servex/doc/focus.md`, short. If you have already built a dropped part, remove it before you report.
