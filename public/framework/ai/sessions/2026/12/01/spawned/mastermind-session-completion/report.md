# Session completion and heartbeat revives: findings (2026-12-01)

## Conclusions

1. **Bogus revives of finished agents are fixed.** Yesterday's fix (commits `d6a5aeaa2f` and `b739ed4dc8`, mastermind-heartbeat-close-fix, 2026-11-30 22:14) works. Since then, no revive has gone to an agent whose task was complete or closed, and the revive queue (`heartbeat-queue.json`) is empty.
2. **One kind of waste was still left, and it is now fixed.** Since the 11-30 fix, the heartbeat sent 4 revives and 2 escalations to two agents that were still working mid-turn (`minion-polish-web` at 23:55, `mastermind-recipes-p1` at 06:32). The cause: the heartbeat only counted the end of a turn as an answer to its status check. Now any output from the agent after the check counts as an answer. Commit `8cbfc6a244`, test `Servex/Heartbeat-busy.test.mjs` (it fails on the old code and passes on the new). Servex was restarted to load it.
3. **The completion score is computed correctly by its own rule.** The code exists: `Task.completion_score()` (`public/framework/core/Task/Task.js:327`). It takes the mean of all the parts (subtasks plus child sessions), recursing to any depth, and stopped parts are left out. Node rebuilds the session from disk and loads every child record through `Task.resolver` in four places: `Server/Truth.mjs:50`, `Server/session-query.mjs:76`, the item tool (`Servex/agents/page_tools.js`) and `Servex/OpenItems.js:39`. All 26 of yesterday's masterminds score 100%, and their task trees agree with their logs.
4. **The score measures how much got closed, not how much got done.** Most masterminds have 0 to 2 tasks, so the score is close to "did the agent write a `complete` line". 9 of 26 had no tasks of their own and scored 100% from their own close line.
5. **The accounting around the score is not trustworthy.** Details below. Cost is the worst part: for one session, three tools give three different totals, and none of them is right.

## Evidence: yesterday's masterminds (`node Server/session-query.mjs --report <agent>`)

**mastermind-finish-cutouts-scale** (session `c94ad83b`):

| Source | Total cost |
|---|---|
| Transcripts: own $6.61 + children $14.39 + $2.79 + $1.30 | **$25.08 (true)** |
| Day index `tree_usd` | $6.61 (children never added) |
| item tool `total_cost` | $13.03 |

- The score is 100%. It is the mean of its 2 complete child masterminds; the stopped minion is left out, and the "open-items" task waiting on the owner is excluded by design. That is correct by the rule.
- The report's "children" line says "3 registered · 0 linked · 3 unlinked". That is wrong: the record does reference all 3 children (`{"task": url}` lines).

**Every spawned mastermind has two folders.** That is 26 of 26 on 11-30 and 11 of 11 on 12-01. The record lives at `spawned/<agent>/session.jsonl`, while the transcript totals (`index.json`, `cache.jsonl`) and the child agents' folders live in `session-<id8>/`. `node Server/SessionConsolidate.mjs --check` still says "ok", because `sessions/doc/one-folder.md` line 17 counts the second folder as allowed. In practice, one session's tree is split across two folders.

**What session.jsonl holds** (all 52 records from 11-30, 18,097 lines):
- 92% of the lines are process start and exit lines (`pid` / `pid_exit`). Only 4% are `log`, 1% `commit` and 0.2% `complete`.
- 26 of 39 closes record `closed_by: "unknown caller"`.
- 74 lines saying "session ended (other) without landing" come after a `complete` line. The ledger uses the branch check, not the log, to decide.
- The parts that agents write themselves (`assign`, `log`, `commit` from the git hook, `complete`) look accurate.

## What drives the heartbeat (`Servex/Heartbeat.js`)

- **What it watches:** every minute, `tick()` reads the task files from the task loop (today's and yesterday's) plus the task folder of every live agent. Each file is replayed on its own; child records are not loaded.
- **Its inputs:** the file's state (`Landed.state`), whether that file has been landed (`Landed.of_file`, which includes the branch check), whether the log says it finished, whether the agent is alive, and when the agent last showed activity.
- **What it does:**
  - silent for 10 minutes → it sends a status check;
  - no answer, or the agent is not running → triage, then a revive;
  - 2 revives in an hour, or 5 in a day → it escalates instead.
- **Should it use the completion score instead? No.** The score answers "how much of what was asked got done", and that question is for the owner. A session that closes with a score under 1 already files an "open-items" task waiting on the owner (`Task.closeout_line`). Reviving the agent until its score reaches 1 would add paid turns. The right signal for reviving is the session's **state** (complete, stopped or waiting), plus whether it has live children. The heartbeat now uses exactly that, after the 11-30 and 12-01 fixes.

## Recommended plan (not built; queue by priority)

1. **Cost rollup** (most wrong, matters most). `tree_usd` should be the sum over the session's child records (its `{"task": url}` references), not a number carried over from the old whole-file index (`AISessionIndex.build`, `below = prev.tree_usd - prev.usd`). Also find out why `Task.cost_resolver` (`Agents.task_cost`) gives $13.03. Test it on `c94ad83b`, which should come to $25.08.
2. **One folder per spawned session.** A child agent's folder should go inside the parent's record folder (`spawned/<agent>/`), not into `session-<id8>/`. Alternatively, `SessionFolders` could treat both as one home. Make `SessionConsolidate --check` count this split.
3. **Fix the `children` line in `session-query --report`.** `ChildLinks.plan` labels children that are already referenced as "unlinked".
4. **Thin out session.jsonl.** Move the `pid`/`pid_exit` lines to a sidecar file (`procs.jsonl`), so the record is readable and fast to replay.
5. **Make close lines honest.** Record who called `close_task` (today 26 of 39 say "unknown caller"). Stop the "ended without landing" ledger line once a `complete` line exists.
6. **Make the score mean something.** The score of a session with no tasks of its own should come from the brief's deliverables, for example the `requirements.md` checklist as tasks, not only from its own close line. This is a design question, so it needs a plan first.
