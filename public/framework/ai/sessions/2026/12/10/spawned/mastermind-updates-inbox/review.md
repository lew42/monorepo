verdict: fix
1. [fix] `Servex/agents/doc/external.md:54` is now stale. It still says the cursor key falls back from `conversation` to `ctx.session.id` and then to the caller. It says nothing about a shared caller with no conversation having no stored place (`RECENT_MS`, nothing saved), or about lines stamped with a `conversation` that only that chat's place shows (`for_me`). This is the agents module's own doc for `External.read`, so it must match the new code.
2. [fix] `requirements.md` no longer matches the branch. Ask 3 says "The spawn's parent was not the cause, so it is unchanged", and the Plan cites only commit `a68a9d1d7f`. The second commit `fd3f242b88` adds `parent_conversation` (`Agents.conversation_of`, `Registry.js:55,76`, `tools.js:442`, `External.for_me`), and `report.md` describes it. A fresh agent reading the brief alone would not know that the child-reply stamping exists.
3. [note] The heartbeat-check quiet turn (`Agents.js` `quiet_check`) is not written up where its siblings are. `Servex/doc/restart.md:46` documents `quiet_revive` and `quiet_follow`; one sentence there about `quiet_check` would keep the three together.
4. [note] A read with no place (a `voice-app` call with no conversation) still shows lines stamped for another chat: `External.js` `for_me` returns true when `!conversation`, and the test asserts this at `RemoteMCP.test.mjs` "a placeless read cannot tell chats apart". That read consumes nothing, so ask 3 is met. But the task title, "every caller gets only its own messages", holds only for a chat that passes `conversation`, which the docs say.
5. [note] The `ai/todo.md` line from ask 2 (2026-12-10, heartbeat pulses idle children) is only an uncommitted edit in the main tree on `compliance/dev`. It is not on `worktree/updates-inbox`, so it has to be committed separately or it is lost.
6. [note] Tests run in the worktree (`C:/Code/lew42/worktrees/updates-inbox`, HEAD `fd3f242b88`): `Follow-ack.test.mjs`, `RemoteMCP.test.mjs`, `External.test.mjs` and `External.wait.test.mjs` all pass. Ask 4's backup `voice-app.cursors.json.bak-2026-12-10` exists in `%LOCALAPPDATA%/lew42/servex/logs/inbox/`. No minted `voice-xxxx` inbox exists yet, so dropping the `ctx.session.id` key cannot replay an old backlog for a minted caller.

## Requirements
- 1 "How the place is keyed, and why the rebuild missed" — yes — `report.md` "What was wrong"; `External.js` `read()` drops the `ctx.session.id` fallback (diff lines 110–121); `RemoteMCP.js` `voice_session` no longer exempts a bound record from the gap (diff 397)
- 2 "Why the backlog builds up" — yes — `Agents.js` `quiet_check` with the per-turn kind `"check"` in `Queue.push`; `Follow-ack.test.mjs` heartbeat block passes; the todo line exists but is uncommitted (note 5)
- 3 "Own place per conversation; reads never destructive" — yes — `External.read` stores nothing when `key` is null; `RemoteMCP.take_conversation`; the RemoteMCP.test "shared name, no conversation" block passes, including "no bare read wrote any cursor"
- 4 "Today's two reads" — yes — the backup file is present; the restore is logged in `session.jsonl` (per the brief)
- 5 "Fix, test, descriptions" — yes — `updates`/`as`/`conversation` descriptions, INSTRUCTIONS block 2, and `cloud-voice-agent.md` "How to call `updates`"; but `external.md` is stale (fix 1)
- New class or class change with live instances to watch — n/a (no new class; it extends `External`, `Agents` and `RemoteMCP`)

## Words
- Do the docs say plainly what a caller must pass? — yes — `cloud-voice-agent.md` steps 1–3
- Are the new descriptions and notes plain sentences, with no jargon left undefined? — yes — the `updates` description and the `note` text in `External.read`
- Is every doc that describes the changed behaviour current? — no — `Servex/agents/doc/external.md:54` (fix 1); `requirements.md` ask 3 (fix 2)
