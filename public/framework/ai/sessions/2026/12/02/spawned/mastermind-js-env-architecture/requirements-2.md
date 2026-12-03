# Added scope (from voice-app, 2026-12-02 ~17:39)

The owner's extra asks, folded into the study. Who covers each:

- **A. One tool registry?** Servex tools reach cloud agents over the Servex MCP and SDK agents as in-process `mcp__local__*` tools. Is that one definition, so a tool added to one appears in the other? If not, what would it take? → `minion-jsenv-map-servex` (added to its brief).
- **B. Roles.** What the item tool is for vs what a JS tool is for. Is one redundant? What JS really gains (loops, conditions, multi-step logic) and whether it is worth it; the owner isn't sure. → the mastermind, in the proposal.
- **C. How code gets in.** Transport: tool call → Servex → child process (IPC, socket, stdin?); state between calls (REPL-like per agent?); permissions; security risks. → the mastermind, from the maps and the spike.
- **D. Every write path today.** Who buffers, flushes and appends JSONL: the item tool's append; Servex POST /api/item → record_lines; the dev server's Append via the browser Outbox; append.mjs / RecordWriter; scripts that fs.writeFileSync whole page.jsonl. Divergent paths where a fix misses another? Goal: ONE data path for AI, UI and MCP. → `jsenv-map-stores` (briefs/map-stores.md).
- **E. Same API everywhere (the owner's target shape).** The same Item instance lives in a browser tab, a server, or an agent's JS env; only its Store differs (browser: deltas over the socket; server: append to JSONL; later a Cloudflare Durable Object with SQLite). Calling a method anywhere just works and saves; replicas sync by broadcasting deltas (as Tail does). How close is Item.Store, transport.browser.mjs / transport.tab.mjs, RecordWriter, DocStore, Outbox to that? What must change? Make it the centre of the proposal if it holds. → `jsenv-map-stores`.

# Last additions (voice-app, ~17:50)

The proposal must be SHORT and visual: one diagram, then decisions, then examples. "What we have may already be acceptable" is a valid conclusion; name its caveats plainly. Cover:

1. The item system is general (everything, not just pages).
2. Show the multi-step item tool flow: add an item, get its id, then change or move it by id, with a real example. → the mastermind ran it (demo/ beside this file).
3. Arbitrary instances in any list; how classes register (self-registration, lazy module map, module-path types).
4. Yesterday's "template" idea: one generic Item that stores which view/function draws it, its settings and child lists, instead of six part classes. Yes or no; no new vocabulary unless clearly worth it.
5. Use cases, each with files, code and the JSONL that lands: a page section bound to widget.js; a card with slots; a one-off row added by script; a task list; an agent fixing data with logic.
6. The real-time path end to end (write → JSONL → Tail → dev socket → tabs; tab change → Store → Servex /api/item or Outbox → file); what each option touches in it.
7. "What goes where": framework vs Servex vs dev server vs project, and why.
