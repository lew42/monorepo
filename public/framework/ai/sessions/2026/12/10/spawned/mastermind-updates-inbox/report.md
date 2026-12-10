# updates: each chat reads only its own messages, and no read moves another chat's place

**inbox** = the list of messages waiting for one caller (`logs/inbox/<caller>.jsonl` under Servex's home). **place** = the bookmark saying how far one reader has read it (`<caller>.cursors.json`, one entry per key).

## What was wrong (asks 1 and 2)

- **One shared place.** `updates` keyed a call by its `conversation`, else by `ctx.session.id`: the caller's current voice record. For `voice-app`, that record was `cloud-voice-mcp-tool-diet`, bound on 2026-11-19 to conversation `session_01SYB8YjxX1FJysQykB533MD`. A bound record never expired, so every bare `voice-app` call for three weeks was filed in that record and read through its one place. The 2026-12-10 text chat inherited its ~500 unread lines, and its two reads moved that place 100 lines for every other bare chat.
- **The rebuild landed but relied on the caller.** The per-conversation place (2026-11-09) and the minted caller names (2026-12-07) only work when a chat passes `conversation` or registers without `as`. The `as` description offered "the literal voice-app", so this chat used it.
- **The backlog.** 861 of the 1,642 lines were `minion-mouse-variants` and `minion-mouse-species` answering `servex-heartbeat` status checks every ~7 minutes (2026-12-08 to 12-10). Their tasks never closed, so the heartbeat kept asking. The duplicate filter in `wake_parent` missed them because the wording changed each time.

## What changed (asks 3 and 5): commit on `worktree/updates-inbox`

- **No shared place.** [External.js](/Servex/agents/External.js) `read()`: a shared caller (`voice-app`) with no conversation has no stored place. It gets the last 30 minutes (or reads on from `after`) and saves nothing.
- **`conversation` on any call.** [RemoteMCP.js](/Servex/ext/remote/RemoteMCP.js) `take_conversation()` reads a top-level `conversation` on every tool, like `as`, and binds it to the connection. A long gap now ends even a bound record for a call that names no conversation.
- **A child reaches its spawner.** `spawn_agent` stores the spawning chat as the child's `parent_conversation` (registry row, so a revive keeps it). [Agents.js](/Servex/agents/Agents.js) `conversation_of()` stamps the child's messages to that parent, and `read()` passes over a line stamped for another conversation. The parent name stays `voice-app`: renaming it would split the owner's voice app from its old children, and the stamp gives the same result.
- **Heartbeat answers are not news.** A turn that only answered a status check no longer reaches the parent (`quiet_check`, tagged per turn like followed lines); the task's `inbox.jsonl` still gets it. The paid turns themselves: [ai/todo.md](/framework/ai/todo.md), 2026-12-10.
- **Descriptions** (`updates`, `as`, `conversation`, INSTRUCTIONS block 2) and [cloud-voice-agent.md](/Servex/ext/remote/doc/cloud-voice-agent.md), "How to call `updates`".
- **Tests:** [RemoteMCP.test.mjs](/Servex/ext/remote/RemoteMCP.test.mjs) ("shared name, no conversation"), [Follow-ack.test.mjs](/Servex/agents/Follow-ack.test.mjs) (check turns, mid-turn check, `conversation_of`).

## The two reads of 2026-12-10 (ask 4)

They moved one place only: key `cloud-voice-mcp-tool-diet`, from byte 824990 (line 1138) to 855861 (line 1238). The other 31 places were untouched. The 100 lines were 89 idle answers and 11 real 2026-12-08 reports (`minion-model-modes`, `mastermind-generations`). Restored to 824990; the file before the restore is `logs/inbox/voice-app.cursors.json.bak-2026-12-10`. Nothing was deleted.

## Caveats

- A minted `voice-xxxx` caller that passes no conversation was keyed by its record before; it is keyed by its name now, so it would re-read its own inbox once. None has ever been minted (`remote.callers.json` does not exist), so nobody is affected today.
- A `voice-app` call with neither `conversation` nor `after` sees only 30 minutes, so a slow child's reply can fall outside that window. Pass `after` or `conversation`.
- A read with no place cannot tell chats apart, so it sees every line of its window, including other chats' children.
