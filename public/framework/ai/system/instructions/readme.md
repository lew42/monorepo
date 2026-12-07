# Instructions: where each kind of agent gets its instructions, and what is logged about it (map, 2026-12-07)

Where each kind of agent gets its instructions, checked against the code on 2026-12-07; every claim cites the `file:line` it was read from. The system architect keeps it true; the procedure all roles share is in [Servex/agents/roles/readme.md](/Servex/agents/roles/readme.md).

## 1. Roles and starts → what each loads

**Role text is in the system prompt, not the first message (since 2026-10-23).** `Agents.spawn()` builds `role_system(role, {path, repo})` (`Servex/agents/roles.js:182`) — the role's readme (`Servex/agents/roles/<role>.md`, its row's `readme` field) plus each skill the row carries — and passes it as the SDK preset's `append` (`Servex/agents/Agents.js:246`, `:1463`). The first message only points at it (`opening()`, `roles.js:164`). No `readme`/`skill` row falls back to "Load the X skill".

**The readme chain** (`first_prompt(dir)`, `readme-chain.js`) rides in the FIRST MESSAGE for a task-dir spawn (`spec.task`, no `spec.path`): root-down whole readmes to the task's dir, capped at 12,000 tokens (`readme-chain.js:31`). **A path-bound spawn** (`spec.path`, "spawned at a path", `roles.js:189`) instead gets `<path-readmes>` and `<path-mastermind>` (`<dir>/mastermind.md` or `<dir>/ai/mastermind.md`) baked into the SYSTEM PROMPT beside the role text (`Agents.js:251`; `path_check`/`path_note` confirm every file landed, or say which did not).

Columns: **CLAUDE.md** = the SDK loads it (`setting_sources` unset, so Claude Code's own defaults — user, project, local settings — apply, hooks included).

| Start | Model/effort | Role text (system prompt) | CLAUDE.md | Readme chain / path | Tools | How injected |
|---|---|---|---|---|---|---|
| `mastermind` (+ aliases `ai-system-mastermind`, `servex-mastermind`, `task-mastermind`, `sub-mastermind`) | architect, high | `roles/mastermind.md` (`roles.js:54`) | yes | `path` (default `public/framework/ai` for the two alias words, `:129`) or task dir | listed `servex` tools + `call()` for the rest + `mcp__local__item` | `Agents.spawn` |
| `core-page-mastermind` | architect, high | `roles/core-page-mastermind.md` | yes | path or task dir | same | same |
| `minion` | scan, low | `roles/minion.md` (`:42`) | yes | task dir (every spawn gets one unless `task:false`, `Agents.js:238`) | same | same |
| `page-mastermind` (alias `manager`) | manager, medium | `roles/mastermind.md` + skill `page` | yes | task dir | same | same |
| `directory-mastermind` | manager, medium | `roles/mastermind.md` + skill `page` | **no**, `setting_sources:[]` (`directory.js:213`) | none — gets the folder's plain files as its own first message, `directory.js opening(dir)` | same | same |
| `reviewer`, `checker` | manager, medium | `roles/reviewer.md` | yes | none (one-pass roles skip `default_task`, `Agents.js:305`) | same | `opening()` |
| `clarity` | manager, medium | `roles/clarity.md` | yes | none | same | same |
| `voter` | manager, medium | skill `research` | yes | if given a task | same | same |
| `master-assistant` (`Global.js`) | architect, plan | skill `master-assistant` | **no**, `setting_sources:[]`, auto-memory off (`Global.js:166`) | no | `allowed_tools: master_tools` only | `Global.js` options |
| page-assistant (`Layers.js`, alias `card-assistant`) | fast, low | skill `every-prompt` | **no**, `setting_sources:[]` (`Layers.js:627`) | no | Read/Grep/Glob + a short servex list | `Layers.js` |
| `session-smart` (voice) | medium | `session-smart.md` brief, appended to the claude_code preset | **no**, lean on purpose (`Sessions.js:1648`) | no | whole Claude Code preset + servex door | `system:{preset,append}` |
| `voice-assistant`, `session-fast`, `single-voice-assistant` | fast/voice, low | own brief (`voice_brief()`/`brief("fast")`/`single_brief()`, `Sessions.js:1580-1627`) | **no**, `setting_sources:[]` | no | `voice-assistant`: item tool only; `session-fast`: no door | `Sessions.js` spec |
| `fixer` (quick-fix pool) | Sonnet, medium | `Fixer.js brief()`, a `system` string — no roles.js row (`Fixer.js:88`) | per spec | no | per spec | `Fixer.js` |
| **VS Code tab** | owner's choice | skills by hand; role readme read by hand (CLAUDE.md → `agents.md` says where) | yes, + `MEMORY.md` | no chain by default — but `session-page.mjs` (SessionStart) always prints a "[Your session is …]" line, even for a Servex agent, since it skips only WRITING the record, not the `console.log` (`:18-24`) — see "fragile" | `servex`/`site` MCP, deferred behind ToolSearch | Claude Code itself; `.claude/settings.json` hooks |
| design repo (`C:/Code/lew42/design`) | owner's choice | its own `CLAUDE.md` → `README.md`, `docs/process/pages.md`, `LAYOUT-LAW.md` | its own only — **does not import this repo's `agents.md`** | no | its own `.mcp.json`, if any | its own settings |
| `claude -p` / CLI minion — Servex unreachable only, never on a `spawn_agent`/`take_worktree` refusal (retry/queue instead) | per flag | none | yes | no | project MCP; needs `--permission-mode bypassPermissions` | process cwd |
| Cloud agent (voice or text, `/mcp/remote`) | the app's | `RemoteMCP.INSTRUCTIONS` (`RemoteMCP.js:24`): "If you are a cloud voice agent … read `cloud-voice-agent.md` … you relay: the work is done by Servex agents on the owner's PC." | no (not on this machine) | no | the one tunnel list at `/mcp/remote` | MCP `instructions` field (`:127`) |

**Cloud agents are three layers, all speaking as "Claude"** (measured by voice-app, 2026-12-07): (1) the claude.ai **voice model**, whose one agent tool, `message_agent`, forwards the owner's words to (2) the cloud **session agent**, the one calling Servex as `voice-app`, which has its own cloud shell, file tools and cloud subagents (they run in parallel and report back by push); (3) the **Servex agents** on the PC. Only the voice model cannot be woken. The session agent's Servex calls run one at a time and drop after about 2 minutes, so it waits with `updates({wait_s})` (at most 45 s) and runs parallel work in its own shell or subagents.

**True of every Servex spawn:** `Agents.whoami()` (`:345`, "[You are Servex agent …]" + its session's one dated folder), the task line (`:267`), and `past-work.md` beside the brief (`PastWork.task`, `:335`). A **role reminder** also rides every `UserPromptSubmit`/`PostToolUse` as `additionalContext`, injected directly by the SDK `hooks` option the Agent class builds (`:1411-1443`, `role_reminder()` in `roles.js:232`) — title, top bold rules, section heads, from the same role readme, independent of `.claude/settings.json`.

## Where loading is fragile when files move

- **The chain follows the task dir, not the module**, unless `spec.path` is set. The module an agent works on is in the chain only if its task dir sits under it, or the caller passes `path`.
- **`session-page.mjs` prints a session line for a Servex agent too**, and it can be wrong: it falls back to a flat `session-<id8>` path (`DatedFiles.sessions.session_dir(id)`) when `SessionFolders.record_of(id)` finds nothing, even though the agent's real folder (from `whoami()`/`open_task()`) is a differently-named task dir. Confirmed live in this session (2026-12-07): the two disagreed.
- **`setting_sources:[]` agents** (`directory-mastermind`, `master-assistant`, page-assistant, every voice seat) get no CLAUDE.md or memory; only `opening()`/`system` text reaches them.
- **A missing role readme or skill file** falls back to "Load the X skill" in the first message, which the model may skip; `role_system()` has the same risk for the system-prompt path (`roles.js:184`, returns `null` on any missing file).
- **The design repo gets none of this repo's rules** — an agent there acting on this repo's muscle memory (role readmes, `agents.md`) is acting on rules that were never loaded.

## What is logged today about an agent's context

| Event | Logged? | Where |
|---|---|---|
| Spawn (id, role, model, task dir, parent, role readme path) | yes | `Lifecycle.agent_started`; task's `session.jsonl` line 1 `{assign:{…, role_readme}}` (`Agents.js:242`) |
| Role text / skills inlined, where (system vs message) | yes | `skills` stream `{agent, role, injected, where, fallback?}` (`Agents.js:260-263`) |
| Path files loaded into the system prompt, or missing | yes, when `spec.path` is set | `path_loaded` emit + the same `skills` stream entry (`Agents.js:287`, `:263`) |
| Role reminder fired | yes | `{type:"role_reminder", why, event}` emit (`Agents.js:1434`) |
| A readme or file read by the agent | no | only the raw transcript under `~/.claude/projects` |
| Cost and tokens | yes | `cache.jsonl`/`index.json`, `AISessionIndex.mjs` |
| Commits, task steps | yes | `ledger.mjs` on Edit/Write/Bash, `post-commit.mjs` |
| Context size by source (system prompt vs readmes vs tools vs memory) | no | the SDK exposes `SDKContextUsageCategory`; nothing records it |

## Our own skills: `.claude/skills/` vs `public/framework/ai/skills/`

`.claude/skills/<name>/SKILL.md` is the one set `roles.js` can inline: `skill_text(name)` (`roles.js:290`) reads exactly that path, `SKILLS_DIR` (`roles.js:272`). `public/framework/ai/skills/<name>/<role>.md` (e.g. `past-work/mastermind.md`, `past-work/worker.md`) are role-specific variants a skill's own `SKILL.md` points a reader to once it is already loaded — never read by `roles.js`, never auto-inlined.

## Does every kind of agent get "read the folder's readme"?

Two layers since 2026-12-07: the **chain at start** (what the agent is handed), and the **readme nudge** (`Servex/agents/ReadmeNudge.js`): before a Read, Edit, Write, Glob or Grep touches a folder whose readme the agent has not seen, a hook names it once (at most 3, nearest first).

- **Every Servex spawn (mastermind, minion, reviewer, clarity, voter, …), in any repo:** yes. The chain or `path-readmes` at start, then the nudge from its SDK hooks (`Agents.js` `readme_nudge()`, seeded with what the system prompt already holds). Off with `SERVEX_README_NUDGE=0`.
- **Agents with their own `system` brief (the voice seats, `fixer`) and one-shot forks:** no nudge, by design: they answer, they don't work in folders.
- **VS Code tab in this repo:** yes. `agents.md` says it, and `.claude/hooks/readme-nudge.mjs` (PreToolUse in `.claude/settings.json`) nudges; it stays silent when `SERVEX_MCP` is set, so a Servex agent is not told twice.
- **VS Code tab in the design repo:** no hook (that repo has its own settings); its CLAUDE.md names three files. A Servex agent spawned with `repo` = design does get the nudge.
- **Cloud agent (`/mcp/remote`):** no. `RemoteMCP.INSTRUCTIONS` is its whole brief; it reads files only through Servex tools, which no hook sees.
