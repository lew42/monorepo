# Servex: memory gate and zombie cleanup (2026-11-30)

The owner's asks (relayed by voice-app, two messages; the session's first prompt and an 18:10 follow-up):

1. **Gate:** drop the commit-percent hard block. Measure free commit HEADROOM in GB (limit minus used); hold new spawns only below ~4 GB. Commit can stay a logged warning. Page file is now custom 32–64 GB (limit 63.7 GB).
2. **Alarm:** under 10 GB headroom, alert loudly and early: an owner note in the Inbox AND voice-app's updates, repeated while it lasts, with the top memory users and the queue length.
3. **Queue:** anything held more than 1 minute alerts the owner at once, with the reason.
4. **Relief.js** (was 70% commit): adjust to match.
5. **Pool:** "no worktree free" while three were listed; "Servex crashed twice".
6. **Zombies:** find leftover processes (claude.exe, node, bash, python, blender, ffmpeg) whose agent ended; why they were not cleaned; fix so ending an agent kills its tree; add a periodic reaper for orphans; check the earlier fix in git history; write the lesson into the Servex doc.
7. Restart Servex safely, or tell the parent if a restart would kill running agents.

## Plan (as built, branch `worktree/memory-zombies`)

- [Global.js](../../../../../../../../Servex/agents/Global.js) `admit()`: headroom gate (`SERVEX_MIN_HEADROOM_MB` 4096); the 80/90% gate removed. Working cap 40 (the owner's hand edit, carried).
- [Alarm.js](../../../../../../../../Servex/Alarm.js) (new): owner_note + `External.deliver` to voice-app, repeat every 10 min per key.
- [Relief.js](../../../../../../../../Servex/Relief.js): rule on headroom; alarm under 10 GB naming `commit_top` and the queue; the old note held until the owner was away is gone.
- [Heartbeat.js](../../../../../../../../Servex/Heartbeat.js) `gate_alarm()`: any spawn held over 60 s raises the `gate` alarm; parents told at 1 min (was 5).
- [Processes.js](../../../../../../../../Servex/Processes.js): per-process private commit (`commit_top`); every reap is `taskkill /T`; leftover reaper (idle 30 min, or owner stopped and alone 15 min); Lineage attribution; `end_agent_tree()` called by `Agent.stop()`/`sleep()` in `Servex/agents/Agents.js`.
- [Pool.js](../../../../../../../../Servex/Pool.js) (minion-pool-refusal): `take_sync` tops up on refusal; the refusal names the slots.
- Docs: [processes.md](../../../../../../../../Servex/doc/processes.md) (gate, relief, alarms, leftovers, the lesson, the page file).

Tests: `processes.test.mjs`, `Relief.test.mjs`, `Alarm.test.mjs`, `Heartbeat-gate.test.mjs`, `agents/global.test.mjs`, `Gate-loud.test.mjs`, `Pool.test.mjs`.


## Outcome

- **Asks 1–4, 6:** built as above, merged to `compliance/dev` from `worktree/memory-zombies` (be4891175). Review: [review.md](review.md) (8 findings, answered in `task.jsonl`).
- **Tests run and passing:** `processes.test.mjs` 66, `agents/global.test.mjs` 84, `Alarm.test.mjs` 13, `Relief.test.mjs` 7, `Heartbeat-gate.test.mjs` 7, `Gate-loud.test.mjs`, `Pool.test.mjs`.
- **Ask 5, the pool:** the refusal was real (`take_sync` never started a new slot); fixed. **"Servex crashed twice"** at 17:54 and 18:00 were the machine's own reboots (Windows event log: shutdowns 17:52:44 and 17:57:54, the page-file change), not Servex crashes.
- **Ask 6, zombies and the earlier fix:** none were found; the earlier fixes (11-04, 11-06, 11-08, 11-09) all still hold. Evidence and history: [processes.md, the Lesson](../../../../../../../../Servex/doc/processes.md#lesson-the-9294-commit-before-the-2026-11-30-reboot-was-not-zombies).
- **Ask 7, the restart:** merged as be4891175 and loaded with `node Servex/sustain.mjs --restart` at 18:40 ("back as pid 22244, running the new code"). The two agents working then (item-tool-sites, web-design-system) were revived and kept working. `/api/processes` now carries `commit_top` (24.6 of 65.3 GB committed at 18:41).
