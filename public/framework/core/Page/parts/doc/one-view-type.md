# Proposal: one view type instead of six parts (2026-12-04, not built)

**Update, same day: don't build this now.** It was measured (below, "Is this road worth it?"). Speed is not the problem; scope is. For the end-of-December goal (a simple framework and design system a newcomer can use), pages a person designs stay JS files, and JSONL items stay for live content that changes while people watch. The rest of this page is the shape to use if we come back to it.

**Original recommendation:** replace the six part classes with ONE thin Item, wire type `view`, whose `view` field names what draws it. The Item holds the data and saves it; the View only draws. Nothing is read back from the DOM. Estimated cost to build: $8–12. Source: the owner's voice ask via voice-app, 2026-12-04; background: [the agents-and-app-state study](/results/js-env/).

## Where things stand

- Six part classes, one list: [kinds.js](../kinds.js). Each is a bare `Item` with its own `View` (`part-heading`, `part-text`, `part-card`, `part-link`, `part-file`, `part-view`).
- Both of the owner's workarounds already exist, separately:
  - **A, a JS file by path:** `part-view` ([PageModule.js](../PageModule.js)) imports `class: "./diagram.js"` and calls it.
  - **B, a registered View built from a POJO:** [L42Part.js](/framework/lew42/L42Part.js) builds `{is: "card", title, children: [...]}` through `L42View.types` (26 names: card, text, cols, list, table...). The /results/ cards use it.
- So there are two registries for "a name that draws something": `Item.types` (the `part-*` names) and `L42View.types` (`is` names).

## The minimal contract

```js
page.content.add({ id: "hero", type: "view", view: "card", props: { title: "Hi" }, children: [ { view: "text", props: { text: "..." } } ] });
page.content.add({ id: "chart", type: "view", view: "./diagram.js", props: { value: 92 } });
```

- `view` is a registered name (one registry, the L42 one) or a module path. That covers A and B with one field.
- `props` are assigned onto the View (the owner's "constructs are assigned on"), e.g. `class`.
- `children` is plain nested data, the same shape as an L42 node. It needs no eval: JSON nests fine, only capture functions (`p()`, `div()`) can't be stored, and they never need to be.
- A child that needs its own identity (to move or edit alone) is an Item in a child list, not a POJO.

## Drift: the data owns the children, not the DOM

The owner is right that a View doesn't track its children, and reading the DOM to save is fragile. So the View never saves. A drag-and-drop calls `page.content.move({id, after})`, which writes the delta and re-renders. Element = what you see; Item = what is true.

## Temporary vs permanent: decided by which object you touch

- **On the element** (`$el.classList.toggle("open")`): temporary UI state, never saved.
- **On the item** (`item.set("props.class", "wide")`): a design edit, saved as one JSONL delta and streamed to every tab.

No flag is needed; an editor offers "make permanent" by calling the item.

## Naming

- **`view` (type) / `ViewItem` (class)**, recommended. It says what it is: an item that is a view. No new word.
- **`Template`**, the owner's word, is the alternative. Caveat: "template" usually means a reusable blueprint (the paging work uses it that way), which this isn't. It wins if we later add real reuse (one definition, many instances).
- "Block" and "part": dropped, as the owner asked.

## What happens to the six parts

- Heading, text and card become registered view names; link and file become views with a `path` or `file` prop; `part-view` is just `view` with a path.
- The old `part-*` names stay as aliases that map to `view`, so every existing `page.jsonl` still replays. No file rewrites.
- One known gap to fix first: `Item.foreign` drops child lists ([Item.js:720](../../../Item/Item.js)), so an unknown type loses its children.

## Item tool vs socket

Neither changes. Both are doors into the one save function from the study's phase 1 (`accept(file, lines)`): the item tool is the agents' door, the socket and Outbox are the browser tab's door. The same delta lands, then Tail streams it to every tab. A `view` item is just another item on that path.

## Is this road worth it? (measured 2026-12-04)

**Speed: JSONL is not slow.** A headless Chromium on `monorepo.localhost` built N cards both ways, in milliseconds. The bench script was a throwaway in the scratchpad (`page.evaluate`: `Page.root_from` + `set` per line, then `content.render()`, against `div()`/`h4()` in one View).

| N cards | parse | replay | render | layout | DOM elements |
|---|---|---|---|---|---|
| 50, JSONL | 0.0 | 0.4 | 0.6 | 4.8 | 253 |
| 50, JS template | n/a | n/a | 0.4 | 3.9 | 152 |
| 500, JSONL | 0.2 | 2.8 | 5.7 | 14.2 | 2503 |
| 500, JSONL + 500 edit lines | 0.4 | 5.5 | 5.6 | 14.3 | 2503 |
| 500, JS template | n/a | n/a | 3.6 | 10.9 | 1502 |

- The real overhead is **two wrapper divs per item**, not the replay: `.page-content-row` (it carries the `id` and the drag handle), then `.page-card`, then the part's own `.part-card`. That makes 5 elements per card against 3 in the template.
- A field edit updates in place (0.1 ms, all 500 rows kept). **An add redraws every row** (23.6 ms at 500, no row kept). That is fixable, and doesn't matter at 50.
- **History grows without bound for pages.** Snapshots exist (`core/Item/Snapshot.js`, written by `Server/Snapshots.mjs`), but they refuse `page.jsonl`, because a page loads through `Page.Reader`, which keeps every line. The largest page.jsonl in the repo is 9,760 lines. There's no compaction for pages today.

**When a JS file wins:** for anything a person designs and a newcomer reads. That covers layout, a template, a design-system demo, a landing page. It reads top to bottom, a git diff shows the change, and there is no history to reason about. An agent edits it like any code.

**When JSONL items win:** for content that changes while people watch, or that many writers touch. That covers task lists, sessions, cards, the inbox, and an agent's report page that streams in. Each append is one line, streams to every tab, never conflicts, and keeps who changed what.

**Figma/Webflow inside the framework** is a good long-term reason for JSONL-first design, but it is premature now. It needs `ViewItem`, an editor and page compaction first, and none of it serves the end-of-December goal.

**Today's calls** (the read was run on 2026-12-04; the add was not run, but its line shape is the one live on /results/):
- Add a block with a class and some text. There is no plain-div type; the nearest is an L42 `text` node (a `<p>`), drawn through `part-view`. The shape is live on /results/.
  `item({path: "/results/x/", call: "content.add", args: {id: "note", type: "part-view", class: "/framework/lew42/L42Part.js", data: {node: {is: "text", text: "Hello", class: "my-note"}}}})`
- Read the page's current state top to bottom (the replayed state, not the history):
  `item({path: "design.localhost/results/js-env/", read: "content"})` returns `{total: 20, rows: [{id, type, title}, ...]}` in page order, with titles cut at about 80 characters and the whole answer capped at about 4 KB. `read: "content.<id>"` gives one row in full.
