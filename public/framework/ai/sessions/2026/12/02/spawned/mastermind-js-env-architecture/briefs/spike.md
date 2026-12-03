# Brief: throwaway spike — a real App + Page instance in node (Budget: $6, Sonnet, effort high)

Read briefs/common.md first (same folder), EXCEPT: you may write in a worktree you take and in your session scratchpad. Output report: `public/framework/ai/sessions/2026/12/02/spawned/mastermind-js-env-architecture/spike.md`.

Question: can a plain node process hold the framework's real classes, open a page's record, call a real method (add an item to a list), let the instance save itself to the page's JSONL, and have an open (headless) tab see it stream in?

1. `call({tool:"take_worktree"})` (Servex MCP) for an isolated worktree + its dev-server URL. Do ALL writing there. If refused, retry once a few minutes later; if still refused, work in a scratch copy and skip step 5.
2. Find how Servex already loads live instances in node (Servex/agents/page_tools.js, Item.Store / live roots). Reuse that loader; don't invent one.
3. Write ONE script `spike/js-env.mjs` in the worktree: import the framework classes, open a test page (make `public/framework/ai/spike-js-env/` with a page.jsonl, in the worktree), call `page.<list>.add({...})` or the real equivalent, let it save. Print the line that landed, the timings (cold import ms, open ms, add ms) and RSS memory.
4. Try and record which work: (a) the instance writes the file directly (fs append); (b) via the dev server's Append (socket/HTTP); (c) list.add of a class instance vs a plain {type} object; (d) instantiating `App` itself in node (or say what stops it).
5. Streaming: load the worktree page URL headless (`mcp__site__shot` or Playwright headless; never the owner's tabs), run the add, show the new item appears without a reload (DOM eval or before/after shots).
6. Note every node incompatibility you hit (window/document access, relative fetch, CSS imports) with file:line.
7. Do NOT merge. Commit the spike on the worktree branch so it can be inspected; leave the worktree; name its branch in the report.

Report: works / partly / no, with timings, memory, the lines, the screenshot paths, and the incompatibilities.
