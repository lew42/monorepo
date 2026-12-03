# Common rules for every minion of the JS-env architecture study

Load the `minion` skill first. Parent: mastermind-js-env-architecture. Card: /framework/ai/2026/12/02/js-env-for-agents-architecture-study/

- This is an ARCHITECTURE STUDY. Change NO live code, server or config. Read-only, except the one output file your brief names (and your own task log).
- Never kill or restart a dev server or Servex, never drive the owner's browser tabs, never `git stash`.
- Search with Grep/Glob scoped to the repo (rg is not installed in shells; use `git grep`). Never `find /`.
- Evidence is `path:line` for every claim. "Prove it's missing before you say so": a claim that something does NOT exist needs the search you ran.
- Output: one markdown file, conclusion first. Level 1 (top ~20 lines) = the answer in plain sentences; then sections with file:line evidence. Aim for 150–300 lines max. No pasted code blocks longer than 8 lines.
- Repos: monorepo = C:/Code/lew42/monorepo; design repo = C:/Code/lew42/design.
- The owner's goal (context): the right shape for how agents read and change app state (items, lists, pages, streaming, tools). Keep the system minimal: Item, List, Page and View only, no new concepts, no "parts"/"blocks" vocabulary.
- When done, end your turn with one line: the output path and the 3 most important findings.
