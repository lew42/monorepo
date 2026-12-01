verdict: fix
1. [fix] Ask 5 isn't done yet: no probe agent was spawned with `repo` = C:/Code/lew42/design. Nothing in the task folder or in the last log line (session.jsonl, 20:53) shows a probe's system prompt holding only the design repo's readmes, a `git pull --ff-only` or commit run there, or the probe being stopped. Run the probe and log its proof before landing.
2. [fix] Ask 2's guard claim ("git-guard: no change needed", session.jsonl 20:53) is only argued, never shown, and the owner said the guard blocks those agents today. The argument holds on paper: the guard is loaded only through the monorepo's `.claude/settings.json`, C:/Code/lew42/design has no `.claude/`, and the guard checks the session's cwd. The old block was most likely an agent whose cwd was the monorepo running `cd ../design && git pull`. The probe in finding 1 has to prove the claim, and the report must say in plain words why the block happened before.
3. [fix] Servex/doc/spawn-agent.md:597 (diff line 597) links the open guard question to `public/framework/ai/sessions/2026/11/30/spawned/mastermind-spawn-repo-path/report.md`, which doesn't exist (the folder holds only session.jsonl, past-work.md, review/ and shots/). Write the report with the policy options, or move the question to `.claude/hooks/readme.md` beside the guard and link that instead.
4. [fix] The task folder has no requirements.md. The owner's brief (asks 1–5) exists only in the Servex spawn log (`%LOCALAPPDATA%/lew42/servex/logs/agent-mastermind-spawn-repo-path.jsonl`), so a fresh agent can't continue from this folder alone. Save the brief there.
5. [fix] Servex/agents/roles/mastermind.md:59 still says "`model`, `effort`, `cwd` override the role's defaults". It should say `repo` (with `path`), since `cwd` is now the deprecated alias.
6. [note] Servex/doc/readme-chain.md doesn't mention the new `{repo}` option on `readme_chain` / `first_prompt` / `capped_chain`. It also doesn't say that an agent in another repo gets that repo's root readme from `directory_of`. That is the module doc for the seam this diff changed.
7. [note] Servex/agents/Agents.js:187-188: on a resume, the catch retries `AgentLocation.of({repo})` with the same repo. If the repo folder is gone (a removed worktree), the retry throws the same "not a folder on this machine" error, so the fallback only helps a missing `path`. That's harmless while `revivable()` already refuses `cwd-gone` (Agents.js:717). The comment at :184 promises more than the code does.
8. [note] A path that names a missing folder is now refused for every fresh spawn, as it was before with `dir_of`. The role-alias default (`alias_path`) goes through the same check, so a role whose alias folder is ever moved will fail to spawn rather than start without its chain. That's acceptable, and worth one line in spawn-agent.md.
9. [note] What works, checked against the brief: asks 1, 3 and 4 are met in the diff (AgentLocation.js, card/list_agents/registry rows, tools.js description, spawn-agent.md section). The pool gate keys off the repo's git source (spawn-worktree.test.mjs adds the other-repo case). `node Servex/agents/AgentLocation.test.mjs` passes 22 checks in worktree qf-4. The class is small and clear; I found no simpler shape.

## Requirements
- 1 "Add repo and path to spawn_agent, resume and revive; cwd a deprecated alias; relative path resolves against repo; reject a path outside repo" — yes — AgentLocation.js:43-63, Agents.js reopen() :787-795, tests §1-3
- 2 "Pool, guard and monorepo-only rules key off repo; a design agent can pull, commit, push" — partly — the pool does (Agents.js:200); the guard claim isn't proven (finding 2)
- 3 "Show repo and path on the agent card and in list_agents" — yes — Agents.js card() :1882, tools.js list_agents `located`
- 4 "Update the spawn_agent tool description and spawn-agent.md" — yes — tools.js :539-548, spawn-agent.md new section; one stale line in mastermind.md (finding 5)
- 5 "Prove it live with a probe; add a core test" — no — the core test exists, the probe doesn't (finding 1)
- Class page for AgentLocation — n/a — a Servex location value with no live state to watch
## Words
- spawn-agent.md section — yes — plain, with one JS example, and it leads with the two settings
- tool descriptions — yes — short, and each names its default
- broken link — no — report.md is missing (finding 3)

Widths given: shots/framework-1920.png only. The diff changes no page, so I answered only Requirements and Words.
