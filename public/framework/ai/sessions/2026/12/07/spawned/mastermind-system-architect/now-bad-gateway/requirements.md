# Why send_to_agent with priority "now" through /mcp/remote returned Bad Gateway

Budget: $5. Load the `minion` skill first. Sonnet, effort high. Parent: `mastermind-system-architect`. Read-only investigation; a fix only
if it is a few lines and obvious, in a worktree (`take_worktree`), never on the live tree; never restart Servex or the dev server, never stash.

Measured by voice-app (2026-12-08 UTC): `send_to_agent` with `priority: "now"` through `/mcp/remote` returned Bad Gateway at about 03:19:36Z.
The message never appeared in the target's transcript (session ce49022c-bcd3-4c5d-a60f-de881d0675c6, under
`~/.claude/projects/*/ce49022c-*.jsonl`). Both test agents paused about 9 s (03:19:35.6Z to 03:19:44.9Z), and `GET /agents` hung for over
40 s right after. A normal send at 03:21:50Z worked (absorbed mid-turn, session 876bd783-8ada-4d09-92f4-9752d99907b6).

Find: the path of a `now` send (`Servex/agents/tools.js` send_to_agent → `Agents.send` → the agent's interrupt), what blocks the event loop
or the request for ~9 s, and why the remote door answers Bad Gateway (who times out: the tunnel, RemoteMCP, Servex). Logs:
`%LOCALAPPDATA%/lew42/servex/logs/servex.jsonl` and the remote log RemoteMCP writes (find it in `Servex/ext/remote/RemoteMCP.js`).

Deliverable: `log` lines on this task: the cause with file:line and the log lines that prove it, and the fix (made in a worktree and
committed, or written as the exact change). Then `send_to_agent` your parent one line.
