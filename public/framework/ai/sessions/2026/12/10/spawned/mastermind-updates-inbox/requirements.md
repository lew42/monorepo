# updates: every caller gets only its own messages; no reader consumes another's

**Result:** a shared name (`voice-app`) with no conversation now reads the last 30 minutes and saves nothing, so no chat can consume another chat's messages. A chat that passes its conversation (or registers its own name) gets its own place, starting at "now".

Budget: $15. Brief from a cloud text chat (2026-12-10), relayed to @mastermind-updates-inbox.

## What happened

Two words first: the **inbox** is the list of messages waiting for one caller; the **place** is the bookmark saying how far that caller has read.

A claude.ai text chat called `spawn_agent`, `shell` and `updates` with `as: "voice-app"` and no `conversation` or `after`. Every result said "~500 new updates for you"; two `updates({latest: true})` calls returned 50 stale 2026-12-08 lines each (mostly "done: idle" heartbeat answers). The report it needed, from `minion-tts-model`, was buried. Its reads may have moved the shared voice-app place for every other chat.

## Asks (numbered = the acceptance test)

- [x] 1. **How the place is keyed, and why the rebuild missed.** A bare `voice-app` call was keyed by its current voice record, which was stuck on one 2026-11-19 conversation, so every later bare chat shared that one place and its backlog. Evidence: the root-cause `log` line in [session.jsonl](session.jsonl); the dropped fallback in [External.js](/Servex/agents/External.js) `read()`.
- [x] 2. **Why the backlog builds up.** 861 of 1,642 inbox lines were two idle minions answering heartbeat status checks. Those answers no longer reach the parent: [Agents.js](/Servex/agents/Agents.js) `quiet_check`, proven by [Follow-ack.test.mjs](/Servex/agents/Follow-ack.test.mjs). The paid turns themselves are queued in [ai/todo.md](/framework/ai/todo.md) (2026-12-10 line).
- [x] 3. **Own place per conversation; reads never destructive.** [External.js](/Servex/agents/External.js) `read()` and [RemoteMCP.js](/Servex/ext/remote/RemoteMCP.js) `take_conversation()`, proven by the "shared name, no conversation" block in [RemoteMCP.test.mjs](/Servex/ext/remote/RemoteMCP.test.mjs). A child's reply reaches only the chat that spawned it: `spawn_agent` stores that chat as `parent_conversation` ([tools.js](/Servex/agents/tools.js), kept on the row by [Registry.js](/Servex/agents/Registry.js)), [Agents.js](/Servex/agents/Agents.js) `conversation_of()` stamps the child's messages, and `read()` passes over another chat's lines; proven in both tests. The `parent` name stays `voice-app` (renaming it would split the owner's voice app from its old children; the stamp gives the same result): [report.md](report.md).
- [x] 4. **Today's two reads.** They moved one place only, by 100 lines (11 of them real 12-08 reports); the other 31 places were untouched. Done: restored to its earlier spot, with a backup `voice-app.cursors.json.bak-2026-12-10` beside it (`log` line in [session.jsonl](session.jsonl)).
- [x] 5. **Fix, test, descriptions.** Commits `a68a9d1d7f` and `fd3f242b88` on `worktree/updates-inbox`; the full account is [report.md](report.md); the docs say exactly what to pass: [cloud-voice-agent.md](/Servex/ext/remote/doc/cloud-voice-agent.md), "How to call `updates`".

Ask the owner before deleting any inbox data. (Nothing was deleted.)

## Plan (what was built, branch `worktree/updates-inbox`, commits `a68a9d1d7f` and `fd3f242b88`)

- [External.js](/Servex/agents/External.js) `read()`: the place is keyed by `conversation`, else by the caller, unless the caller is shared (`voice-app`): then there is no stored place. A read with no place gets the last 30 minutes (or reads on from `after`) and saves nothing. The old fallback key, `ctx.session.id`, is dropped.
- [RemoteMCP.js](/Servex/ext/remote/RemoteMCP.js): a top-level `conversation` is read on any call (like `as`), bound to the connection, and stripped from tools that don't declare it; the hint uses the same place; a long gap ends even a conversation-bound voice record for a call that names none.
- Spawner routing: `spawn_agent` stores `parent_conversation` ([tools.js](/Servex/agents/tools.js), [Registry.js](/Servex/agents/Registry.js)); [Agents.js](/Servex/agents/Agents.js) `conversation_of()` stamps the child's messages to that parent; [External.js](/Servex/agents/External.js) `for_me()` hides them from other conversations' places.
- [Agents.js](/Servex/agents/Agents.js): a turn that only answered a `servex-heartbeat` status check does not wake (or write to) the parent; the task's `inbox.jsonl` still gets it.
- Descriptions (`updates`, `as`, `conversation`, INSTRUCTIONS block 2) and the docs [cloud-voice-agent.md](/Servex/ext/remote/doc/cloud-voice-agent.md), [catch-up.md](/Servex/ext/remote/doc/catch-up.md), [voice-logging.md](/Servex/ext/remote/doc/voice-logging.md).
- Tests: [RemoteMCP.test.mjs](/Servex/ext/remote/RemoteMCP.test.mjs) (new "shared name, no conversation" block), [Follow-ack.test.mjs](/Servex/agents/Follow-ack.test.mjs) (heartbeat-check turns).
