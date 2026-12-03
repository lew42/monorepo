# Brief: map the object model — Item, List, Page, View, types (Budget: $5, Sonnet)

Read briefs/common.md first (same folder). Output: `public/framework/ai/sessions/2026/12/02/spawned/mastermind-js-env-architecture/map-model.md`.

Map with file:line (public/framework/core/Item, List, core/Page, core/View):

1. `List.prototype.of = Item` (or similar): how list.add({type, ...}) hydrates a plain object; the type registry (where classes register, by what name, who registers). Is View registered? List every class registered today. Collision risk: could a data field named `type` hydrate into a class by accident? Sample real page.jsonl files (git grep `"type":"`) for lowercase data types and compare with registered names.
2. list.add(instance) vs list.add({type,...}): both supported? What line is saved in each case?
3. Any support today for `type` as a module path ("/path/widget.js" or "#export")? Any dynamic import of a type? Any loader that awaits referenced modules before app.inject/render (so nothing pops in)?
4. `Item.foreign`: what it is; confirm whether it drops nested child lists when drawing (file:line).
5. The page "part" classes (likely 6: find them, e.g. what `part-card` on /live/ maps to). List each with file:line and what it adds. Could each be a plain Item/List/Page/View instead? What would it lose?
6. Save path from the instance's side: does an Item save itself (Saver/Outbox/RecordWriter)? Which parts touch window/document/location/fetch and would break in node?
7. Replay: how a page.jsonl is replayed into an instance (verbs set/add/call), and whether replay runs method side effects (I/O, spawning, network). Is there a replay flag?
