# Brief: map the Servex side (Budget: $5, Sonnet)

Read briefs/common.md first (same folder). Output: `public/framework/ai/sessions/2026/12/02/spawned/mastermind-js-env-architecture/map-servex.md`.

Map with file:line:

1. Spawning: Agents.spawn → claude.exe; what MCP config each agent gets. Is `strictMcpConfig` set anywhere (git grep)? If not, a project .mcp.json loads too: which repos under C:/Code/lew42/ have a `.mcp.json`, and what servers they name.
2. The item tool: Servex/agents/page_tools.js. How `item({path, delta|call|set|get})` resolves a path to a live instance; where live roots / Item.Store are held in Servex's node process; how instances are loaded, cached, ever unloaded (memory).
3. THE CHECK: where a line is applied to the live instance (replay_line / try_line or similar) before it is appended. Exactly what it does, what it refuses, side effects of applying in replay mode, what happens for pages/classes that need a browser (DOM), and duplicates (is the line applied twice: once in the check, once when a tail streams it back?).
4. COUNT REAL REFUSALS: find where refusals show up (tool results in transcripts under ~/.claude/projects/C--Code-lew42-monorepo/*.jsonl and subagent folders, Servex logs under %LOCALAPPDATA%/lew42/servex/logs, any failures.jsonl). Write a small node script in your scratch (NOT the repo) that counts item-tool refusals over the last ~14 days, split by reason (bad method / bad path / validation / needs-browser / exception / other). Report counts and 3 example refusals that saved something real, and 3 that blocked a legitimate write. Two numbers that must agree: total item calls = refusals + successes.
5. POST /api/item and record_lines: who calls them, what they validate, how they write (direct fs append? via the dev server's Append?).
6. Servex hooks that fire on item changes (e.g. "approve starts the agent"): where, and are they a gate (sync, can refuse) or an event (after write)?
7. What breaks when Servex is down (for agents, and for the browser save path).
