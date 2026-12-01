# Servex: blank out secrets in logged command lines

Budget: $4. Load the `minion` skill first.

## Why

Servex records the command line of every process it starts or samples. An agent ran `curl -H "Authorization: Bearer gho_…"`, and the sampler wrote the full line, token included, into a session.jsonl. A log sweep committed it (f2a85c6173), and GitHub push protection now refuses every push of compliance/dev. The owner is revoking the token. This task fixes the cause so it cannot happen again.

## The change

1. Add `static redact(s)` to `Servex/SpawnLog.js`. It replaces secret values in a string with `***` and keeps the rest of the string:
   - GitHub tokens: `gh[opsur]_[A-Za-z0-9]{20,}` and `github_pat_[A-Za-z0-9_]{20,}`
   - `Bearer <value>` and `Basic <value>` (keep the word, blank the value)
   - Anthropic, OpenAI and OpenRouter keys: `sk-[A-Za-z0-9_-]{20,}`
   - `--token <v>`, `--password <v>`, `--api-key <v>`, `token=<v>`, `password=<v>`, `api_key=<v>`, `apikey=<v>`, matched case-insensitively
   - AWS access keys: `AKIA[0-9A-Z]{16}`
2. Use it wherever a command line is written: `Servex/SpawnLog.js:78` (`cmd: cmd.slice(...)`) and `Servex/Lineage.js:45`. Redact BEFORE `.slice`, so a cut can't leave half a token behind. Search `Servex/` for any other writer of `cmd:` into a log and use it there too.
3. Add assertions to `Servex/SpawnLog.test.mjs`: a curl line with a Bearer gho_ token, a `--token` flag, and a plain command that must come back unchanged. Use made-up tokens built at runtime (`"gho_" + "x".repeat(36)`), never a literal token-shaped string: GitHub push protection scans test files too.
4. Run `node Servex/SpawnLog.test.mjs` and `node Servex/Lineage.test.mjs`. Both must pass.
5. Add one line to `Servex/doc/processes.md` in "Who started this pid": command lines are redacted with `SpawnLog.redact` before they are written.

## How

- Work in a worktree (`take_worktree`). Commit by exact path, then `MSYS_NO_PATHCONV=1 node Server/merge.mjs <worktree>`. The push will fail until the owner unblocks it; that is expected, so say so in your log.
- Do NOT restart Servex. The mastermind decides when to restart.
- Never git stash. Never rewrite history. Never print or log a real token.
- Log progress as `{"log":{"msg"}}` lines in this folder's session.jsonl, and end with one line: the commit, the test results, and every place you redacted.
