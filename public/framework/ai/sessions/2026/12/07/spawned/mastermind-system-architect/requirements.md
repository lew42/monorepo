# System architect: map the AI system, then fix what the map shows (2026-12-07)

The owner, by voice, relayed by voice-app (`cloud-voice-mcp-tool-diet`). Five asks; the log is `session.jsonl` beside this file.

- [x] 1. **One instructions map**, per kind of agent, checked against the code: CLAUDE.md → agents.md, the design repo, Servex spawns (role text, path readme chain), skills, VS Code tabs, local voice seats, cloud agents through `/mcp/remote`. One home, a page the owner can open. → [/framework/ai/system/instructions/](/framework/ai/system/instructions/) (brief: [map/requirements.md](map/requirements.md))
- [x] 2. **The readme rule** ("when you work in a folder, read its readme") reaches every kind of agent, enforced by code where possible. → `ReadmeNudge` hook (brief: [readme-rule/requirements.md](readme-rule/requirements.md))
- [x] 3. **Roles and the shared procedure**, duplicates folded, one home per rule. → [Servex/agents/roles/readme.md](/Servex/agents/roles/readme.md)
- [x] 4. **Compaction:** review compaction.md, context-drift.md, context-loss.md; say what works, change what doesn't. → A long chat is summarized to fit. Check which of the three docs still hold, and fix the rest. A mastermind compacts at ~300k, and the reminder names its brief ([compaction.md](/framework/ai/doc/compaction.md))
- [x] 5. **Updates and UI context** between the owner and the voice agent: the owner's page and selection reach the voice agent in memory (no files), less noise, never forget updates. Cut to the simple version by the owner: a `Focus` last-value store read with one call, and `updates({wait_s})` as a plain long poll. (brief: [focus/requirements.md](focus/requirements.md), last section wins)

Rules: identify, rank, do (agents.md law 5); worktree, small commits, never push by hand; report to voice-app in at most 5 lines.

Proof (2026-12-07, all merged on compliance/dev): map 45b364247 · readme nudge 81796d27c + tab hook d056396460 · roles and compaction 45b364247 · focus and long poll 36bdd0bc6; live after the 17:21 Servex restart, `focus` answered `{site: "design", page: "/results/"}`, and design's app.js imports it (mastermind-nav-overhaul).

- [ ] Left: job-to-updates (parked, Servex/agents/doc/jobs.md); trim the mastermind readme (8.5k words, roles/readme.md "Open").
