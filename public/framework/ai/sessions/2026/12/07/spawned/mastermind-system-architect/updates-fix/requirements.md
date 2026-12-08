# Fix the update system for claude.ai callers (`updates`, inbox, remote instructions)

Budget: $15. Load the `minion` skill first. Sonnet, effort high. Parent: `mastermind-system-architect`.

Source: the owner approved this by voice (about 21:00 CST, 2026-12-07); the ask was relayed by voice-app, and every number below was measured that day through `/mcp/remote`.
Files: `Servex/agents/External.js` (inbox, cursors, `read`, `updates`), `Servex/ext/remote/RemoteMCP.js` (the claude.ai door, `INSTRUCTIONS`, `hint`, `voice_session`),
`Servex/agents/Jobs.js`, `Servex/Servex.js` (`POST /api/notify`, doc `Servex/doc/notify.md`), `Servex/ext/remote/doc/cloud-voice-agent.md`. Read `Servex/readme.md` and those files first.

Work in a worktree (`take_worktree`). **Do the asks in this order, one commit (or a few) per ask**, prove each on a PRIVATE Servex booted from the
worktree on other ports (pattern: `Servex/proof/notify-proof.mjs`, copy it), log the proof (command + output line) on your task, then
`send_to_agent` your parent one line per ask that is ready. Your parent reviews and merges; do not merge. **Never restart the live Servex**
(voice tests run until 21:45 CST, and only your parent restarts it). Never kill the dev server, never drive the owner's tabs, never `git stash`.
Every decision: identify, rank, do; name the choice and the alternatives in one line each in your log. Keep `External.test.mjs` /
`RemoteMCP` tests passing (find them: `ls Servex/**/*.test.mjs | grep -i "external\|remote\|jobs"`) and add checks for what you change.
Update the docs your change makes stale in the same commit.

## 1. Reads must not lose lines (most important)

Today `External.read()` saves the cursor before the caller has the data, and `updates({wait_s})` reads again after the wait even when the
caller has gone. Measured: a long poll on key `lp-test` began 23:34:13Z, the calling agent was killed about 23:34:35Z, a line delivered at
23:34:37Z moved `lp-test` to the end of the inbox in the same second, and nobody received the line.

Decided shape (at-least-once; a repeat is fine, a loss is not):
- Every `updates` answer carries `next`, the inbox position just after the last line it returned (an opaque string or number).
- A caller that passes `after: <next from its previous answer>` acknowledges up to there: the stored cursor moves to `after` FIRST, then the
  read starts there and does NOT move the stored cursor. Lines it returns are re-sent until a later call acks them.
- A caller that passes no `after` keeps today's behavior (cursor moves on read), so nothing breaks, plus the stopgap: after `wait_s`, if the
  HTTP response is already closed (`res.destroyed` / `req.socket.destroyed`, as `voice_hear` does), do not read and do not move the cursor.
  Check whether a cut claude.ai call really closes the socket here; log what you find.
- Prove both: (a) a long poll with `after`, killed mid-wait, then a line delivered: the next call with the same `after` still gets the line;
  (b) a long poll without `after` whose client aborts mid-wait: the cursor did not move.

## 6. Docs for ask 1 (same commit as 1)

`cloud-voice-agent.md` says waiting with `updates({wait_s})` is fine. Rewrite that bullet: pass `after` from the last answer; without it a
cut call can lose lines.

## 2. One name per caller

Today every claude.ai chat, the voice model and every cloud helper are all `voice-app`: one inbox, one default cursor key, one session record
(`cloud-voice-mcp-tool-diet`, 16 days of calls), one log identity. Two chats ran at once and one chat's feed received 129 lines meant for
the other's agents.

Decided shape (check the first point before you build on it):
- **The name comes from the MCP session.** `RemoteMCP` already has a per-connection `sid` (the `Mcp-Session-Id`). First find out, from
  the remote log, whether claude.ai opens one MCP session per conversation (several sids per day, each with a run of calls) or one shared
  session. If per conversation: Servex mints a short caller name the first time it sees a sid (`voice-<4 chars>`), keeps a sid→name map on
  disk, and answers it in the `hint` of the first result ("you are `voice-ab12`; pass `as: \"voice-ab12\"` if you reconnect"). An explicit
  `as` argument on any remote call wins. If the sid is NOT per conversation, mint on the first call that has no `as` and return the name
  the same way; callers then pass `as` on every call. Log which case it is.
- That name is used for: the `updates` cursor key, the voice session record (a new record per name, child of the same parent as today), the
  `parent_session` of agents it spawns, `from` on its `send_to_agent`, and the log identity of its calls.
- Inbox lines can carry `to: "<name>"`. `send_to_agent` / `Agents.send` to `voice-app` from an agent replying to a caller name tags it (the
  reply goes to whoever sent the message: keep `reply_to`/`from` so a child's answer to `voice-ab12` is tagged `to: "voice-ab12"`).
  `updates` for a name returns lines tagged with that name plus untagged lines.
- `hint()` counts the cursor of the caller's name, not the default key (today it said "15 new" about lines that key had already read).
- `POST /api/notify` accepts a caller name in `to` (delivers into `voice-app`'s inbox tagged `to: <name>`).

## 3. Instructions by layer

`RemoteMCP.INSTRUCTIONS` tells every caller "You are the voice agent… hand work to agents… call updates every turn". There are three kinds:
- **the voice model** (it has `message_agent`): forwards to its session agent; does not call Servex tools or wait; never says a thing was
  sent or is running unless a tool result said so (tonight it told the owner a fix list was sent and a test was running; neither had started);
- **the session agent** (it has Agent and Bash): dispatches, calls `updates` with its own name, `after`, and `raw: true`;
- **cloud helpers**: do only their brief.

Rewrite `INSTRUCTIONS` as one short block per kind (each caller reads its own); move detail into `cloud-voice-agent.md`. `cloud_voice_log`
had 0 owner_words lines today: the session agent calls it with the owner's words; say so in its block and in the tool description.

## 4. Slow calls as jobs

Bring back 01f3356057 ("jobs: a finished job lands in an outside caller's inbox", reverted in 6ca00dd01e with no reason given):
`git show 01f3356057`, re-apply, make it address the caller name from ask 2 (tag `to`). If it stays small (about 30 lines), let any remote
tool run as a job (`job: true` on the call returns a ticket at once; the result lands in the inbox). If it grows past that, ship the
re-apply only and log the rest as a `⬜` line in `Servex/agents/doc/jobs.md`.

## 5. Noise

- `voice-app` follows about 170 child logs back to Oct 26: unfollow a child's log when that child's task closes (find where `follow` is
  written for spawned children and where a task close is seen; one hook). Also clear the existing stale follows once, with a dry run first
  and a list of what it removed in your log.
- Revived agents report again after every restart: find which line they send (likely the heartbeat/revive's "resume" turn ending) and keep
  a revived agent's end-of-turn from waking an outside parent when the turn produced nothing new. If that needs a judgment call, log it.
- Default `updates` keeps only each sender's latest line, and the useful line is often an earlier one. Decided: make `raw: true` the
  default (every line, in order); the latest-per-sender view stays as `latest: true`.

## 7. One question to answer (no code unless it is a bug you can fix in a line or two)

`mastermind-system-architect`'s cost read $13.01 at 17:13 CST and $91.10 at 17:31 CST. Registry lines in
`%LOCALAPPDATA%/lew42/servex/logs/servex.jsonl` (`"type":"registry","id":"mastermind-system-architect"`): 12.89 at 17:07:49, then 90.45 at
17:24:52 right after a Servex restart and a resume (boot `mxdwaeq7-36112`). Which number is right? Compute the real cost of session
`98848402-219d-4243-9b14-56116d4d211c` up to 17:31 from its transcript (`~/.claude/projects/C--Code-lew42-monorepo/98848402-219d-4243-9b14-56116d4d211c.jsonl`,
with the repo's own cost tool if one exists: `ls Server/*ost*.mjs`) and find where a resume picks up its starting cost. One line on the task:
the right number, and why the other one is wrong.

## Round 2 (parent, 21:35): continue, with ask 2 made simpler

Status: ask 1+6 (e12b57f696) merged as b069ef3e9; ask 5 part 3 (5bda75a94f) is reviewed in the next merge. Your finding: `sid` is per
connection (3,411 sids since 10/15), so a name cannot come from the claude.ai conversation. Nothing you build is live until your parent
merges and restarts, so the risk stays in the worktree: don't stop for risk, only for budget.

**Ask 2, the smaller shape: one name = its own External id.** Do not add `to` tags to inbox lines or touch the spawn path in Agents.js:
- A remote call may carry a top-level `as` (on a direct tool call, in its arguments; on `call({tool, args, as})`, beside `tool`); RemoteMCP
  strips it before dispatch. Accept only a name matching `^voice-[a-z0-9]{4}$` (or `voice-app` itself); anything else is ignored.
- No `as`: RemoteMCP looks up the connection's `sid` in a small sid→name map (in memory plus one JSON file in the Servex state dir). The
  first call on an unseen sid mints `voice-<4 chars>`, registers it as an External id exactly as `register_session` does (`kind: "external"`),
  saves the mapping, and the result's hint says once: `you are voice-ab12: pass as: "voice-ab12" on every call (it keeps your inbox, place and
  record if you reconnect)`.
- The caller for that call is then that name instead of `RemoteMCP.CALLER`. Everything keyed on the caller follows by itself: its own inbox
  and cursor (`updates`), `from` on its `send_to_agent`, the `parent` of agents it spawns (so their answers land in ITS inbox, through
  `Agents.send` → `External.deliver`), and `POST /api/notify {to: "voice-ab12"}` (already works for any External id).
- The voice session record (`voice_session`, today keyed `caller:voice-app` / `CURRENT`): one record per name, named after it, with the same
  parent as today's record. `hint()` counts that name's cursor.
- `voice-app` keeps working exactly as before for any caller that passes `as: "voice-app"`; its old shared inbox stays readable that way.
- Lifecycle already treats an External parent as never stopped (a7526163b), so minions of `voice-ab12` are not reaped.
- Prove on a private Servex through `/mcp/remote`: two connections (two sids) each get a name; a message to one name reaches only that
  name's `updates`; a reconnect passing `as` keeps the same inbox; a child spawned by `voice-ab12` reports into `voice-ab12`'s inbox.
  (If the remote door needs the token, the private Servex has its own: read how `RemoteMCP.test.mjs` does it.)

Then asks 3, 4, 7 as written above, then ask 5's first two bullets. One line to your parent per ask as it is ready.

## Done means

Each ask committed in the worktree with its proof logged, docs current, one line to your parent per ask as it becomes ready (ask 1 first,
don't wait to finish everything). If the budget runs short, stop after the ask in hand, commit it and say what is left.

## Round 3 (parent, 21:40): the doorbell, from tonight's live voice tests

Measured on a live call (voice-app, 21:35): a finished cloud helper wakes the session agent and that turn's reply is spoken; a timer wake runs
but speaks nothing; the owner's speech reaches the session agent at its next tool boundary. So on a call, the ONLY push is a helper ending.

Decided shape (no new read mode):
- **The doorbell is an ordinary `updates({as, after, wait_s})`.** With `after`, a read already moves nothing past `after` (ask 1), so a
  helper can wait on the session agent's inbox without consuming it. Do NOT make `peek` honour `wait_s`; `after` already is the
  non-consuming wait. (Alternative: peek+wait_s; rejected, a second way to do the same thing.)
- Ask 2 must allow this: `as` from ANY connection is honoured (a helper passes the session agent's name), so no sid check on `as`.
- Ask 3's instructions describe the pattern, one short block per kind:
  - voice model: forward to the session agent; call nothing else; never claim something was sent or is running unless a tool result said so.
  - session agent: dispatch; keep each own call under ~10 s (no long `wait_s` itself); arm ONE doorbell helper with its name and its last
    `next`; end its turn; when woken, `updates({as, after})` and speak the news. Never rely on a timer during a call. Calls `cloud_voice_log`
    with the owner's words.
  - doorbell helper: loop `updates({as: <name>, after: <next>, wait_s: 50})` until `count > 0`, then end (its ending is the bell).
- Ask 4 (jobs) uses the same path: a ticket at once, the result into the caller's inbox, the doorbell rings.
- One-line fix: the `send_to_agent` description (`Servex/agents/tools.js:498`) says a message "waits its turn"; measured, a normal send to a
  working agent is absorbed mid-turn at the next tool boundary (queue-operation `absorbed_mid_turn`, session
  876bd783-8ada-4d09-92f4-9752d99907b6). Say that; `now` interrupts the call in flight.
- Put the pattern in `cloud-voice-agent.md` (one section, "Getting news back during a call").

(The `priority: "now"` Bad Gateway through /mcp/remote is a separate investigation, not yours.)

## Left open

One line each: what, why it is open, where the code is, the next step. Kept current until the task closes.

- **Servex can still freeze during the reaper sweep.** Bad Gateway on `priority: "now"` was Servex's event loop blocked ~8 s in the Lifecycle reaper sweep; the Registry read/save half is fixed (89809efba, registry cached in memory), but `recent_tasks()` still walks task folders synchronously. Code: `Servex/Servex.js` ~1663-1680, Lifecycle `recent_tasks()`. Next: make the walk async or cache it, then profile one sweep. Brief: [../now-bad-gateway/requirements.md](../now-bad-gateway/requirements.md).
- **Which half took the 8 s is unproven.** No CPU profile was taken during a freeze. Next: run one sweep under `--cpu-prof` (or time each step into `servex.jsonl`) before more work on it.
- **The agent registry is never trimmed.** `registry.json` is 8.4 MB, 5,073 rows, 845+ dormant; every save rewrites all of it. Code: `Servex/agents/Registry.js`. Next: move stopped rows older than N days to a side file (never delete), keeping the live file small.
- **Test leftovers kept on purpose.** Two inbox lines labelled TEST and the four stopped probe rows (mastermind-t4-probe, -t4v-probe, -steer-a, -steer-b) stay, because logs are never deleted; the stale cursor keys were removed (backup `voice-app.cursors.json.bak-2026-12-07`). Nothing to do.
- **Servex's agent costs are inflated across resumes (ask 7).** By the transcripts, this session had spent $29.82 by 17:31 (Servex showed $91.10) and $46.45 by 22:40 (Servex showed $169.12), about 3.7x. Each resume carries forward a total that was already double-counted, so the error compounds. Code: `Servex/agents/Agents.js` `add_cost()` and the resume path (proc_cost reset near line 1340). Next: a test that resumes one agent twice and checks its cost against `AISessionAudit.mjs`, then the fix. Until then the transcript audit (`node public/framework/ai/AISession/AISessionAudit.mjs <session>`) is the true figure.
- **Only some tools can run as a job.** Ask 4 delivers a finished job to a cloud caller's inbox, but `start_job` still runs only its own safety-scoped kinds, not any remote tool. Code: `Servex/agents/Jobs.js`. Next: decide which slow remote tools (spawn with wait, long reads) should be job kinds, one at a time.
