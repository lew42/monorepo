# Servex agents: `repo` and `path`

The owner's voice ask (Dec 1), verbatim in the spawn prompt logged in the Servex agent store for `mastermind-spawn-repo-path`; the essence:

Every Servex agent gets two clear location settings.

- **repo** is the root: the agent's working directory, its git root and its worktree source (`C:\Code\lew42\monorepo`, `C:\Code\lew42\design`).
- **path** is a folder inside that repo, the agent's focus. The system prompt gets the readme chain from the repo root down to that folder, and nothing from other repos.

## Deliverables (the acceptance test)

1. `repo` and `path` on spawn_agent, resume and revive. `cwd` stays as a deprecated alias for `repo`. A relative `path` resolves against `repo`; a `path` outside its `repo` is refused with a clear error.
2. The worktree pool, the git guard hooks and any monorepo-only rules key off `repo`. An agent started in the design repo can `git pull --ff-only`, commit and push there. If that needs a policy call, write the options down rather than loosening the guard.
3. `repo` and `path` on the agent card and in `list_agents`.
4. The spawn_agent tool description and `Servex/doc/spawn-agent.md` updated.
5. A live probe: an agent with repo = the design repo and path = a folder in it; its system prompt holds only the design repo's readmes; it can run git there; then it is stopped. A core test.

Then review, merge, restart Servex. Report: [report.md](report.md) (what changed, the probe's proof, the open policy question). Work: branch `task/spawn-repo-path`, worktree `qf-4`. Review: [review.md](review.md).
