# Jobs — background work done by node, answered as a message

A job is work that needs no thinking, or only a little: reading files, searching, waiting for a
line in a log, checking syntax. Servex's own node process does it, so the agent that asked does
not have to sit and wait. The agent calls `start_job`, gets `{job_id}` back straight away, and
ends its turn. While the job runs, the agent can answer the owner, a child, or a sibling. When
the job finishes, the agent gets ONE message: at most 300 characters, plus the path of a file
holding the full result.

```
[from: job-7 · reply to: log agent-mastermind-x]
done: check: all 5 file(s) pass node --check (no page loads) · full: …/servex/logs/job-7.jsonl
```

A caller that is not a Servex agent but has an inbox (the cloud voice agent `voice-app`, a named
caller it minted — ask 2 — or a VS Code tab that ran `register_session`) gets the same line in its
inbox, so its next `updates` call carries it: fire several jobs, keep talking, read each result as
it lands (2026-12-07). `from` defaults to `ctx.caller` when left out, so a remote caller needs no
extra argument — its job's result lands in its own inbox automatically (ask 4, 2026-12-07). Any
other caller calls `job_result({job_id, wait_s})`, which waits up to `wait_s` seconds for the job to
finish. Test: `node Servex/agents/Jobs.test.mjs`.

## The kinds

| kind | args | what node does | measured |
|---|---|---|---|
| `read` | `files` or `glob`, `find?`, `full?` | reports each file's size, line count and the lines matching `find`; the full text only when `full` is set | 45 ms, 3 files |
| `grep` | `pattern`, `dir`, `glob?` | runs ripgrep in `dir`, or a node search when `rg` is not installed; refuses `/` or a drive root | 46 ms |
| `watch` | `file`, `pattern`, `timeout_s?` | follows the file until the pattern appears in new text, or until the timeout | the wait itself, plus up to 250 ms |
| `check` | `files` or `glob` | runs `node --check` on each file; it does **not** load pages | 65 ms, 5 files |
| `decide` | `question`, `files?` | reads the files, then asks Sonnet ONE question with no tools | about 2.6 s, about $0.05 with a 15 KB file |

Every `start_job` returned in 0–2 ms ([`jobs-proof.mjs`](../jobs-proof.mjs), all five started at once).

## Where a job shows up

- The full result is written to the `job-<n>` log through `host.store()`, Servex's single writer.
- When `from` is given, the caller's own log (`agent-<from>`) gets two lines:
  `{type:"job", state:"started"}` and `{type:"job", state:"done", ms, ok}`.
- A job is not an agent. It gets no registry row and writes nothing to `task.jsonl`.

## Which one to use

- **A job** — you need facts: read, count, search, wait, check. No tokens are spent.
- **`decide`** — you need one small judgment over facts node can gather ("do these three files agree?"). About 2–3 s, and costs roughly the gathered text in fresh tokens.
- **`fork_self`** — the decision needs everything you already know. The fork re-reads your whole context from cache, once for every turn it takes, so hand it facts a `read` job already gathered and let it answer in one turn.
- **A minion** — real work, with its own files to change.

## Traps

- `decide` uses the minimal config: `strictMcpConfig`, `skills: []`, `settingSources: []`, `tools: []`, and slash commands off. Without `strictMcpConfig`, the claude.ai connectors and skills still load, and one call cost **$0.21 (51k tokens)** instead of $0.05.
- A job never writes to repo files, never starts another job, and never starts an agent.
- `args` is an object. `tools.js`'s `server()` maps anything that is not a number, a boolean or an array to a string. So to register these tools in-process, that mapping needs an object case first.
- Wiring (stale note fixed, 2026-12-07 — it was already done): `tools.js`'s `tools(agents)` includes `job_tools(agents).map(caller_is_from)`, and `Servex.js`'s `for (const tool of tools(servex.agents)) servex.mcp.tool(tool)` registers them with every other agent tool — one line, not a separate wiring step.

✅ Done (2026-12-07, ask 4, `updates-fix`): deliver a finished job into an outside caller's inbox so `updates` carries it. Reapplied from commit 01f3356057 (was reverted with no reason given). It already addresses ask 2's caller naming with no new code: `tools.js`'s `caller_is_from` wrapper (line ~373) already defaults `start_job`'s `from` to `ctx.caller` — on the remote door that is ask 2's resolved per-connection caller (`voice-xxxx` or `voice-app`), so a remote caller's job result lands in its own inbox with no extra argument.

⬜ Open (ask 4, 2026-12-07): "let any remote tool run as a job" — `job: true` on a `call({tool, args, job:true})` returns a ticket at once and the tool's own result lands in the caller's inbox when it finishes, the same path a `kind` job already uses. Not built: `start_job`'s `kind` is a fixed, deliberately safe set of fast node-side operations (read/grep/watch/check/decide, never an agent, never a repo write); running an ARBITRARY tool (`shell`, `spawn_agent`, anything) in the background needs its own safety scoping (which tools are even safe to fire-and-forget) and its own tests — past the ~30 lines this task's brief capped it at. Logged here instead of attempted; the doorbell pattern ([cloud-voice-agent.md](../../ext/remote/doc/cloud-voice-agent.md), "Getting news back during a call") already works with today's fixed `kind` jobs.
