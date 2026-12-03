# Brief: map the dev servers and the browser save path (Budget: $5, Sonnet)

Read briefs/common.md first (same folder). Output: `public/framework/ai/sessions/2026/12/02/spawned/mastermind-js-env-architecture/map-devserver.md`.

Map with file:line:

1. monorepo Server/Server.js and its plugins: DevSocket, Tail, Append, Tab, MCP.js (tools pages/eval/shot/claim). For each: what it does in one line, the entry point, the message shapes. How Tail streams a JSONL append to open tabs (fs.watch? explicit notify?). Does an append made by ANOTHER process (Servex, a node script writing the file directly) reach open tabs? Prove from code.
2. Append: what it validates (if anything) and who calls it.
3. eval/shot: how an MCP eval reaches a tab (open tab vs headless). Can a headless tab be driven for DOM/view work by an agent today?
4. The design repo C:/Code/lew42/design: its server.js — what it loads; confirm it loads no MCP; does it have Tail/Append? Does it import the monorepo framework, and how?
5. The browser: core/Item/Store.js channel "item_api" (Servex first, dev socket as fallback; the `warned_no_servex` line), Outbox, RecordWriter. Trace one browser edit from method call to bytes on disk, both paths. What validation each path does.
6. A failure matrix: rows = {Servex down, dev server down, both up}, columns = {agent item tool, browser save, live streaming to tabs, agent eval/shot}. Each cell: works / breaks / degraded, with the file:line that decides it.
