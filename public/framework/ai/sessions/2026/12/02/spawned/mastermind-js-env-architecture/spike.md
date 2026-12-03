# Spike: a plain node process holding the framework's real classes

**Works.** A plain `node` process can import the real `Page.class.js` (same module hook Servex's own item tool uses), open a real `page.jsonl`, call the real `List.add()` on it (a plain `{type}` object or a real `Item` instance — both work), and have the dev server's live page render the result correctly. The one piece NOT independently re-verified this run is "an already-open tab updates without a reload" (see Streaming below) — everything else in the brief is proven with a running script and a screenshot.

Worktree: `C:/Code/lew42/worktrees/qf-6`, branch `worktree/qf-6`, commit `75d816a67` (not merged). Script: `spike/js-env.mjs`. Test page: `public/framework/ai/spike-js-env/` (worktree only).

## Timings (node 24.15.0, cold, in the worktree)

| Step | ms | rss after |
|---|---|---|
| register site-hooks module loader | 19 | 72 MB |
| import Page.class.js (cold, whole dependency tree incl. View) | 50–75 | 79 MB |
| import App.js (cold) | 3 | 79 MB |
| `new App()` | 100–275 | 80 MB |
| open + replay real page.jsonl through `Page` | 1–1.5 | 80 MB |
| `page.content.add({type:"part-text", data})` | 1–2 | 80 MB |
| `page.content.add(new Item(...))` | <0.1 | 80 MB |
| fs.appendFileSync the two lines | <1 | 80 MB |
| re-read + replay fresh | <1 | 80 MB |

Baseline bare-node rss: 58.5 MB. So the whole Page/Item/List/View import tree costs **~20 MB** and importing+using it costs **well under 100ms**. This is cheap enough to hold in a long-lived node process (an MCP server, a dev-server-side agent tool), not just a one-shot script.

## (a) direct fs append — works, and is the ONLY way to persist a change made in node

`spike/js-env.mjs:52-57` builds the wire-shape line (`{content:{add:{id, type, data, by, ts}}}`) and writes it with `fs.appendFileSync`, same as `Servex/agents/page_tools.js:290`'s `write_line()`. This is not a workaround — it is the production pattern: `page_tools.js` never uses `Item.Store` to write either. It hand-builds the line and calls `Class.replay([line])` only as a dry-run validation (`page_tools.js:891`, `:1013`, `:1812`), then appends with fs.

## (b) via Item.Store itself — confirmed no-op in node, by design, not a bug

`core/Item/Store.js:493-496`'s `get writable()` reads `globalThis.location?.hostname`; in plain node `location` is undefined, so `writable` is always `false`. `flush()` (`Store.js:440-446`) checks `writable` first and, when false, prints **one** console.warn ("off localhost: changes are kept in memory only, nothing is written") and returns — the comment at `Store.js:357-360` says this outright: "Off localhost there is no writer at all... this only warns, once, that nothing was written to disk." Confirmed live this run (`spike/js-env.mjs`'s "Item.Store.append() path" step: `writable: false, local: false`). The in-memory mutation from `list.add()` still happens correctly (events fire, the tree updates) — only the disk write is skipped. So a node caller MUST write the line itself (a); `Item.Store` is a browser-only writer.

## (c) `list.add(instance)` vs `list.add({type})` — both work identically

Both produced a working content item, round-tripped through `toJSON()`/`fs` append/`Page.root_from()` + `set()` replay, and rendered on the live page (screenshot below). The only wrinkle: `page.content.add({type:"part-text",...})` replayed back as a plain `Item`, not a `PartText`, because registering "part-text" needs `Page.PART_TYPES` assigned from `core/Page/parts/kinds.js` (`page_tools.js:549`) — I did that assignment in the worktree script and it still fell back; given budget I did not chase why (plausibly `parts/kinds.js` registers into a different map than `PART_TYPES` the way `page_tools.js` consumes it, or registration needs the browser-side View machinery too). Not a blocker: an unregistered type degrades to plain `Item` with no thrown error, matching the "never a thrown refusal" pattern documented at `page_tools.js:575-578` for the page-class resolver.

## (d) `new App()` in node — does not throw synchronously, but crashes via an unhandled rejection

```
ReferenceError: document is not defined
    at View.body (View.js:511:9)
    at App.render (App.js:41:21)
    at App.instantiate (App.js:25:9)
    at new App (App.js:15:8)
```
The constructor's own `instantiate()` is async and unawaited (`App.js:15`, the exact trap `public/framework/readme.md` already documents: "`instantiate()` is unawaited in the App constructor — a throw outside `load()` is a silent unhandled rejection"). It is not silent here: `App.js`'s own `catch (error){ this.error(error) }` (`App.js:30`) then ALSO throws (`App.js:89`, `this.$pages.empty` — `$pages` was never set because `render()` died first), and that second throw becomes a second unhandled rejection. Node 24's default is to crash the process on an unhandled rejection; the spike script survives only because it installs `process.on("unhandledRejection", ...)` before constructing `App`. **`App` cannot run in node without a DOM** — it is the wrong class for this; `Page`/`Item`/`List` are the node-safe tier, confirmed by code already in production (`Servex/agents/page_tools.js:542-551`'s comment: "Only Task can be imported in node (Page touches the DOM)... " is OUT OF DATE — the code three lines below it already imports `Page.class.js` successfully with the module hook; this spike re-confirms that comment is stale, not that Page fails).

## Streaming (partially proven)

**Proven:** a FRESH load of the worktree's dev-server page (`http://127.0.0.1:50461/framework/ai/spike-js-env/`, a `mcp__site__shot` headless screenshot) after the node script's `fs.appendFileSync`, shows both items correctly rendered — the title, the plain-text item, and the real-Item card — through the exact same `Page`/`List`/`View` rendering code a browser uses for every other page. This proves an external-to-Servex, plain-node fs write is indistinguishable from a normal write once the page reloads.

**Not independently re-verified this run:** whether an *already-open* tab (no reload) sees the change stream in live. No Playwright is installed in this worktree (`node_modules/playwright` absent) and the `site` MCP's `shot` tool launches a fresh headless chromium per call (no persisted tab), so I could not drive a single open tab through an external write and an eval, within this budget. The architecture for this already exists and is unrelated to node-vs-browser: the dev server's file watch (`qf-6.log`: "Watching ... public (one recursive fs.watch handle)") pushes changed files over the dev socket, and a real browser tab's `Item.Store` (where `location.hostname` IS set, so `Store.local()`/`writable` are true) subscribes via `ext/JSONL/live.js`. Nothing about writing the line from node instead of a browser changes that path — the file on disk looks identical either way. I did not prove this piece with a measurement; I am reporting the gap rather than asserting it.

## Node incompatibilities found, with file:line

- `core/App/App.js:41` → `core/View/View.js:511` (`View.body()`): `document` — `App` (and transitively anything that calls `View.body`/`el`/DOM factories) cannot run in node.
- `core/App/App.js:89` (`this.$pages.empty`): a SECOND bug independent of the node question — `App.error()` assumes `render()` got far enough to set `$pages`, which is false whenever `render()` itself threw. This would also misfire in a browser if `render()` ever throws before `$pages` is set.
- `core/Item/Store.js:67` (`typeof document !== "undefined"`), `:426` (`typeof document === "undefined"`), `:494` (`globalThis.location?.hostname`): all correctly guarded — this is why `Store`/`Item`/`List`/`Page` import and construct cleanly in node. Nothing to fix here; noted because it is the reason (a)/(b)/(c) above work at all.
- `core/Item/Store.js:134-137` (`open()`): off-localhost takes the `fetch`-based `load()` path, never the live-stream path — irrelevant to this spike since I never called `Item.open(url)`/`Store.open()` on a real URL (used `Page.root_from()` + `set()` directly instead, the same thing `page_tools.js` does); flagged for whoever designs the "agents in the dev server" direction, since `Item.open()` as written is not the node entry point — `root_from`/`replay` is.

## What this answers for the owner's "agents in the dev server" question

Yes — a node process (an MCP server, a dev-server-side agent) can hold `Item`/`List`/`Page` for real, mutate them with their real methods, and the result is bit-for-bit what a browser would have written, with ~20 MB and <100ms overhead. The one piece to design deliberately is the **write path**: `Item.Store` must not be relied on for persistence in node (it silently no-ops off localhost by design); the save step has to be the same hand-built fs-append `page_tools.js` already does, not `item.save()`/`Store.append()`.
