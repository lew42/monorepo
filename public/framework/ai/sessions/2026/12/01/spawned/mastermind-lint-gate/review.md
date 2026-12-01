verdict: fix
1. [fix] The gate never sees design or starter work, though ask 1 names "design or a new starter repo". `merge.mjs` only lands monorepo worktrees, and `close_task` reads the task's `{"commit":{…, worktree}}` lines (Server/LintGate.mjs:142-161). This task's own design commit (design 591252c) and starter commit (starter 452e55e) are not in session.jsonl, because those repos don't log commits. So a close_task over design or starter web work always answers "skipped". Either install the commit-log hook (Server/git-hooks/CommitLog.mjs) in design and starter, or let `--task` take the repo and base explicitly. Then add a test with a commit from a second repo.
2. [fix] Ask 4 is not done yet. The session's last log (00:53:20) still lists "merge, Servex restart" as next. Worktree qf-4 (850cb947db) is not on compliance/dev (Server/LintGate.mjs is missing from the main tree), and nothing records a Servex restart or a live close_task call through the new `lint_override` schema. Merge the worktree, restart Servex, then confirm the tool schema shows `lint_override`.
3. [fix] A fresh agent could not continue from the task folder alone. session.jsonl has no log line for the design README commit, the starter `npm run lint` commit or the starter push. Requirements items 2 and 3 look undone from the folder, even though both repos show them pushed (`main...origin/main`). Log each commit hash with its repo.
4. [note] `TaskLoop.lint_gate` writes its own refusal text (Servex/TaskLoop.js:459) instead of calling `LintGate.refusal`. That leaves two formats for one message. The child process could print `refusal` in its `--json` answer instead.
5. [note] `LintGate.pages` keeps at most 5 pages "as an even spread" (Server/LintGate.mjs:59-60) and silently drops the rest. A change that touches 12 pages lints about 4, so a new P0 on a dropped page lands with "lint: pass". Name the skipped pages in `sentence()`, so the pass is not overstated.
6. [note] When a task's worktree has already been removed, `main_of` falls back to the missing path. `task_changes` then drops the commit (LintGate.mjs:150-151), and the gate reports "no web files in the task's commits", which is wrong. A worktree that is gone should say so in `why`.
7. [note] The doc trail is complete and indexed. Server/readme.md lists LintGate.mjs, Servex/doc/landing.md has the "Lint gate" section, task-loop.md links it, the lint readme documents the `overrides` seam, and agents.md, the design README and the starter README carry the one-line rule with the exact command. Every new class has a core test (LintGate.test.mjs, TaskLoop-close.test.mjs).

## Requirements
- 1 "A landing gate … affected pages at 1000 and 1920, plus 500 for /system/" — partly. Monorepo: yes (merge.mjs:630-643, TaskLoop.js:435-440, widths LintGate.mjs:64). Design and starter: no, see finding 1.
- 1a "Block only on NEW P0s compared with the base" — yes. `new_p0` counts by width, check and selector (LintGate.mjs:78-89), and test 2 covers a legacy P0.
- 1b "Report P0 and P1 in the close record" — yes. `complete.lint` holds {ok, P0, P1, new, pages}, and merge.mjs writes the result line to .merge-landed.json.
- 1c "Hook into Servex's landing check and close_task" — yes for merge.mjs and close_task. `Agent.landing_check` is not touched, which is acceptable because it only checks for missing files.
- 1d "Fast: only changed pages; skip when no web file changed" — yes. The early return is at LintGate.mjs:96, and test 3 asserts the linter is never called.
- 2 "one line in agents.md and in the design and starter READMEs, with the exact command" — yes: agents.md, design README.md:16 and starter README.md:10.
- 3 "starter gets npm run lint … Pushed" — yes. starter/package.json has `"lint": "node lint.mjs"`, and 452e55e is pushed.
- 4 "Tests: a P0 regression blocks, a legacy P0 does not, no web change means no run. Restart Servex" — tests yes (LintGate.test.mjs, cases 1-4). Restart: no, see finding 2.
- Class page: LintGate is a static gate with no live instances or state → [note]-level n/a.

## Words
- content 1 (one takeaway, plain sentences) — yes. The landing.md section opens with the owner's goal, then six numbered steps.
- content (exact commands given) — yes. Every rule line carries the full `node …/lint.mjs <url> --widths …` command.
- content (no jargon undefined) — yes. "P0" is defined by the linked LAYOUT-LAW. "base vs head" is explained in landing.md step 2.
