# Every Servex agent now has a `repo` and a `path`

**`repo` is where the agent works; `path` is the folder it focuses on.** The readmes in its system prompt come only from that repo, from its root down to `path`. Landed on `compliance/dev` as 899198866 and live since the Servex restart at 21:02.

```js
spawn_agent({ role: "minion", repo: "C:/Code/lew42/design", path: "docs/blender", prompt: "…" })
```

## What changed

- ✅ **`repo` and `path` on spawn, resume and revive.**
  - `repo` is the agent's working directory, its git root and the source of its worktrees. It defaults to the monorepo.
  - `cwd` still works as the old name for `repo`.
  - `path` can be written relative to `repo` (`docs/blender`), as a site path (`/framework/ai/`), or as an absolute path inside the repo.
  - A path outside its repo is refused: `path "../x" is outside its repo "C:\Code\lew42\design". Give a folder inside the repo, or set repo to the repo that holds it.` A folder that does not exist is refused too.
  - The class is [`Servex/agents/AgentLocation.js`](../../../../../../../../../Servex/agents/AgentLocation.js), with its test [`AgentLocation.test.mjs`](../../../../../../../../../Servex/agents/AgentLocation.test.mjs) (22 checks).
- ✅ **The worktree pool only takes minions from the monorepo.** A minion in the design repo stays in the design repo. This is tested in `spawn-worktree.test.mjs`.
- ✅ **The agent card and `list_agents` show `repo` and `path`.** Older agents that only have a `cwd` show it as `repo`.
- ✅ **Docs are updated:** the spawn_agent tool description, [Servex/doc/spawn-agent.md](../../../../../../../../../Servex/doc/spawn-agent.md#where-an-agent-works-repo-and-path), [readme-chain.md](../../../../../../../../../Servex/doc/readme-chain.md), the agents readme, and the mastermind role.
- ✅ **No change to the git guard.** A fix that landed earlier today (5ecd2a47ac) already judges a command that `cd`s or `git -C`s into another repo by that repo. A monorepo agent running `git -C C:/Code/lew42/design pull --ff-only` is therefore no longer blocked.

## The probe's proof

The probe was a Haiku minion spawned with `repo: C:/Code/lew42/design` and `path: docs/blender`. It cost $0.17 and was stopped afterwards.

- **Only the design repo's readmes were loaded.** Its system prompt opened with `<path-readmes path="docs/blender" repo="C:/Code/lew42/design">` and held exactly `readme.md`, `docs/readme.md` and `docs/blender/readme.md`, none from the monorepo. Servex's own check logged the same: `{"where":"system","path":"docs/blender","files":["readme.md","docs/readme.md","docs/blender/readme.md"],"ok":true}`.
- **It ran git in the design repo, with no guard in the way.**

  | Command | Result |
  |---|---|
  | `git rev-parse --show-toplevel` | `C:/Code/lew42/design` |
  | `git fetch origin` | ok |
  | `git pull --ff-only` | `fatal: Not possible to fast-forward` (git itself: the branch has diverged, see below) |
  | `git commit --dry-run` | `nothing to commit, working tree clean` |
  | `git push --dry-run` | rejected, non-fast-forward (same divergence) |

  No output contained "GIT GUARD" or any hook refusal.
- **The `list_agents` row** read `"repo":"C:\\Code\\lew42\\design","path":"docs/blender","cwd":"C:\\Code\\lew42\\design"`.

## Open questions

1. **The design repo has no guard (a policy call; nothing was loosened).** The guard hooks live in the monorepo's `.claude/settings.json`, and the design repo has no `.claude/` and no CLAUDE.md. An agent working in the design repo can therefore run `git stash`, `reset --hard` or `clean` unchecked. The options:
   - **A. Leave it as it is (today).** Nothing blocks a pull, but nothing guards that checkout either.
   - **B. Give the design repo its own `.claude/settings.json` with the guard.** It would also need to learn that `pull --ff-only` is safe, or it would block pulls there.
   - **C. Have Servex attach the guard to every agent as an SDK hook, with a policy per repo.** For example, allow `pull --ff-only` and block stash, `reset --hard` and `clean`. This covers every repo in one place, and it is the recommendation if guarding is wanted.
2. **The design checkout has diverged, which is worth a look by whoever owns it.** Local `main` has one unpushed commit (`c267bc8 system: mirror Figma's final Index 3…`) and is two behind `origin/main` (`ead47ab`, `069103f`). That is why the pull and push above were refused. It is not caused by this change.
3. **Two tests were already failing before this change.** `Servex/agents/landing-check.test.mjs` and `prompt-tasks.test.mjs` fail on `compliance/dev` with or without it, and the merge confirmed that.

Brief: [requirements.md](requirements.md) · review: [review.md](review.md) (9 findings, all answered).
