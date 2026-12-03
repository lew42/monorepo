# Brief: every write path, and how pluggable the Store is (Budget: $6, Sonnet high)

Read briefs/common.md first (same folder). Output: `C:/Code/lew42/monorepo/public/framework/ai/sessions/2026/12/02/spawned/mastermind-js-env-architecture/map-stores.md`. The owner's words: requirements-2.md (D and E) beside the briefs folder.

## D. Every write path today (a table first, then evidence)
For each path: caller → who buffers → who flushes → who appends the bytes → what it validates → file:line.
1. The item tool's own append (Servex/agents/page_tools.js).
2. Servex `POST /api/item` → `record_lines`.
3. The browser: Item.Store channel → Outbox → dev server Append (and the Servex-first route).
4. `.claude/hooks/append.mjs` and `RecordWriter`.
5. Scripts that rewrite whole page.jsonl files (git grep `writeFileSync` near `page.jsonl` / `.jsonl` under Server/, Servex/, tools/, public/**/*.mjs). Count them; list the top ones.
6. Any other appender you find (DocStore, Servex append_log, page_set/page_add).
Then: where the paths DIVERGE (different validation, different line shape, locking/ordering, a fix in one that misses another). Give 2–3 concrete examples of divergence with file:line.

## E. How close is the code to ONE pluggable Store?
Target: the same Item class instance lives in a browser tab, a node server, or an agent's node env; only its Store differs (browser: deltas over the socket; node: append to JSONL; later a Durable Object with SQLite). Calling a method anywhere saves; replicas sync by broadcasting deltas to subscribers (as Tail does).
1. Read core/Item/Store.js, transport.browser.mjs, transport.tab.mjs (find them), RecordWriter, DocStore, Outbox, Saver. One line each: what it is, which side (browser/node/both).
2. Is there already a Store interface (append(lines), read(), subscribe())? Name its methods as they are. Which implementations exist?
3. Where does the class itself know about its environment (window, socket, fetch, fs) instead of asking its Store? file:line each.
4. Echo/duplicates: when a replica broadcasts a delta and the originating instance receives its own line back, what prevents double-applying? (ids? seq?)
5. Ordering/conflicts: two writers (agent + browser) on one file — what happens today?
6. What would have to change to make the Store the only environment-specific piece: a short ordered list, each step with its files and a rough size (S/M/L).
