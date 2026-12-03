# Item — an arbitrary persistent thing: an id, a data bag, one `set(delta)`, a place to save, a place to be seen. No children of its own.

## One persistence system with Page

`Page extends Item`: [core/Item](/framework/core/Item/) and [core/Page](/framework/core/Page/) are one system, split by readme only. **Item** is the generic log-backed object: one JSONL log, `set(delta)`, replay on open, children saving through their parent, `live()` tailing. **Page** adds a url, routing, parts, layout and the inbox. So: how a thing saves, replays and streams goes in *this* readme; anything about a url, the Router, content parts or the page tools goes in the [Page readme](/framework/core/Page/readme.md).

**Classes that extend Item today** (`grep -rn "extends Item" public/framework`):

- [List](/framework/core/List/) (`List.js`): an ordered, announcing collection of Items.
- [Page](/framework/core/Page/) (`Page.class.js`): an Item with a url; its parts [PageText, PageHeading, PageCard, PageLink, PageContentItem](/framework/core/Page/parts/) are Items too.
- [Task](/framework/core/Task/) (`Task.js`): one task's state machine, replayed from `task.jsonl`.
- [Session](/framework/core/Session/) (`Session.js`): a session record.
- [Dated](/framework/core/Item/Dated/) (`Dated.js`, with `Dated.Index`): a collection filed by day (`<root>/YYYY/MM/DD/<slug>/`) and its pointer rows; the first is projects. Not an Item itself: its index is. Node half: `Server/DatedFiles.mjs` (doc `Server/doc/dated-files.md`).
- [Panel](/framework/ext/Panel/) (`Panel.js`) and `Block` (`ext/editor/blocks.js`): layout and editor pieces.
- `Item.Store` (`Store.js`) is not an Item; `Page.Reader` extends it. `DocStore` (`DocStore.js`) extends it too: the same lines over one WebSocket to a Cloudflare Durable Object (the Room Durable Object, [worker/room.js](../../../../worker/room.js); [worker/readme.md](../../../../worker/readme.md)).

**When to reach for which:** a **List** when something is ordered and needs watching (events are built in — there's no event-less variant any more); an **Item** when it is a thing (an icon, a title, saved); a **Page** when it has a URL.

**page.items — an item saved in its own file.** Any list member with `file` and/or `path` keeps its own lines in a file beside the page that lists it instead of a line here: `file_url()` resolves it (against `this.parent`'s own url, never `root()`), `load()` answers the shared live object (`Item.open`, one per url — two pages that list the same file share it), and its id defaults to the file's name. `public/live/readme.md`, "an item in its own file", and `Page.class.js`'s `items` getter. **The Store owns how an item's lines arrive and become an object** (`Store.url_of`, `Store.load`, `Store.class_for`, `Store.root_from`, `core/Item/Store.js`, 2026-11-09); `Item` keeps `file_url()`, `load()`, `class_for()` and `root_from()` as one-line forwarders, so a second store never means editing Item.

## Architecture

```js
Item = Events(Object)                 // ✅ landed 2026-10-02 — on/off/emit come from the Events mixin
  id, data: {}                        // get(key), put(key, value) — seams over `data`; Page overrides both
  set(a, b)                           // ✅ one delta: a method key calls it, a nested .set() recurses, else data + emits "change"/"delta"
  unset(...keys)                      // ✅ clears data keys, saved as {"unset":["k"]}; set({k: undefined}) is the same (doc/line-format.md)
  store: Item.Store                   // ✅ a Store attached (core/Item/Store.js) replays (each entry through `host.replay_line`, default `set`; `Item.replay(lines)` is the node twin) / appends / tails one .jsonl file — it writes through FsFile.send, the one file API (ext/filesystem)
  view                                // getter/setter; lazy `new constructor.View({item})`: a class's OWN view, when it has one
  views: []                           // ✅ every live default view drawing me (ux/Content/Object/DefaultView.js; ask 33)
  remove(), root(), contains(item), walk(fn), find(id), save(), delete()
  toJSON(), static hydrate(json), static register(Class, name), static open(src)   // open(url): ONE root per url, the same live object for every caller
}
 └─ Ref (Ref.js)                     // ✅ points at an item somewhere else: {path} or {url, path}; resolve() → the live target, or null (gone)
 └─ Page (core/Page)                  // ✅ Page extends Item directly (2026-10-03 — PageLog, a middle class, folded in)
     pages: List                      // its sub-pages
     content: List                    // its visible blocks, made lazily
     the page.jsonl bits: keeps every line, emits "line", set()/file()/tab()/place()
```

**Item itself has no list of its own — no `items`, no `add`/`move`/`order`.** Those collided
with Page's own `add(name, child)`/`move(url)` (about 70 methods already in use), so lists are
a PROPERTY instead of an inheritance: something that needs children gives ITSELF a named
`List` (`core/Item/page.js`'s own `DemoCard` does this in its constructor; `page.pages` and
`page.content` are Page's). There is one `List` class, not two — `LiveList` was merged into it
2026-10-02 (the owner: "scrap LiveList everywhere… List itself gets Events built in"); see
`core/List/readme.md`.

## Use

Saving to a `.jsonl`: [core/Page/doc/jsonl.md](../Page/doc/jsonl.md) ("The store").

**A log file (`.jsonl`) — the usual way.** Every change is one appended line; opening the file replays them.

```js
const doc = await Item.open("/framework/core/Item/live/demo.jsonl");   // replay every line, then tail
doc.content ??= new List({ owner: doc, name: "content" });             // a class gives ITSELF a list
doc.content.add({ id: "hello", data: { text: "Hello" } });           // appends {"add":…} through FsFile.send
```

**A whole JSON file.** [`FileSaver`](/framework/ext/Saver/) (`ext/Saver/FileSaver.js`) rewrites the file through `FsFile.write`:

```js
const doc = await Item.open(new FileSaver({ path: "/data/doc.json" }));
doc.save();
```

Wire format is `{ type, id, data, <listname>: [...] }` — each List property an Item gave
itself, written under its own name, omitted when it never made one. All user state lives under
`data`. Headless, runs in node.

## References: `Ref` (2026-10-28)

A `Ref` is a small Item that points at an item living somewhere else, so the same thing can show in two places without a copy. It stores only where the target is: `{"type":"Ref","path":"tasks.ui"}` in the same file, `{"type":"Ref","url":"<folder or .jsonl>","path":"tasks.ui"}` in another.

```js
const ref = new Ref({ url: "/framework/ai/sessions/…/child/", path: "tasks.t1" });
await ref.resolve();          // Item.open(url) (one root per url, live), then root.get(path)
ref.target;                   // the child's live task, or null when it is gone
new RefView({ ref });         // a row: "child › task", redrawn when either changes; "gone: …" when missing
```

- A missed path falls back to its last part, the id, through the root's own index (`find`), built on that miss and never saved.
- Within one file, `Ref.shown(item)` says where an item is shown, and `Ref.repath(item, old_path)` re-paths those Refs after a move (one line each); `List.move` calls it on every move to another list, so a drag re-paths by itself.
- Across files, a move leaves `{moved_to: {url, path}}` at the old place (`item.move_to({url, path})`, the one move verb; `move_to(list)` moves inside the file); an old Ref follows it and takes the new address. The handoff (`move_item`) writes one (doc/ref.md, Forwards).
- Where it is used: the session page lists each child session's open tasks through Refs (`core/Session/SessionTasks.js`). How it works and why: [doc/ref.md](./doc/ref.md). Test: `node Ref.test.mjs`.

## The line, hooks and calls (Wave 1 B, 2026-10-31)

- **A key's spelling says what it does (D13):** `name` is data or a step into a child, `name()` calls a method, `#id` picks a list item. Old bare shapes still replay. `Store.marked_lines` (on since 2026-11-02) makes `act` and list-item changes write the marked spelling; every reader reads both ([doc/line-format.md](./doc/line-format.md), helper `LineKey.js`). Tests: `line-format.test.mjs`, `line-readers.test.mjs`.
- **`set_<key>(value)` is a hook (D17):** `set()` calls it for that key, it stores with `this.put`, and a direct call saves too; it runs live, from another tab and on replay: [doc/hooks.md](./doc/hooks.md). Test: `hooks.test.mjs`.
- **`unset(...keys)` clears a field so a reload agrees (T5):** one line `{"unset":["color"]}`; `set({color: undefined})` is the same; a key never set writes nothing; hooks are not run: [doc/line-format.md](./doc/line-format.md#clearing-a-field-unset). Test: `unset.test.mjs`.
- **A read line that names something not there is reported, never refused (T6):** a List id that is no member, or an object under a list member that names no method, field or data; still stored as data, counted in `Item.unknown_keys`, warned in node: [doc/line-format.md](./doc/line-format.md#a-line-that-names-something-that-is-not-there). Test: `unknown-key.test.mjs`.
- **One action saves one line per item (T2), and every change says where it came from (T1):** `Store.flush` folds the data lines that name the same item (a page edit: 2 lines, not 3; `Task.wait()`: 1, not 8); `item.batch(fn)` holds the store across an await; every `change` event ends with `{source: "local" | "replay" | "remote"}`; a reaction to a line read live is not saved: [doc/batch.md](./doc/batch.md). Test: `batch.test.mjs`.
- **Typing saves one line, not one per key (phase-1 §11):** in a browser a data line waits for the next keystroke on the same item (300 ms pause, 2 s at most, blur, page hide, or any other line), then goes as one folded line; off in node (`Store.coalesce = null`): [doc/batch.md](./doc/batch.md#typing-many-keystrokes-one-line). Test: `coalesce.test.mjs`.
- **`as_call(name, [args], body)` saves a method as one line (D14),** outermost only, never on replay: [doc/call.md](./doc/call.md). Test: `call.test.mjs`.
- **While any store replays, no store saves** (`Store.replay_depth`); `set()` refuses a function, DOM node or cycle; a throwing view listener cannot stop a save; a running task's `ran_since` is saved data: [doc/core-fixes.md](./doc/core-fixes.md). Test: `item-core.test.mjs`.

## Click-through tests
Each test file below opens as a page: one block per test, its checks as green/red lines, the instances and saved logs drawn open. Edge cases are closed "edge case" blocks; a node-only test is listed, not run. Same files run with `node <file>`.
- [act.test.mjs](/framework/core/Test/view/?file=core/Item/act.test.mjs) — a button saves its verb once
- [replay.test.mjs](/framework/core/Test/view/?file=core/Item/replay.test.mjs) — what replay runs again: change lines against act() lines (the replay lab's facts)
- [line-format.test.mjs](/framework/core/Test/view/?file=core/Item/line-format.test.mjs) — `name`, `name()`, `#id` read and written (D13)
- [line-readers.test.mjs](/framework/core/Test/view/?file=core/Item/line-readers.test.mjs) — every other reader of a line takes the marked spelling; the main flows with `marked_lines` on
- [hooks.test.mjs](/framework/core/Test/view/?file=core/Item/hooks.test.mjs) — `set_<key>` hooks (D17)
- [call.test.mjs](/framework/core/Test/view/?file=core/Item/call.test.mjs) — `as_call` saves a method as one line (D14)
- [unknown-key.test.mjs](/framework/core/Test/view/?file=core/Item/unknown-key.test.mjs) — a line naming a missing member or an unknown verb is reported, still stored (T6)
- [batch.test.mjs](/framework/core/Test/view/?file=core/Item/batch.test.mjs) — one line per item per action, `batch()`, the `source` of a change (T1, T2)
- [coalesce.test.mjs](/framework/core/Test/view/?file=core/Item/coalesce.test.mjs) — typing: many keystrokes, one saved line
- [unset.test.mjs](/framework/core/Test/view/?file=core/Item/unset.test.mjs) — clearing a field replays, also from a snapshot (T5)
- [item-core.test.mjs](/framework/core/Test/view/?file=core/Item/item-core.test.mjs) — the core's safety fixes
- [bind.test.mjs](/framework/core/Test/view/?file=core/View/bind.test.mjs) — `view.bind(item, key, fn)`: binds now and on change, one draw per frame, unbinds on remove (D7, built; in `core/View`)

## Snapshots (Wave 2 E, 2026-10-31)

`Item.open` can start from `task.snapshot.json` beside the log (the item's saved shape and how far into the log it reaches) and replay only the lines after it; `node Server/Snapshots.mjs <path>` writes them after proving they equal a full replay (dry run by default). The log is never touched, a stale snapshot (log rewritten, or made by other replay code: it stores a hash of the classes' source) is ignored with a warning, `page.jsonl` is not covered. 8,360 lines: 400 ms to 30 ms. Where it lives, who writes and reads it, and the alternative not taken: [doc/snapshots.md](./doc/snapshots.md). Test: `snapshot.test.mjs`.

## Where an item saves (the rule, 2026-10-20)

An item added to a parent logs its deltas to the parent's store. Not every item needs a file. An item breaks out by need: first it lives inside the parent's file, then in its own `thing.jsonl`, then in its own `thing/` directory once a real file must sit beside it.

- ✅ An item added to a parent's `List` logs to the parent's store, and **every hop names its list**: `{"kids":{"add":{...}}}`, then `{"kids":{"k":{"set":{...}}}}` (`#k` when `Store.marked_lines` is on). A reload replays it with one `get()` per name, never a search. (`Item.test.mjs`, `persistence.test.mjs`)
- ✅ A **dotted key** is the same path, flat: `{"kids.k":{"set":{...}}}`. Each level's `get()` takes the first name and hands the rest down, so a List (or any subclass) decides how it looks up its own members. `get("kids.k")` reads the same path. The writer still writes the nested form. So a data field can no longer be named with a dot (`"v1.2"`): a new dotted key is always a path. ([ids-and-paths.md](/framework/core/Session/tasks/data-shapes/ids-and-paths.md), DECIDED)
- ✅ `get(key)` no longer searches every list. An **old line** that names a member by its id alone (`{"k":{…}}`) still replays, from the first list that has it (`member(id)`); it is counted in `Item.old_hops` and warned once in node.
- ✅ `by` and `ts` on a line are the writer's stamp, never data: `replay_line` holds `ts` in **`Item.clock`** while the line applies (`Task.clock` is the same clock), for every Item. A Page keeps the whole line in `jsonl_lines`.
- ✅ `item.set("prop", anotherItem)` **adopts** it: its parent is the item, its slot is `prop`, its later changes are written under `prop` (`{"prop":{"set":{…}}}`), and a replay makes the saved `{type, id, data}` an Item again. (`Item.test.mjs`)
- ✅ Fast at size: a `List` keeps an id-to-member `Map`; `find(id)` (deep) is a `Map` rebuilt once per list change (`Item.generation`); `lists()` is cached. The largest voice session (8,360 lines) replays in about 200 ms (2.1 s before, 2026-10-28).
- ✅ The persistence matrix: Item, List, Task, Prompt, Question, Session and Page, as the root of a file and nested, for add, set, move, remove and replay, through a real Store, a second tab and a fresh replay: `node persistence.test.mjs`. The whole path, hop by hop: `node delta-flow.test.mjs` (runs [seat g's demo](/framework/core/Session/tasks/data-shapes/seats/delta-flow/delta-flow.md)).
- ✅ Own file: an item with its own store, or marked `_own_file`, is skipped by the parent's store (`Store.js` `owned_below`). `Task.open_ref` does this.
- ✅ One tail: every store and `JSONL` instance tails through `ext/JSONL/live.js` `stream()`. Items, pages and tasks reach it through `Store.open()`; the board logs through the `JSONL` class, which calls `stream()` directly.
- ✅ A button saves its verb: `item.act("start")` runs the method and records `{"start":{}}` (muting that item's tree and the ancestors' own derived changes, so a parent that completes because its last child did is not saved as extra lines: `Store.mute`, `muted_at`; an unrelated item's write during the verb is still saved). A record file's store (`task.jsonl`, `session.jsonl`, ...) posts that line to Servex `/api/item` first (the item tool's writer, loopback only: its hooks start the agent on Approve), stamped `by: "owner"` and `ts`, with the numbered dev-socket append as the fallback ([doc/transport.md](./doc/transport.md)); `Item.Store.channel = "socket"` skips Servex. Why: [doc/architecture.md](./doc/architecture.md#a-button-saves-its-verb-through-the-item-tool). (`act.test.mjs`)
- ✅ An item moves home: `{"tasks":{"<id>":{"move":{"to":"<folder url>"}}}}` (the old `{"<id>":{"move":…}}` is still read) through the item tool (or `spawn_agent` with `task: {from, id}`) moves a subtask out of its parent's log into its own folder, with its id, every line of its history, and one `{"task", "as"}` reference left behind. Why: [doc/architecture.md](./doc/architecture.md#an-item-moves-home-with-its-id-its-history-and-one-reference). (`item_tool.test.mjs`)
- ⬜ Dynamic upgrade (an item moving itself from the parent's store to its own file when it needs one) is a noted idea, not built.
- ⬜ A general RENAME (a `Dated`-store item's own folder tracking its title, with every reference — follows, links, index rows — updated in one step) does not exist, and a per-caller version was tried and dropped (voice sessions, 2026-10-25): `Servex/agents/Sessions.js`'s `rename_session` only retitles, on purpose. Moving the folder breaks the session's own item-tool `path`, handed out once at spawn and reused for the rest of that session's life — the very agent asking for the rename would lose its own record-keeping path the instant it ran, with no way to tell it the path changed mid-conversation. A bookmarked dated-folder url would 404 the same way (`Servex/agents/page_tools.js`'s `DATED_SESSION` checks the literal typed path). A real fix needs a resolve-by-id indirection here, in `Dated` or `Item`, so every dated-store item (sessions, cards, tasks) can move without breaking what already pointed at the old path — not built yet.

Code pointers and findings: [doc/architecture.md](./doc/architecture.md#items-save-through-their-parent).

The target model (the owner, 2026-10-21): any item holds items on demand, adding is a reference and moving is explicit, every added item gets persistence recursively, storage targets vary and are visible: [doc/owner-2026-10-21-items-hold-items.md](./doc/owner-2026-10-21-items-hold-items.md).

A testing system is a need, not now (2026-10-20). Tests today are plain node files (`node Item.test.mjs`). The core test the [Item page](/framework/core/Item/) draws step by step is `Item.steps.js`; `node Item.steps.test.mjs` runs the same steps. The page's life-cycle picture is `Item.life.js` and its method pages are `Item.methods.js` plus `doc/method/<name>.md` for `set`, `get` and `toJSON` ([ClassDoc](/framework/ext/Doc/doc/class-doc.md)).

## Map

| File | What it does |
|---|---|
| `Item.js` | the class: `Events(Object)`, `id`/`data`, `set(delta)`, `store`, `view`/`views`, `remove`/`root`/`contains`/`walk`/`find`/`save`/`delete`, `toJSON`, `static hydrate`/`register`/`open` |
| `Store.js` | one `.jsonl` file = one object's history: `attach`/`flush`/`replay`/`read`/`tail`, the merge/batch/coalesce rules |
| `Snapshot.js` | the sidecar cache (`task.snapshot.json`): an item's saved shape plus how far into the log it covers |
| `LineKey.js` | strips the D13 marks off a saved line's keys (`start()` → `start`, `#c3` → `c3`) |
| `RecordWriter.js` | the one writer for record files (`session.jsonl`, `task.jsonl`, `page.jsonl`, `improvements.jsonl`): posts to `POST /api/item`, falls back to a plain append |
| `Outbox.js` | the browser's wire queue: every line leaves through here over the dev socket and stays until acked, replayed from `localStorage` after a reload |
| `Ref.js`, `RefView.js`, `RefView.css` | `Ref`: a small Item that points at an item elsewhere (`{path}` or `{url, path}`); `RefView` draws it as a row |
| `Dated.js` | a collection filed by day (`<root>/YYYY/MM/DD/<slug>/`) with one pointer row per item; node half is `Server/DatedFiles.mjs` |
| `page.js` | the Item class page: draws `Item.life`, `Item.steps`, `Item.methods`, the `watch/` tree builder |
| `Item.life.js`, `Item.methods.js`, `Item.steps.js` | the class page's three feeds: the life-cycle picture, one line + example per method, and the core test as steps |
| `*.test.mjs` | `Item.test.mjs`, `Item.basic.test.mjs`, `Item.steps.test.mjs`, `Dated.test.mjs`, `Ref.test.mjs`, `RecordWriter.test.mjs`, `Store.test.mjs`, `Outbox.test.mjs`, `act.test.mjs`, `batch.test.mjs`, `call.test.mjs`, `coalesce.test.mjs`, `delta-flow.test.mjs`, `hooks.test.mjs`, `item-core.test.mjs`, `line-format.test.mjs`, `line-readers.test.mjs`, `persistence.test.mjs`, `replay.test.mjs`, `replay-vs-open.test.mjs` (fails on purpose, a known bug), `reset.test.mjs`, `snapshot.test.mjs`, `transport.test.mjs`, `unknown-key.test.mjs`, `unset.test.mjs` — see "Click-through tests" above for what each proves |
| `transport.browser.mjs`, `transport.tab.mjs` | not unit tests: a two-real-tab browser check, and the headless "tab" child process `transport.test.mjs` drives |
| `doc/` | `architecture.md` (why, first), `decisions.md`, `line-format.md`, `hooks.md`, `batch.md`, `call.md`, `core-fixes.md`, `envelope.md`, `transport.md`, `reset.md`, `snapshots.md`, `ref.md`, `one-writer.md`, `one-stream.md`, `store-index-query-plan.md`, `item-notes.md`, `owner-2026-10-21-items-hold-items.md`, `map.md`; `doc/method/*.md`, `doc/property/*.md`, `doc/file/*.md` (one note per verb, field and file, drawn by ClassDoc); `doc/next.md`, `doc/refined-asks.md` (open ideas, not built) |
| `Dated/`, `live/`, `replay/`, `watch/` | class-page demo folders: `Dated/page.js` (the Dated demo), `live/` (a List saved to a real file, drag/add/sort/reload), `replay/` (the Replay lab: `ReplayLab.js`, `LabTape.js`, `LabTask.js`, four worked examples), `watch/` (`Watch.js`, `Box.js`, `ScratchStore.js` — step through a tree being built) |
| `tasks/` | landed task folders for this module (`item-move`, `page-extends-item`, `field-collision-throw`, `ui-actions-as-deltas`, `decide-later-how-to-prioritise-data-bind`) plus `task.jsonl` |
| `failures.jsonl`, `files.jsonl`, `inbox.jsonl`, `weight.jsonl` | layout-check failures, file census, page inbox notes, page weight — one row, all written by their own tools |

**How it connects**
- `class Item extends Events(Object)` (`Item.js:70`) → the [`Events`](../Events/Events.js) mixin
- `Item.open(src)` (`Item.js:831`) → `Store.attach`/`replay` (`Store.js`); called by every `.jsonl`-backed page and task on load
- `item.act("start")` → `Store.flush` → `RecordWriter.post` → `POST /api/item` (Servex `page_tools.js`'s `record_lines`), stamped `by`/`ts` ([doc/transport.md](./doc/transport.md))
- `Item.makeList = opts => new List(opts)` (`../List/List.js:463`; the slot is `Item.js:925`) ← [`List`](../List/List.js) fills this in on load so `hydrate()` never imports List directly
- Subclassed outside this folder by `Task` (`../Task/Task.js:37`), `Message`/`PromptItem`/`Sentence` (`../Session/Chat/`), `Paragraph` (`../Task/Prompt.js:11`), `PluginEntry` (`../Plugin/PluginEntry.js:5`), `Panel` (`../../ext/Panel/Panel.js:18`), `Block` (`../../ext/editor/blocks.js:14`) — inside this tree, by [`List`](../List/List.js) and [`Page`](../Page/Page.class.js)

**Design:** [`doc/architecture.md`](./doc/architecture.md) (decisions and why, first), [`doc/decisions.md`](./doc/decisions.md) (the council ruling, traps, who uses Item), [`doc/line-format.md`](./doc/line-format.md) (D13, the marked spelling), [`doc/hooks.md`](./doc/hooks.md) (D17), [`doc/batch.md`](./doc/batch.md) (T1/T2, coalescing), [`doc/call.md`](./doc/call.md) (D14), [`doc/transport.md`](./doc/transport.md) (how a line travels), [`doc/reset.md`](./doc/reset.md) (R4), [`doc/snapshots.md`](./doc/snapshots.md), [`doc/ref.md`](./doc/ref.md), [`doc/one-writer.md`](./doc/one-writer.md), [`doc/one-stream.md`](./doc/one-stream.md) (design, not built), [`doc/envelope.md`](./doc/envelope.md), [`doc/core-fixes.md`](./doc/core-fixes.md), [`doc/store-index-query-plan.md`](./doc/store-index-query-plan.md), [`doc/item-notes.md`](./doc/item-notes.md) (pruned comments, verbatim), [`doc/map.md`](./doc/map.md) (every class/store/tool/writer that makes or saves items), [`doc/next.md`](./doc/next.md) and [`doc/refined-asks.md`](./doc/refined-asks.md) (open ideas, not built).

## Search terms

The words that find this module's past work (counts: `sessions N files · M commits`, from `git grep -c -i '<term>' -- public/framework/ai/sessions | wc -l` and `git log --oneline -S '<term>' | wc -l`; raw output in [terms.txt](/framework/ai/sessions/2026/11/06/spawned/mastermind-page-design/readme-maps/terms.txt)):

- `Item.Store` (sessions 140 files · 151 commits)
- `Item.open` (sessions 70 files · 79 commits)
- `Item.register` (sessions 43 files · 100 commits)
- `RecordWriter` (sessions 29 files · 57 commits)
- `Item.act` (sessions 24 files · 15 commits)
- `marked_lines` (sessions 21 files · 31 commits) — D13's on/off switch for the `name()`/`#id` spelling
- `Dated.js` (sessions 19 files · 23 commits)
- `Outbox` (sessions 18 files · 41 commits)
- `as_call` (sessions 13 files · 24 commits) — D14, a method saved as one line
- `Item.foreign` (sessions 11 files · 8 commits) — builds a non-Item registered class (e.g. `View`) from a page line
- `Ref.resolve` (sessions 10 files · 7 commits) — a Ref's one verb, points at an item living elsewhere
- `snapshot.test` (sessions 6 files · 19 commits)

## Watch out

- **Ids: a made thing gets `Item.short_id()`, code-made structure a fixed name.** 8 random letters and digits, a letter first, never a dot (a dot is a path) and never a slug of a title (a rename would leave a lying id). `new_id()` (a UUID) is still what a bare `new Item()` gets. The rule: [ids-and-paths.md §5](/framework/core/Session/tasks/data-shapes/ids-and-paths.md).

- **Indexing is the tool's job, never the agent's.** Nothing you create asks the agent to index it: `Server/AIIndex.mjs` (`--watch`, kept alive by Servex) sees any task or session log change through `fs.watch` (about 250 ms) and appends the changed row to the day's `sessions/YYYY/MM/DD/index.jsonl` through `Server/AIIndexStream.mjs` (doc `Server/doc/ai-index.md`; owner ask: [one-state](/framework/ai/doc/one-state.md)). Today:
  - ✅ A task log written by `new-task`, `append.mjs`, `Agents.open_task`, `spawn_agent` or the item tool is indexed, because the watcher reads the file, not the creator.
  - ✅ A transcript session (VS Code, CLI) is streamed by `AISessionIndex.stream_line` when it is born or its state or title changes.
  - ⚠ A child added with the item tool's `tasks.add` that lives only inside its parent's log has no log of its own, so it gets no row of its own; it shows through the parent's replay. A child with its own file (`Task.open_ref`) is indexed like any task.
  - ⚠ A start-up read of old sessions writes no day line on purpose, and a log outside the two stores (sessions, `*/tasks/<slug>/`) is never indexed.
- Register every subclass (`Item.register(Class, name)`) — `Item.names` is an inverse Map, so an unregistered subclass serializes under its parent's wire name: [doc/decisions.md](./doc/decisions.md).
- The registry takes a class that is not an Item too: `View` is registered in `Item.js`, so a page line `{"type":"View","content":"Hello world"}` draws a div. It stays a plain Item named `View` in the list (it saves the same line back), and `Item.foreign(item)` builds the View when a page draws it (`PageContent`, `LivePage`). Demo: [/live/div-test/](/live/div-test/).
- `contains()` excludes self — guard a drop with `target !== this && !this.contains(target)`: [doc/method/contains.md](./doc/method/contains.md).
- Constructors do no I/O; `Item.open(saver)` is the one async entry: [doc/method/open.md](./doc/method/open.md).
- Warnings fire once per message — clear `Item.warned` to re-hear them: [doc/decisions.md](./doc/decisions.md).
- A child's `save()` delegates up and persists the whole document, never its subtree: [doc/method/save.md](./doc/method/save.md).
- `item.view` is `undefined` until a class wires its own `static View` — a reader of a content List with
  no view of its own falls back to its own title/text; see `Page.render_content_list()`, core/Page. The
  generic debug view is `view(item)` (ux/Content/Object), and every one drawing an item is in `item.views`.

## More

- [`doc/architecture.md`](./doc/architecture.md) (decisions and why)
- [`doc/store-index-query-plan.md`](./doc/store-index-query-plan.md) — the plan (slice 1, projects, built): one store, one dated index (`Dated`), one query for sessions, tasks and projects
- [`doc/item-notes.md`](./doc/item-notes.md) — comments pruned from `Item.js`, verbatim.
- [Overview](/framework/core/Item/) — the page asserts every claim on load; red is a broken framework.
- [Live list](/framework/core/Item/live/) — the same List, on a real page, saved to a real file: drag, add, sort, reload.
- [Watch a tree being built](/framework/core/Item/watch/) — step through it: every object in the default view as it is made and changed, every line it saves beside it, then a replay of those lines. Files: `watch/` (`Watch.js`, `Box.js`, `ScratchStore.js`).
- [Replay lab](/framework/core/Item/replay/) — press a button, reload, and see what the real `Item`, `Task` and `Store` bring back and what they run a second time (four examples, changes against calls). Files: `replay/` (`ReplayLab.js`, `LabTape.js`, `LabTask.js`, `readme.md`); tests `replay.test.mjs` and `replay-vs-open.test.mjs` (both pass).
- [doc/envelope.md](./doc/envelope.md) — the envelope, unknown types, what is deliberately excluded.
- [doc/decisions.md](./doc/decisions.md) — the council ruling, verdicts, traps in full, who uses Item.
- `doc/method/*.md`, `doc/property/*.md` — one note per verb and field, each with its trap. The [Methods tab](/framework/core/Item/methods/) shows three of them (`set`, `get`, `toJSON`); the rest are read here, and many predate `set()` as a delta.
- [doc/one-writer.md](./doc/one-writer.md) — every line to a `session`, `task`, `page` or `improvements.jsonl` goes through one entry point by default (`Store.channel = "item_api"`: `record_lines` / `run_item` behind `POST /api/item`), which applies it to the live root, runs Servex's hooks and then appends it; only lines it did not take, or `Store.channel = "socket"`, go over the dev socket; `RecordWriter.js` is the caller's side, and its fallback never writes a twin.
- Files that matter: `Item.js` (the class), `Store.js` (persistence, one per file), `RecordWriter.js` (posts a record's lines to the one entry point; the fallback append), `page.js` (live assertions), `../List/List.js` (the ordered, announcing collection), `../Page/` (the one Item subclass with a URL).
- [doc/map.md](./doc/map.md) — every class, store, tool and writer that makes or saves items.
- [doc/one-stream.md](./doc/one-stream.md) — one stream for the UI, node and agents: a file's appends advance its live instance, and subscribers hear item changes (a design, not built).
- [Design decisions 2026-10-27](/framework/ai/design-decisions-2026-10-27.md) — adopt-or-ref ownership, first delta at adopt time, snapshots as compaction (decided or leaning; snapshots are built, see above; also what works today and the gap).
- [doc/transport.md](./doc/transport.md) — how a line travels: out, ack, in, catch-up. Every `.jsonl` line goes over the dev socket, numbered and kept until acked (a write the disk refused for now is kept and sent again), also in `localStorage` across a reload (`Store.open()` loads the outbox so a reloaded page sends it), with a ping that finds a dead socket (`Outbox.js`, `store.pending`); a record file's lines go to Servex `/api/item` first, so its hooks run, and use the socket as the fallback (`Item.Store.channel`). Tests: `transport.test.mjs`, `Outbox.test.mjs`, `transport.browser.mjs`.
- [doc/reset.md](./doc/reset.md) — R4: a reader whose log was rewritten under it (`Runtime.safe_write`, `SessionConsolidate`, a migration merging another folder's lines in) gets `jsonl_reset`, never a torn or repeated line (`Tail.js`'s gap check plus a 256-byte window), and the Store that follows it applies only what it has not already applied (a cheap hash multiset), never a verb twice. What a snapshot-started store does instead (freeze and warn), and what was not built (`epoch`). Tests: `Server/plugins/SocketServer/Tail.rewrite.test.mjs`, `reset.test.mjs`.
- [Agents and app state (proposal, 2026-12-02)](http://design.localhost/results/js-env/) — one `accept()` for every write door (the dev socket fallback skips the live-item check today), a node `FileStore` so scripts open real pages, `type` as a name or a module path; not built. Caveats found: the check passes a no-op (a remove of a missing id, a set of a field named `data`); filed in [improvements.jsonl](./improvements.jsonl). Evidence: [the study folder](/framework/ai/sessions/2026/12/02/spawned/mastermind-js-env-architecture/).
