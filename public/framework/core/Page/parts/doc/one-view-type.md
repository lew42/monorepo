# Proposal: one view type instead of six parts (2026-12-04, not built)

**Recommendation:** replace the six part classes with ONE thin Item, wire type `view`, whose `view` field names what draws it. The Item holds the data and saves it; the View only draws. Nothing is read back from the DOM. Estimated cost to build: $8–12. Source: the owner's voice ask via voice-app, 2026-12-04; background: [the agents-and-app-state study](/results/js-env/).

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
