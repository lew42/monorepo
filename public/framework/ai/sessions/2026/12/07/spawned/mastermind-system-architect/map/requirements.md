Budget: $8

# Map: where every agent's instructions come from (verified against code)

Load the `minion` skill first. Read-only on code; you write only the map file below, in the main tree (a doc, not a page the site loads), committed by exact path. Never stash, never restart anything. Parent: mastermind-system-architect. Findings as `log` lines in your task log.

## Ask (the owner, 2026-12-07)

One map of where instructions come from, per kind of agent, checked against the code, in one home. The home is the existing map `public/framework/ai/doc/agent-context.md` (dated 2026-10-22, partly stale: its "(branch)" notes, the `servex-mastermind` skill rows, the CLI minion row). Rewrite it to be true today; keep its shape (one table: start → role text, CLAUDE.md, readme chain, skills, tools, how injected) and its "fragile" and "logged" sections, updated.

## Rows to verify or add (one row each; cite file:line for every claim)

- VS Code tab (monorepo): `CLAUDE.md` → `@public/framework/ai/agents.md`, `~/.claude/CLAUDE.md`, auto memory `MEMORY.md`, hooks in `.claude/settings.json` (which ones inject text: SessionStart `session-page.mjs`, UserPromptSubmit, etc.), skills in `.claude/skills/`.
- VS Code tab or agent in the design repo (`C:/Code/lew42/design`): its `CLAUDE.md`, `README.md`; does it get agents.md at all?
- Servex SDK agent (`spawn_agent`): `Servex/agents/Agents.js` `role_prompt()`/`options()`, `roles.js role_system` (role readme `Servex/agents/roles/<role>.md`, its skills, the `path` readme chain, `<path>/mastermind.md`), the first message (`whoami`, task line, past-work.md), `setting_sources` (does it load CLAUDE.md?), the role reminder hook.
- Each role in `Servex/agents/roles/` and `roles.js` (mastermind, minion, reviewer, clarity, …): its readme, skills, model/effort defaults.
- `Global.js` (master assistant), `Layers.js` (page assistant), `Sessions.js` local SDK voice seats (fast, smart, voice-assistant), `directory.js`, the quick-fix `fixer`.
- Cloud agents on claude.ai, voice and text, via `/mcp/remote`: `Servex/ext/remote/RemoteMCP.js` server instructions (quote their first line), `Servex/ext/remote/doc/cloud-voice-agent.md`, `Listed.js REMOTE`; the owner's claude.ai preferences exist but no agent can edit them (say so).
- Our own skills: `public/framework/ai/skills/` (readme parts per role) vs `.claude/skills/`: who loads which, and how.

Also answer in one short section: **does every kind of agent get the rule "when you work in a folder, read its readme"?** One line per kind: yes (how) / no.

## Deliverable

`public/framework/ai/doc/agent-context.md`, rewritten, under ~1,400 words, dated 2026-12-07, every claim with a file:line. No history section. Commit it by exact path. Final message: one screen, the table's headline findings and the yes/no readme-rule list.
