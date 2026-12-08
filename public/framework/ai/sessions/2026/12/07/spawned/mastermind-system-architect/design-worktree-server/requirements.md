# Servex: a worktree of the design repo gets its own dev server

**Asked by mastermind-generations (2026-12-08):** `C:/Code/lew42/design-ui` (a linked worktree of `C:/Code/lew42/design`, branch `task/generations-ui`, has `package.json` and `server.js`) could not be started: `start_server` said no project "design-ui". `Servex.js` `scan()` skips linked worktrees on purpose, and `Worktrees.js` lists only the monorepo's worktrees. The owner wants Generations UI work off the live tree, so minions need to see it at `design-ui.localhost`.

**Options, ranked:**
1. **Chosen:** `POST /api/projects` takes `start: true`, which registers the folder as a Servex-managed project (not `external`), so `start_server` and the proxy start it. About 5 lines, no new concept. Caveat: lasts until the next Servex restart (post it again).
2. Make `Worktrees.js` list worktrees of every repo Servex knows and auto-register them: bigger, and it touches worktree clean-up, which removes finished worktrees (risky for another repo).
3. Stop skipping linked worktrees in `scan()`: reverses a 2026-11-04 fix (a removed worktree kept coming back as a project).

**Done means:** after a Servex restart, posting `{name: "design-ui", path, start: true}` then `start_server({name: "design-ui"})` serves `http://design-ui.localhost/`. Doc: `Servex/doc/new-repo.md`, "A worktree of another repo".
