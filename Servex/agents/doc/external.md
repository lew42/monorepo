# External agents — a VS Code tab is one you can message

Every agent Servex spawns lives in one process, in the `live` Map (`Agents.js`). A VS Code tab, or
a terminal running `claude`, is a REAL Claude session too, but Servex never started it and holds
no process for it — until now it could not be listed, messaged, or told when the owner spoke into
a card it made. `External.js` closes that gap with the smallest thing that works: a registry row
and a file.

## Register once

```
register_session({ id: "vscode-recursive-pairs", session_id: "<$CLAUDE_CODE_SESSION_ID>" })
```

Call it near the start of a session, from inside that session (it needs its own session id — the
same value a terminal would pass to `claude --resume`). From then on:

- **`list_agents`** shows it: `{ id, kind: "external", session_id, state: "external", … }`, in the
  very same `registry.json` every real agent's row lives in — `Registry.js` needed no change, its
  `read()`/`save()` already take any shape.
- **`send_to_agent`** to that id no longer throws "no agent" or tries to resume a session Servex
  does not hold: it appends one line to the id's own **inbox file**.
- **Any card that id creates** (`create_card`'s `by` — already recorded, nothing to add there)
  forwards the owner's fresh words on that card to the same inbox.

## The inbox is a file, not a queue

`logs/inbox/<id>.jsonl`, under Servex's home (`home.js`'s `place()`, so `SERVEX_HOME` moves it with
every other log). One line per message:

```json
{"from": "mastermind-servex", "text": "…", "reply_to": "log agent-host", "at": "2026-09-28T14:02:03-05:00"}
```

Read it the same way any long log is read — tail it. A tab does this with one `Monitor` call.
A Monitor cannot run forever: it stops after its `timeout_ms`, and 30 minutes (`1800000`) is the
most the tool allows. So the tab passes that, and re-arms it at the start of every turn and
whenever its expiry notice arrives. The `servex-mastermind` skill
(`.claude/skills/servex-mastermind/SKILL.md`) has the exact command.

**An id already taken is refused.** `register_session` refuses an id that belongs to one of
Servex's own agents: a registry row that is not external, a running agent, or a page pair's
minted id in `layers.json`. Otherwise a message to that agent would land in a file instead of
waking it. The error says so and suggests `vscode-<your task>`.

## `updates`: one place per conversation (2026-11-09)

The inbox file is shared by every caller using the same id (by default every cloud voice chat calls as
`voice-app`; since ask 2, 2026-12-07, a connection may instead be its own minted `voice-xxxx` id —
[`RemoteMCP`'s doc](../../ext/remote/doc/cloud-voice-agent.md), "One name per caller" — this file treats
either kind of id exactly the same), so `updates(id, {conversation, peek, cap, raw})` keeps a SEPARATE
reading position per conversation, not one shared cursor:

- **The cursor key** is `conversation` (a claude.ai conversation id, on `updates` itself or at the top of any
  remote call, which binds it to the connection: `RemoteMCP.take_conversation`) → else the bare caller.
  **A shared caller (`voice-app`) with no conversation has no key (2026-12-10):** it reads the last 30
  minutes (`External.RECENT_MS`) or on from `after`, and saves nothing, so it can never move another
  chat's place. The old middle fallback, `ctx.session.id`, was dropped: that voice record was stuck on one
  conversation, so every bare chat shared its place ([report](/framework/ai/sessions/2026/12/10/spawned/mastermind-updates-inbox/report.md)).
- **A child's reply reaches only its spawner:** `spawn_agent` stores the calling chat as the child's
  `parent_conversation`; `Agents.conversation_of` stamps the child's messages to that parent with
  `conversation`, and `read()` (`for_me`) passes over a line stamped for another conversation. A read with no
  place cannot tell chats apart, so it still sees every line of its window. Every key's place is one entry in `logs/inbox/<id>.cursors.json`
  (`cursors_file(id)`, `{key: {offset, at, follows: {<file>: offset}}}`); the legacy single
  `<id>.cursor` file (`legacy_offset(id)`) is still read as the caller-key's own first value, so an
  upgrade never jumps anyone's place.
- **A BRAND NEW key starts at "now"** (the inbox's current end), never the backlog, so a second
  mastermind joining a voice session's conversation is not handed a wall of lines meant for someone
  else. Its first answer carries `missed`: a digest of what happened between the shared cursor and
  now, capped to the last 24h.
- **Every line by default (ask 5, 2026-12-07 — was digest by default, 2026-11-09 to 2026-12-07).**
  `updates` returns `{count, more, updates}`: `count` is every raw event actually read (so paging
  stays exact), and `updates` itself is every line, in order — the useful one is often an earlier
  line from the same sender, not just its latest. `latest: true` collapses `updates` to one row per
  sender and adds `digest`, one row per sender (`{from, count, latest}`, `digest(events)`); the old
  spelling `raw: false` still asks for the same thing, for a caller written before this date.
- **Follows are read here, not pushed to the inbox.** `followed_lines(id, state, budget)` reads each
  file a `follow({path, agent: id})` subscription covers, from THIS key's own byte offset — separate
  from `Follow.js`'s own change-detection offsets — and returns `{agent, session, path, line}` per
  line (`agent` is `sub.of ?? line.by ?? null`, applying the same `skip_by`/`heard`/`worth_waking`
  filters a pushed burst would). `budget` (the cap left after the inbox's own share) stops it at a
  line boundary, so a burst bigger than the cap pages across calls instead of losing or repeating
  lines. `followed_files(sub)` reuses the `.jsonl` files `Follow` already tracks under a directory
  (`follow.offsets`) rather than walking the tree again on every call; `walk_jsonl_files` is only the
  fallback for a test double with no live `Follow`.
- **Rotation.** `deliver()` calls `rotate(id)` first: `first_line(file)` is a small bounded read that
  decides, from the inbox's own first line alone, whether a rotation is even due (the common case —
  same month — costs nothing more). Once a month, the part every FRESH cursor (`age_ms(s.at) <
  7 days`; a cursor stale 7+ days no longer pins it) has already read moves to
  `logs/inbox/archive/<id>-<YYYY-MM>.jsonl` (appended, never overwritten); the live file keeps only
  what some fresh cursor has not read, and every cursor rebases to the shorter file.

- **At-least-once (ask 1, 2026-12-07).** Every `updates`/`read()` answer carries `next` — an opaque
  token of `{offset, follows}` (`encode_pos`/`decode_pos`, base64) for the position right after the
  last line returned. With no `after`, the stored cursor still moves on read, same as always (fine
  for a caller that is still there). Passing `after: <next from your previous call>` acknowledges
  everything up to there: the stored cursor is set to `after` FIRST, then the read runs against a
  disposable copy and never advances the stored cursor itself — the same lines come back until a
  later `after` acks them, so a repeat is harmless and a loss is not. `updates()`'s `opts.gone?.()`
  check is the stopgap for the no-`after` path: if the caller's connection is already closed when the
  `wait_s` wait ends, the second `read()` is skipped outright, so a line that landed during the wait
  is never consumed by a read nobody can receive. `gone` is wired in by the caller's door
  (`Servex/MCP.js`'s `post()`, `RemoteMCP.js`'s two `tools/call` paths), not by `External.js` itself.
  Proof: `node Servex/proof/updates-ack-proof.mjs`.

Tests: `RemoteMCP.test.mjs`'s "updates" block (steps 1, 2, 3, 5 and the budget/staleness fixes), and
`mark-strip.test.mjs` for step 4 below.

## The one line in `Agents.send()`

```js
send(id, text, note){
	const agent = this.live.get(id);
	if (agent && agent.state !== "stopped") return agent.send(text, note);
	if (this.external?.has?.(id)) return this.external.deliver(id, text, note);
	return this.wake(id).send(text, note);
}
```

`this.external` is set once, by `External.install()` itself (`this.servex.agents.external = this`)
— `Servex.js` only has to construct and install it, the same one-line shape every other module in
this dir uses (`Layers`, `Global`, `Cards`):

```js
this.external = new this.constructor.External({ servex: this }).install();
```

An external id is never in `live`, so `send()`'s first branch always falls through, and it has no
session `wake()` could reopen — checking `external.has(id)` before `wake()` is what keeps a real
send to a real external agent from ever reaching `wake()`'s "never got a session" throw.

## No duplicate "done" to an external parent

`Agents.wake_parent` (`Agents.js`, not this file's own fence, but the one place this matters) skips
re-sending a "done" report to a registered EXTERNAL parent when it is a byte-for-byte repeat of the
same child's last one to that parent, after stripping timestamps and ids (`mark-strip.js`'s
`strip_marks`) — and only when the report carries no "Next:" note (a sibling unblocking is always
new information). The skip drops only the MESSAGE; the task-dir `inbox.jsonl` line still writes,
same as any other "done". The skip is counted on the host (`this._dup_done_skips`), never logged
per occurrence. `strip_marks` lives in its own file, `mark-strip.js`, so it is testable with no
`@anthropic-ai/claude-agent-sdk` import (`Agents.js`'s own first line) in the way. Test:
`mark-strip.test.mjs` (the pure function) and `Follow-ack.test.mjs` (the real `wake_parent`).

## Policy: an external id messages, it does not spawn

`policy.js` reads a registered external id as `kind: "external"`. Any agent may message one, and
it may message anyone, like the owner's own tab. It may **not** spawn: `spawn()` refuses it,
because anything that can call `register_session` would otherwise get "spawn anything". A tab
that needs a spawn calls `spawn_agent` with no id of its own (as the owner) or asks
`mastermind-servex`. Proof: `policy.test.mjs`.

## What is not covered

**A Servex restart.** `Agents.revive()` (in `Agents.js`, outside this file's fence — that file may
only be touched on its send path) walks every registry row that is not live, and reopens the ones
it judges were alive a moment ago. An external row has no `agent-<id>.jsonl` log for it to check —
its lines go to `inbox/`, a different file — so `revive()` cannot tell "still alive elsewhere" from
"gone", and buries it as `gone`. The row still keeps its `session_id` and `kind: "external"`, so
calling `register_session` again fully restores it; a tab that already re-arms its Monitor every
turn can re-register in the same breath. Left for whichever task next opens `revive()` — teaching
it a third kind (live / revivable-by-resume / external-reregisters-itself) is a few lines there,
not here.

## Files

`External.js` (the class: registration, the inbox, `updates`/`cursors_file`/`followed_lines`/
`rotate`) · `External.test.mjs` (fakes `cards`/`mcp`/`log`, but a REAL `Agents` host with a scratch
registry dir, so the test proves the actual `send()` hook) · [`mark-strip.js`](../mark-strip.js)
(`strip_marks`, its own file so it tests without the SDK import) · `mark-strip.test.mjs` · the one
line in [`Agents.js`](../Agents.js)'s `send()`, and the duplicate-done check in its `wake_parent` ·
the one install line in [`Servex.js`](../../Servex.js). The `updates`/follow/rotation mechanics are
also proved by `Servex/ext/remote/RemoteMCP.test.mjs` (the remote door's own test) and
`Follow-ack.test.mjs`; the fuller account of what the voice door does with `updates` is
[`Servex/ext/remote/doc/catch-up.md`](../../ext/remote/doc/catch-up.md).
