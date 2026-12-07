Budget: $8

# The readme rule, enforced: "when you work in a folder, read its readme"

Load the `minion` skill first. Work in a worktree (`call({tool:"take_worktree"})`), commit by exact path after each working step, never push, never stash (diff, don't stash), never kill or restart the dev server or the live Servex. Parent: mastermind-system-architect. Findings go in your own task log as `log` lines.

## Ask (the owner, 2026-12-07)

"When you work in a folder, always read its README if it exists" must reach every kind of agent, and be enforced mechanically where possible. Today: `agents.md` says it for CLAUDE.md agents ("Read, in this order", item 3); a Servex agent spawned with `path` gets that path's readme chain in its system prompt (`Servex/agents/readme-chain.js`, `roles.js role_system`); nothing reacts when an agent edits a file in a folder whose readme it never read. No tab hook does it either (`.claude/settings.json`, `.claude/hooks/`).

## Build (decided)

1. **One class, `ReadmeNudge`** (home: `Servex/agents/ReadmeNudge.js`, test `ReadmeNudge.test.mjs` beside it). Given a file path an agent is about to touch (Read, Edit, Write, MultiEdit, NotebookEdit; for Glob/Grep the `path` folder) and the readmes it has already seen, it returns the readmes in that file's chain (repo root down to the file's folder; the repo root is the nearest folder with `.git`, so it works for the design repo and worktrees too) that are unseen, nearest first, at most 3, or nothing. It remembers what it nudged, so each readme is nudged once per session. A `Read` of a `readme.md` marks it seen. Case-insensitive `readme.md`. Skip `node_modules`, `.git`, and the session store under `public/framework/ai/sessions/` (records, not modules).
2. **Servex agents:** wire it into `Agent.sdk_hooks()` (`Servex/agents/Agents.js` ~1439, beside the role reminder) as a PreToolUse hook returning `additionalContext` (never deny), state in memory on the Agent. Readmes already in the system prompt (the `path` chain) start as seen. One-shot forks and agents with their own `system` prompt: decide and say which get it.
3. **VS Code tabs:** `.claude/hooks/readme-nudge.mjs`, a PreToolUse hook for `Read|Edit|Write|MultiEdit|NotebookEdit|Glob|Grep` that uses the same class; state per Claude session in `os.tmpdir()` (never the repo). Do NOT edit `.claude/settings.json` (the owner's config): write the exact JSON block to add into your final report, and add it to `.claude/hooks/readme.md` under "to wire".
4. The nudge text, one line: `[Readme rule: this folder has a readme you have not read: <paths>. Read it before you work here.]`

Measure the cost: run the class over the tool calls of one real recent long session transcript (pick one under `~/.claude/projects/C--Code-lew42-monorepo/`) and log how many nudges it would have fired and their total characters. If it fires more than ~15 times in a long session, tighten (e.g. only on Edit/Write) and say why.

## Docs (same commits)

`Servex/agents/readme.md` (or its doc that lists the hooks) and `.claude/hooks/readme.md`: one line each, what the nudge is and where it lives. `public/framework/ai/doc/context-drift.md` mentions hooks that add context: add one line there.

## Done

Final message, one screen: what you built, branch + commits, the measured numbers, the settings.json block to wire. Do not merge; mastermind-system-architect reviews and merges. Close your task with outcome and evidence.
