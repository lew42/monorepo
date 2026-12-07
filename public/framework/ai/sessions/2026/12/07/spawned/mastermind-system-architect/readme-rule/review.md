verdict: fix
1. [fix] `Agent.readme_nudge()` (Servex/agents/Agents.js, the new method after `reminder_text()`) does not seed the same readmes the system prompt actually carries, which the brief's item 2 asks for. Three ways it drifts: (a) `role_prompt()` uses `this.path ?? alias_path(this.role)`, but the nudge seeds only `this.path`, so an `ai-system-mastermind`/`servex-mastermind` gets nudged about readmes already in its prompt; (b) with no `path`, it seeds the repo root, which marks the root `readme.md` as seen when no chain was injected at all; (c) it seeds the full `readme_chain`, but `path_parts()` uses `capped_chain`, so a readme dropped "over the size cap" counts as seen and is never nudged. Simplest fix: seed from `path_parts(dir, {repo}).files` with the same `dir` that `role_prompt()` uses, and seed nothing when there is no dir.
2. [note] `.claude/hooks/readme-nudge.mjs` has no test of its own. `.claude/hooks/readme.md` says it was "proven by hand". I ran it once with real stdin JSON from worktree qf-3: it printed the right three readmes for `public/framework/core/Page/Page.js`. A tiny stdin test would match the other hooks in that folder, which each have a `*.test.mjs`.
3. [note] Glob and Grep only nudge when `path` is given. A bare `Grep` with no path searches the cwd and never nudges. That is reasonable, but neither readme says it.
4. [note] The measurement (12 nudges over 196 calls, about 1.8k chars; and 3 over 279) is logged in session.jsonl and in `.claude/hooks/readme.md`. 12 sits close to the ~15 line, so re-measure once it is wired in a busy tab.
5. [note] Worktree qf-3 is still checked out under the closed task (session.jsonl, last log line). The parent mastermind has to merge `worktree/qf-3` (commits 26c5ab39a1, 502d4d3662) and then `return_worktree('qf-3')`. The task log says so, so a fresh agent can pick this up.
6. [note] The `.claude/skills/minion/improvements.md` line (the stray `public/public/` write from `log`/`item` with a "public/"-prefixed path) points at a real tool trap that is outside this task. It needs its own fix in the path resolver, not just this note.

## Requirements
- 1 "One class, `ReadmeNudge`… unseen, nearest first, at most 3… nudged once per session… a Read of a readme.md marks it seen… skip node_modules, .git, the session store" — yes. Servex/agents/ReadmeNudge.js does all of this. `node Servex/agents/ReadmeNudge.test.mjs` passes 6 checks (run in qf-3). The repo root is the nearest `.git`, which is a file in a worktree.
- 2 "Servex agents: wire it into `Agent.sdk_hooks()`… readmes already in the system prompt start as seen… decide which get it" — partly. It is wired, it only adds context and never denies, and forks and `system` agents are excluded with the reason in a comment. The seeding does not match the prompt (finding 1).
- 3 "VS Code tabs: `.claude/hooks/readme-nudge.mjs`… state in `os.tmpdir()`… do NOT edit settings.json; the JSON block in the report and in `.claude/hooks/readme.md` under 'to wire'" — yes. settings.json is untouched. The block uses the same exec form as the existing entries.
- 4 "The nudge text, one line" — yes, the exact wording, in `nudge_text()`.
- Measure the cost — yes. Two transcripts were measured, both under 15, so nothing was tightened, and the reason is written down.
- Docs: Servex/agents/readme.md, .claude/hooks/readme.md, ai/doc/context-drift.md — yes, all three. ReadmeNudge is also added to the file list in Servex/agents/readme.md.
- Class with live instances page — n/a. It is in-memory hook state per agent, not something the owner would want to watch.
## Words
- Readme additions say what it is, where it lives and how it is wired, in plain sentences — yes.
- context-drift.md item 4 is one long sentence but clear — yes.
