Budget: $6 (Sonnet). Load the `minion` skill first.

# Pool: "no pool worktree ready" while three were listed, and the "two Servex crashes"

**Owner's words (relayed by voice-app, 2026-11-30 ~18:10):** "Check the queue itself: finish-cutouts-scale reported it said 'no worktree free' while three were listed, and that Servex crashed twice. Fix that too."

**Where it was seen:** `public/framework/ai/sessions/2026/11/30/spawned/mastermind-finish-cutouts-scale/session.jsonl` line 89 (18:01): "Minion spawns stuck 15 min (memory gate, then 'no pool worktree ready' across two Servex crashes)". Its minions were `minion-minion-cutouts-finish` and `minion-minion-scale-finish` (spawn gate refusals at 17:51 in `%LOCALAPPDATA%/lew42/servex/logs/servex.jsonl`).

## Two questions, answered with evidence

1. **Why did a minion spawn say no pool worktree was ready while three `qf-*` slots were listed?** Read `Servex/Pool.js` (`take_sync`, `take`, the slot states) and `Servex/agents/Agents.js:183` (where a minion is moved into a pool slot). Reconstruct the slot states at 17:45–18:01 from the logs (`servex.jsonl` `pool` events, the pool's own state file, `.worktrees.json`). Likely suspects: slots listed but in a not-ready state (dirty, held by a stopped agent, warming after a reboot), or the refusal string being stale/misleading. If it is a real bug, fix it in a worktree (`node Server/worktree-up.mjs pool-refusal --task <this folder>`), with a test beside `Servex/Pool.test.mjs`. If the refusal was correct but its message misled (it said "none free" when they were busy or warming), make the message say WHICH slots exist and why each is not usable. That is the minimum deliverable either way.
2. **Did Servex really crash twice?** The machine itself rebooted at 17:52 and 17:57 (Windows event log: SystemPropertiesComputerName restart, i.e. the page-file change). Servex was also restarted by `sustain.mjs --restart` at about 16:37, 17:25 and 18:04. Check `servex.jsonl`, `sustain` logs and `%LOCALAPPDATA%/lew42/servex/logs/reports/` for a real crash today. Say plainly: crash, reboot, or deliberate restart, each with its timestamp.

## Rules

- Fence: `Servex/Pool.js`, `Servex/Pool.test.mjs`, and the pool's section of `Servex/doc/` (update the doc your change makes stale, in the same commit). Do NOT edit `Servex/agents/Global.js`, `Servex/Relief.js`, `Servex/Processes.js`, `Servex/agents/Agents.js`, `Servex/Heartbeat.js`: the mastermind is editing those.
- Never restart Servex, never kill the dev server, never `git stash`, never drive the owner's tabs. Commit by exact path in your worktree; do not merge: the mastermind reviews and merges.
- Findings go in your `task.jsonl` as `log` lines. Final reply (one screen): the cause of each question in one sentence, the evidence (file:line or log line), what you changed and the commit hash.
