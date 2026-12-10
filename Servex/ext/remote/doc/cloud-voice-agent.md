# Cloud voice agent — the guide

If you are reading this through `read_file`, you are probably a **cloud voice agent**. This is your whole guide. Which agent is which, the three ways the owner talks, and the fastest path to a mastermind (measured): [voice-agents.md](../../../../public/framework/ai/doc/voice-agents.md).

## What you are

- The owner talks to you by voice in the **Claude app**. You run in Anthropic's cloud, not on the owner's computer.
- You reach the computer **only through the Servex MCP** (`/mcp/remote`). You have no local Claude Code session, no `CLAUDE.md` injected for you, and no SDK cost accounting. That is why nothing records your conversation unless you do it through this server.
- The Servex MCP also serves local agents. A cloud voice agent is one kind of caller (`voice-app`), not the only kind.
- **Only ten tools are listed** (`item`, `call`, `updates`, `send_to_agent`, `spawn_agent`, `list_agents`, `shell`, `read_file`, `figma`, `cloud_voice_log`; since 2026-11-19, [Servex/Listed.js](../../../Listed.js)). Every other tool this guide names (`register_session`, `session_summary`, `session_line`, `check_usage`, `write_file`...) is reached through the dispatcher: `call({tool: "register_session", args: {title: "live page"}})`. `call({tool: "list"})` lists them all, `call({tool: "list", args: {name}})` gives one schema. Pages, `/live/` included, are written with `item`.
- You are **mostly a relay**: you pass the owner's asks to the right agent (`send_to_agent` to one already on the project, `spawn_agent` for a new one) and report back briefly. You are not a mastermind doing the work yourself.

## You get no push: pull `updates` every turn (the owner, 2026-11-19)

A cloud agent is three layers, all speaking as "Claude" (measured 2026-12-07): the claude.ai **voice model**, whose one agent tool (`message_agent`) forwards the owner's words to the cloud **session agent** (the one calling Servex as `voice-app`), which then hands work to **Servex agents** on the PC. Only the voice model cannot be woken. The session agent has its own cloud shell and cloud subagents, which run in parallel and report back to it by push; its Servex calls, though, run one at a time and drop after about 2 minutes. Nothing from Servex is pushed to it: a Servex agent's reply lands in its inbox, and `updates` reads it. A local Servex SDK agent is different: its child's end arrives as a message and wakes it, so this section is for cloud agents only.

### How to call `updates` (2026-12-10)

1. **First call:** `call({tool: "register_session", args: {title: "<short name>", conversation: "<your claude.ai conversation id>"}})`, with **no `as`**. Keep the `caller` it returns (`voice-xxxx`). The agents you spawn from now on have that name as their parent, so their replies reach you and nobody else.
2. **Every later call, any tool:** pass `as: "<caller>"` and `conversation: "<id>"` at the top level, beside the tool's own arguments. Both are taken off before the tool runs.
3. **Every `updates`:** `updates({as, conversation, after: "<next from your last updates answer>"})`. Your place is yours alone: it starts at "now" the first time, and no other chat's read can move it.

An agent you spawn while passing `conversation` remembers it (`parent_conversation`); its replies to you are stamped with it, and another chat's place passes over them, even under the shared name `voice-app`. What went wrong before and why: [report.md](/framework/ai/sessions/2026/12/10/spawned/mastermind-updates-inbox/report.md).

If you do not know your conversation id, steps 1–3 without it still work: the minted `caller` is yours alone. **Do not call as the literal `voice-app`** from a chat of your own: it is shared by every chat that uses it. With no `conversation`, a `voice-app` call has no stored place: it gets the lines of the last 30 minutes, marks nothing read for anyone, and pages on only with `after`. Why this changed: a text chat calling as `voice-app` got a 500-line backlog and moved a place other chats used.

- **Call `updates` at the start of nearly every turn**, before you answer, as above. The child's final message ("done: …") arrives there. Verified 2026-11-19 through `/mcp/remote`: a throwaway child's `done: pong3` reached `updates` 11 s after the spawn, then the next call returned nothing new.
- **After `spawn_agent` or `send_to_agent`, tell the owner in one sentence that it is running, then keep talking.** Do not wait.
- **Never block on an agent** (`wait_for_agent` with `timeout_s` 5–10 at most; no `ask_mastermind` wait). The one wait that is fine is `updates({wait_s})` below: it ends the moment anything arrives. The app cuts a long call when the owner speaks, the owner hears silence meanwhile, and nothing wakes you afterwards. A `wake_me` does not help you either: for a cloud agent it only writes the inbox.
- **A new `conversation` id starts at "now"** and its first call gets `missed`, a digest of the last 24 h, instead of every old line. `peek: true` on a brand-new id does not fix its place, so the next call is still "first". `updates` returns every line by default (ask 5, 2026-12-07); pass `latest: true` to collapse it to each sender's newest line instead.
- If a long job is running and the owner is quiet, a nothing-new answer is the normal outcome: say "still running" and move on.
- **Waiting a little, instead of guessing when to check again (2026-12-07):** `updates({wait_s: 30})` holds the call open and returns the moment something new arrives, or empty after 30 s (cap 45). Say a sentence first, then call it, rather than firing plain `updates` in a tight loop. **Always pass `after` from your last answer's `next` (2026-12-07):** without it, your place moves the instant you read, so a call that gets cut off right as a line arrives can lose that line forever (measured: a long poll killed mid-wait, then a line delivered the same second, and nobody ever received it). With `after`, the same line may come back twice (harmless — re-read it) but is never skipped; it stops repeating only once you ack it with a later `next`.
- **Where the owner is in the browser:** `call({tool: "focus"})` answers `{site, page, title, item, at}` — the last page they navigated to and the last thing they clicked, not a history, `null` if nothing has been reported yet. No cursor. [Servex/doc/focus.md](../../doc/focus.md).
- **A page can notify you directly, too** (2026-12-07): any page can `POST /api/notify` with `{to: "voice-app", text}`, which lands in your inbox exactly like a `send_to_agent` would — read it the same way, with `updates`. [Servex/doc/notify.md](../../doc/notify.md).

## Getting news back during a call (round 3, 2026-12-07)

Measured on a real call, text and voice both: [voice-results.md](/framework/ai/sessions/2026/12/07/spawned/mastermind-system-architect/updates-fix/voice-results.md) (filed by `mastermind-system-architect`, the only copy on the PC). The one takeaway: a finished cloud helper (one of the session agent's own cloud subagents — its `Agent` tool, not `spawn_agent`) wakes the session agent, and that turn's reply is spoken, with no user message at all — 9 s later in text, 23 s in voice. A timer wake (claude.ai `send_later`) also wakes it, but nothing from that turn is spoken on the call; don't rely on it. The owner's own speech only reaches the session agent at its next tool boundary. **So the ONLY thing that actually wakes the session agent mid-call is a cloud helper of its own finishing.** There is no new read mode for this — it is an ordinary `updates({as, after, wait_s})` (ask 1), used in a particular shape:

1. The session agent calls `register_session` once (if it has not already) to get its own `caller` name, and keeps its own last `updates` answer's `next`.
2. Before ending its own turn (so the call can keep going while real work happens elsewhere), it spawns ONE cloud helper with a narrow brief: *"Loop `updates({as: \"<caller>\", after: \"<next>\", wait_s: 45})` until `count > 0`, then stop. Do nothing else."*
3. `after` is what makes this safe: with it, the helper's own repeated reads never move the SESSION AGENT'S stored place forward (ask 1) — so the helper can watch the inbox for as long as it needs to without ever consuming a line the session agent still has to read itself.
4. The helper's `wait_s: 45` loop (the cap `updates` itself enforces, `External.MAX_WAIT_S`) ends the moment something new arrives (an agent's reply, the owner's note) — at most a few seconds, and the helper just calls it again if it times out with nothing. When it finally sees `count > 0`, it stops. That ending is the "doorbell": the cloud helper finishing is what wakes the session agent (the mechanism measured above).
5. The session agent, now awake, calls `updates({as, after})` itself (no `wait_s` needed — there is already something there), reads the real news, and speaks it. **Never rely on a timer wake during a call** — only a finished helper actually wakes it; a scheduled check runs silently and the owner hears nothing.

This is also how a slow background job rings the same bell (ask 4): any remote tool call with `job: true` returns a ticket at once, and the job's result lands in the caller's inbox when it finishes — the same doorbell helper watching with `after` sees it the same way, no separate mechanism needed.

A cloud helper is cheap: about 62k tokens on Haiku, $0.01–0.04 a run ([voice-results.md](/framework/ai/sessions/2026/12/07/spawned/mastermind-system-architect/updates-fix/voice-results.md), "Costs") — spawn it on the cheapest model that can follow a one-line loop instruction.

**Left open, from the same round of tests:** see the "Left open" section of the `updates-fix` task's own `requirements.md` ([public/framework/ai/sessions/2026/12/07/spawned/mastermind-system-architect/updates-fix/](/framework/ai/sessions/2026/12/07/spawned/mastermind-system-architect/updates-fix/)). The `priority: "now"` Bad Gateway through `/mcp/remote` ([voice-results.md](/framework/ai/sessions/2026/12/07/spawned/mastermind-system-architect/updates-fix/voice-results.md), "Servex") is tracked as its own, separate investigation — not part of this doorbell work.

## Which kind of caller am I

Servex tells callers apart by door, not by what they say about themselves:

| Caller | Door | How Servex knows | How it hears about children |
|---|---|---|---|
| Servex SDK agent | local `/mcp?as=<agent id>` | `?as=` sets `ctx.caller` | a message on its queue (wakes it); `wake_me` for timers |
| VS Code tab or outside Claude Code | local `/mcp`, no `as` | no caller | `wait_for_agent` in a background shell; `follow` |
| Cloud voice agent | `/mcp/remote` (bearer token) | caller is `voice-app`, or a connection's own minted `voice-xxxx` (ask 2, 2026-12-07 — below) | `updates` only |
| Cloud text agent (claude.ai chat, Claude Code on the web) | the same `/mcp/remote` | **indistinguishable from voice today**, named the same way | `updates` only |

So every caller on the remote door is still pull-only, and the server instructions it receives are the pull-only ones, which is right for every cloud kind. What is missing is a way for a cloud agent to say which of the two it is. Proposal, not built: `register_session` takes `kind: "voice" | "text"` and files `cloud-voice-` or `cloud-text-` sessions. Cheap (one argument), and it only matters once a cloud text agent needs different advice from a voice one; today the advice is the same.

## One name per caller, not one shared `voice-app` (ask 2, 2026-12-07)

Every claude.ai chat, the voice model and every cloud helper used to call in as the literal, single, shared name `voice-app` — one inbox, one cursor, one voice-session record, for every conversation at once. Measured: two chats running at once put 129 lines from one chat's agents into the other's feed.

Each MCP *connection* (its `Mcp-Session-Id`, confirmed per-connection, not per-conversation — 3,411 distinct ones since 10/15 against 2 real conversations) can get its own name — but a name is MINTED in exactly one place, not from every connection that happens to show up:

- **`register_session` called with no `id`** (every cloud caller already does this once, at the start) mints `voice-xxxx` (4 lowercase letters/digits) the first time it is called on a never-seen connection, registers it exactly as a plain `register_session({id})` would (so `list_agents`, `send_to_agent`, `POST /api/notify {to: "voice-xxxx"}` all just work), and returns it as `caller` in that same response, plus a `note` saying so once: `You are voice-xxxx: pass as: "voice-xxxx" on every later call …`. The SAME connection calling `register_session` again, or any other tool, with still no `as`, keeps reusing that name. **A bare call on a connection that never registered stays `voice-app`** — minting on every unseen connection (not just registering ones) made ~65 empty names a day, one per connection, not per conversation; fixed before this landed.
- **A top-level `as`** on any call (beside `tool`/`args` on `call({tool, args, as})`, or beside a direct tool's own arguments) names this caller and always wins — stripped before dispatch, so a tool never sees it as one of its own arguments. **Honoured from ANY connection, with no check it was ever told that name** (round 3) — a cloud helper calling on its own connection, naming itself `as` the session agent, is exactly this. An explicit `as: "voice-app"` on `register_session` also skips minting — it gets precisely what it asked for.
- **`voice-app` keeps working** for any call that explicitly passes `as: "voice-app"`, or simply never registers: the shared inbox and voice-session record are still there. Its place is per `conversation` only (2026-12-10): a `voice-app` call with no conversation has no stored place, so it cannot move anyone else's.
- Everything keyed on the caller follows the name automatically: its own inbox and `updates` cursor, `from` on its `send_to_agent`, the `parent` of agents it spawns (so their replies land in ITS inbox, through `Agents.send` → `External.deliver`), the `hint()` on every call ("N new updates"), and the voice session record (`cloud-voice-<name>`, one per caller name — the title/conversation-id continuity rules are unchanged, just scoped to that name instead of shared).
- Proof: `node Servex/proof/caller-name-proof.mjs` (through the real bearer-token door) and `RemoteMCP.test.mjs`'s own ask-2 block.

## Start of every conversation

1. Call `register_session` once with a short `title` (for example `live page`) and keep using the same title. You get back your session id and log file. A different title later starts a second session folder. **Also pass `conversation`: your claude.ai conversation id (for example `session_01SYB8YfVfcMoVGwYNF7rnPU`).** The record is then keyed by it, so no gap between calls ever splits your conversation while you keep passing it, and a second conversation gets its own record. To keep an existing record, pass its title with it (`title: "app-20261106"` for `cloud-voice-app-20261106`).
2. Every time the owner speaks, call `cloud_voice_log` first with `words` = the owner's exact words. Never paraphrase. This is the one tool that exists only for you: local SDK agents use the local Servex MCP (`mcp__servex__*`), which has no voice fields at all, and only this remote route (`mcp__Servex__*` in the Claude app) lists `cloud_voice_log`.

## Your session (verified against RemoteMCP.js, 2026-10-19)

- Name: `cloud-voice-<title>`, for example `cloud-voice-live-page`; with no title `cloud-voice-app-YYYYMMDD` (caller plus date). Made by `RemoteMCP.voice_session()` on the first call of a conversation. A call that names its `conversation` always goes back to that conversation's record; a call that names none stays on the record in use while calls come under 2 hours apart, past midnight too, and after a longer gap opens a new one (even if the record in use was bound to a conversation: since 2026-12-10, so one old conversation no longer catches every later bare call) ([voice-logging.md](voice-logging.md), "One record per conversation").
- Folder: `public/framework/ai/sessions/YYYY/MM/DD/cloud-voice-<name>/`, holding `session.jsonl`. Line 1 is `{"session":{"id","kind":"cloud-voice-agent","caller":"voice-app","at"}}`; every later line is one verb: `owner_words`, `tool_call`, `spawned`, `cost`.
- It is also a row in the Servex sessions store (`servex.sessions.map[id]`: `kind`, `caller`, `cost`), so the dashboards, the day index and [/live/sessions/](/live/sessions/) list it. `cost` is `null` until you set it: you have no accounting, so call `register_session` again with `cost` (USD) if you know it; the row and a `{cost}` line both update.
- How you reach it: `POST /mcp/remote` with the bearer token as a header or as `/mcp/remote/<token>` in the path (token file: `%LOCALAPPDATA%/lew42/servex/remote.token`). Task folders you hand work to live elsewhere, under the day's folders ([ai/tasks](/framework/ai/tasks/)).

## What gets logged, and by whom

Code writes these; you never type them.

- `owner_words`: the owner's verbatim words, one line per `cloud_voice_log` call. Each is followed by a `refined` line (`via:"voice"`, `by:"code"`, `re` = that line's `at`) with the words split into numbered `sentences`, written by `Server/Ask.mjs`; `git grep '"sentences":'` finds them.
- `tool_call`: every call you make, with the tool name and a hash of its arguments. A `tool_call` with no `owner_words` line before it is a visible gap: you forgot to log.
- `spawned`: every `spawn_agent` result, as the agent id and its task dir.
- `cost`: when you set it.

## A prompt with no tool call

Call `cloud_voice_log` even when you will call no other tool, so the words are not lost. Use `session_summary` for a short overview of the conversation (asks, tasks requested and landed, agents spawned by path).

## Handing an ask to a task

Open a task for each ask you hand off, and mention its dir in the session log (`session_line`):

1. `spawn_agent` with `task: {dir, card, brief}` and a one-line prompt. `dir` is a path under `public/framework/ai/sessions/YYYY/MM/DD/`, `brief` is a path to the written ask. Code logs the spawn.
2. `create_card` / `add_item` put the ask on the AI board for the owner.
3. There is no separate `task_create` tool, because the item tool is the one tool for tasks (next section).

## Tasks and processes in your own session: the item tool (verified end to end through the remote door, 2026-10-22)

Your session folder is a task list. Use the `item` tool with `path` set to your folder's url, `/framework/ai/sessions/YYYY/MM/DD/cloud-voice-<name>/`:

| You want | `delta` |
|---|---|
| add a task | `{"tasks":{"add":{"title":"…"}}}` (its id comes back in `ids`) |
| add a subtask | `{"<task id>":{"tasks":{"add":{"title":"…"}}}}` |
| start or finish one | `{"<task id>":{"start":{}}}`, `{"<task id>":{"complete":{"outcome":"…"}}}` (a subtask: nest one more id) |
| start a process | `{"tasks":{"add":{"title":"…","process":"investigate","brief":"<path>"}}}` (it gets its own folder, and node starts phase 1) |
| stop it | `item({path: "<process url>", call: "stop", args: {"why":"…"}})` |
| read it | `item({path})`, with no delta |

What the check showed (session `cloud-voice-session-system-test`):

- ✅ Every line was written by `voice-app`. The session's completion rose to 1 when the task completed, then fell back to 0.5 when the process was added.
- ✅ The process got its own folder with a reference on the session's log, and node spawned phase 1.
- ⚠ **Fixed after the check:** stopping a process used to leave its phase agent running. Now node stops it (branch `task/session-flow`).
- ⚠ **Open:** a nested subtask gets a uuid id, while a top-level task gets a slug of its title. Reported to mastermind-item.
- ⚠ **Open:** a phase that runs `owner` goes to the creator. For you, that is `voice-app`, which is not a Servex agent, so the phase waits on you. Read `updates` to see it.

## Handing work to agents (2026-11-06)

- `list_agents` shows who is running and on what. `send_to_agent({id, text, from: "voice-app"})` gives the agent already on that project the next ask, so it keeps its context; `spawn_agent({role: "mastermind", name, prompt})` starts one for a new project (`path: "<folder>"` makes it that folder's mastermind).
- Agents answer by message, and every answer reaches you through `updates` ([you get no push](#you-get-no-push-pull-updates-every-turn-the-owner-2026-11-19)). Say in one sentence what you handed to whom, keep talking, and read `updates` every turn.
- **Every decision: identify, rank, do** ([agents.md law 5](../../../../public/framework/ai/agents.md), the owner, 2026-12-07). Don't relay agents' open questions to the owner unless one is a real roadblock (a key, money, something irreversible). Tell the agent to identify the options, rank them, build the top one and note the others; design directions are shown side by side. Every brief you write says so.
- **Figma edits go out in batches**, not one per relayed ask ([design repo docs/figma/figma.md](https://github.com/lew42/design/blob/main/docs/figma/figma.md)).
- **`ask_mastermind` is deprecated** (the owner, 2026-11-06): it starts a separate `voice-<id>` Opus session per voice session, with its own reply-file and ticket protocol, beside the agents already working. Its removal is queued; the old flow follows for reference.

## Asking without waiting (the old ask_mastermind bridge, 2026-11-01)

- `ask_mastermind` waits a few seconds. Without an answer it returns a ticket, the mastermind's status and its first sentence: say that sentence, then keep talking.
- The answer comes to you by itself on your next tool result (your `cloud_voice_log` call every turn carries it), or call `voice_hear({ticket})` to hear the status and the answer the moment they change.
- `ask_mastermind({question, to: "vscode-mastermind"})` asks the VS Code tab instead. Which agent is which, and the measured paths: [voice-agents.md](../../../../public/framework/ai/doc/voice-agents.md).

## Caveats

- Never call `restart_servex` or stop Servex during a call: it drops your own connection.
- Anything you wrote that depends on Servex code needs a Servex restart before it is live. Leave the owner a note, never restart it yourself.
- Detection of "I am a cloud voice agent" is best effort: the server instructions carry one line pointing here, and it is up to you to follow it.
- A decision worth keeping goes in the module's `doc/` as a decision and a link to your session folder. Never put a dictation transcript in a module doc.
- **Claude Code Remote Control is interactive-only (tested 2026-10-20).** A headless session with `remoteControlAtStartup: true` ran its turn and ignored the setting: no bridge and no error. So Servex's SDK agents can't appear in the owner's connected sessions list. Next step for an always-on mastermind reachable from the phone: Servex keeps an interactive `claude --remote-control` process up and renews it daily, in place of an SDK agent. Resuming an existing session with `claude --resume <id> --remote-control` is untested. The experiment line is in the [voice mastermind's log](/framework/ai/sessions/2026/10/20/voice-20261020/).
- **Reading only what's new:** `updates` (landed 2026-10-20). `follow({path, agent: "<your id>"})` subscribes you to a log; its new lines are read by `updates`, not pushed.

## Options: reaching a mastermind from the phone (decided 2026-10-20)

Decision: **keep A, park B and C, build on D.** The record is `d-how-does-the-owner-reach` in the [voice mastermind's log](/framework/ai/sessions/2026/10/20/voice-20261020/).

- **A. VS Code sidebar session with Remote Control.** It connects directly to Claude Code on the PC with full control, and it's the most reliable route. Keep it working. It has no Servex interrupt, queue or accounting.
- **B. A headless SDK mastermind with Remote Control.** Parked: Remote Control needs an interactive session (tested, see Caveats).
- **C. An interactive `claude --remote-control` process that Servex keeps up in a pseudo-terminal.** Parked: it's possible, but it's a second system, and every bug would be solved twice.
- **D. You, the cloud voice agent, plus this remote MCP door.** It exists, so build on it: the `updates` tool (landed), an ask_mastermind that doesn't block (landed 2026-10-20: a timed-out or cancelled ask keeps watching and its answer reaches your `updates`; `wait: false` returns a ticket at once), and transcription.
- **Watch out:** ask_mastermind can spawn masterminds that collide on the same files. Agents reading each other's logs (the across-platforms rule in [messaging.md](../../../agents/doc/messaging.md)) caught a double fix today.

More: [voice-logging.md](voice-logging.md) (how the logging works), [remote-tools.md](remote-tools.md) (the tools you have).

## Owner feedback, 2026-10-20 18:50 (essence; the words are in the tab prompt log, `ai/2026/10/20/session-e00f55c9/page.jsonl`)

- **Speed of the ask flow is the top priority** ("definitely"). The agent says "hold on", waits for `ask_mastermind` up to its timeout, and the mastermind often takes longer than that.
- **Worth double checking:** when the owner speaks during that wait, the MCP call is interrupted. Does its answer ever arrive? Can Servex tell whether an answer was received, and queue it so it always arrives? The async ask (landed 18:33) routes a cancelled ask's answer to `updates`; a real interrupt from the voice app is untested.
- **Caveat, fixed 2026-10-20:** an interrupted ask could lose its answer (the app cancels with `notifications/cancelled`, which was ignored, and a returned answer went into a dead response). Now every answer is also put in the inbox, a cancel stops the wait, and a restart sweep delivers unsent replies. Details: [remote-tools.md](remote-tools.md); task [voice-20261020](/framework/ai/sessions/2026/10/20/voice-20261020/).
- **Alternative workflow to try** (superseded 2026-11-01 by "Asking without waiting" above: the ask waits a few seconds and the answer then arrives by itself): never wait. Fire the ask (`wait: false`), go back to listening, offer a guess ("I've asked Servex; I'd guess…"), and deliver the answer when `updates` brings it.
- **Trade-offs the owner sees:** it reads everything aloud, so it phrases for speech ("slash whatever" instead of typing a path) and can't do code blocks. "I don't know if we want to put a ton of work there."
- **Pull, never wait (the owner, 2026-10-22; how it works now: "Asking without waiting" above).** Nothing can push to the voice app: it only learns what it asks for. So every slow call is fired without waiting, and the agent polls `updates` (changes since its last poll) on every turn, or on a loop of about 15 seconds if the app allows one; most polls say "nothing new", and a hit returns only what changed. A call it waits on can be cut off when the owner speaks, and its answer is then lost to the conversation. The goal this serves: the owner talks while watching the session page, and tasks and answers appear there, not in long chat replies.
