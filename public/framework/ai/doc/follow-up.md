# Follow-up: what fell through the cracks

Counted by the one state ([one-state.md](one-state.md), `Server/AIIndex.mjs`): every task below is a row of `ai/index.json`. Computed 2026-12-06 06:02 UTC by `node Server/FollowUp.mjs --write` from the state's tasks touched in the last 10 days. Re-run it any time; the full table is [follow-up-full.md](follow-up-full.md), unused files are [unreferenced.md](unreferenced.md).

**0 landed with unmerged commits · 1 merged but never landed · 1 quiet over 2 h · 0 landed with no outcome · 512 open tasks untouched over 7 days · 0 open asks with no live owner · 155 healthy of 157.**

## merged-not-landed: 1

branch is merged: append the landing line.

- [fixes](/framework/ai/sessions/2026/11/30/spawned/mastermind-monorepo-lint/fixes/): no agent, last log 5 d ago, step 0/0, agent unknown

## quiet: 1

the state calls it in_flight or stale and its log is silent for over 2 h: resume it or close it.

- [mastermind-character-3440](/framework/ai/sessions/2026/12/01/session-5a11c720/mastermind-character-3440/): no agent, last log 42 h ago, step 0/0, agent unknown

## unworked: 512

Open tasks (idle, queued or waiting, none on the owner) whose last log line is over 7 days old. Nothing runs from the queue by itself, so these only get done if someone looks: do it, group it into a real task, or stop it with a reason (through the item tool). Newest first.

- [v-l8bqf7x](/framework/ai/sessions/2026/11/26/v-l8bqf7x/): idle, last log 9 d ago
- [mastermind-figma-pages](/framework/ai/sessions/2026/11/09/spawned/mastermind-figma-pages/): waiting, last log 26 d ago
- [v-yq08i4n](/framework/ai/sessions/2026/11/06/v-yq08i4n/): idle, last log 26 d ago
- [v-z0jonhy](/framework/ai/sessions/2026/11/03/v-z0jonhy/): idle, last log 32 d ago
- [v-qfzrnhh](/framework/ai/sessions/2026/11/02/v-qfzrnhh/): idle, last log 32 d ago
- [v-u48msei](/framework/ai/sessions/2026/11/01/v-u48msei/): idle, last log 33 d ago
- [read-aloud-next](/framework/ai/sessions/2026/10/20/session-e00f55c9/dictation-v3/read-aloud-next/): waiting, last log 34 d ago
- [v3-messages](/framework/ai/sessions/2026/10/20/session-e00f55c9/dictation-v3/v3-messages/): waiting, last log 34 d ago
- [v-15bsa90](/framework/ai/sessions/2026/11/01/v-15bsa90/): idle, last log 34 d ago
- [v-9dvbbrn](/framework/ai/sessions/2026/10/25/v-9dvbbrn/): idle, last log 40 d ago
- …502 more in [follow-up-full.md](follow-up-full.md)

## Check

155 healthy + 2 flagged = 157; the state lists 157 tasks in the same 10 days: agree. The state's own self-check is ok. Source: ai/index.json (under a minute old). 416 local branches are not merged into `compliance/dev` (many are salvage or abandoned worktrees).

## How each row is counted

- **quiet**: the state's bucket is `in_flight` or `stale` and the last log line is over 2 h old. A `landed` task is never quiet.
- **closed as abandoned**: a `stale` task silent over 24 h gets a `stop` line from `Server/StaleClose.mjs` (run just before this, daily) and leaves `quiet`; the manifest is `ai/stale-closes.jsonl`: [stale-close.md](/Server/doc/stale-close.md).
- **landed with unmerged commits**: bucket `landed`, its branch (read from the state's listed dir) has commits and its files are not on `compliance/dev` (`LandingCheck`).
- **merged but never landed**: any bucket but `landed`, its branch is already on `compliance/dev`.
- **landed with no outcome**: bucket `landed` and the state's `line` is empty.
- **unworked**: the state's bucket is `idle`, `queued` or `waiting` (not on the owner) and the last log line is over 7 days old. Counted over the whole state, not only the window, because a task nobody touches drops out of the window. The 133 stale queue tasks of 2026-10-24 (nothing picks tasks from the queue by itself) are what this exists to catch early; it also counts idle and waiting tasks outside the queue, so its number is larger.
- **open asks with no live owner**: `asks.jsonl` as before, joined on the state's `agents`.
- **an orphaned ask is re-filed, not reopened**: `node Server/OrphanAsks.mjs --plan` lists these same asks with the module home each belongs to; `--apply` makes (or matches) an idle task there and appends a `tracked` line to `asks.jsonl`, which drops it from this list (manifest `ai/asks/orphan-asks.jsonl`).
- First run 2026-10-18: of the 30 rows the old reader called quiet, 26 survive (all `stale`: no finish line, no working agent) and 4 drop out (bucket `stopped`, an explicit stop).
