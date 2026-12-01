# Masonry — a ragged wall with no gaps at the column bottoms, for anyone laying out cards, notes or screenshots: `masonry` reads down each column for free; `packed` keeps DOM order for one `ResizeObserver`.

## Index

- [packed](./packed/) — the same wall, reading left to right (no readme yet)

## Use
```js
div.c("masonry", () => site.notes(24)).style("--column", "15em");         // CSS columns, no JS — the default

import { pack } from "/framework/styles/layouts/masonry/masonry.js";
pack(div.c("packed", () => site.notes(24)).style("--column", "15em"));   // left-to-right order, measured
```
Both read `--column` and `--gap`; a `grid auto gap` wall converts by swapping one word. Pick `masonry` unless the sequence means something — column-major order reshuffles whenever the column count changes.

## From an L42 page (`cols`, not this file directly)

A card group built with L42 parts (`{ is: "section", cols: 3, children: [...] }`, or `{ is: "cols", n: 3, children }` on
its own) uses `L42Cols` (`/framework/lew42/L42Cols.js`), not `masonry.js`: a CSS grid, one row of equal-height tracks,
which leaves a void under any child shorter than its row. Add `"masonry": true` beside `cols` to switch that one
group to CSS columns instead — children read down each column, so a short card has nothing below it but the next
card, not empty space:

```json
{ "is": "section", "cols": 3, "masonry": true, "children": [ /* cards of uneven height */ ] }
```

- **Column width or count**: `floor` sets the minimum column width (default `16em`); `n` (from `cols`) is the column
  count at full width. `columns: var(--l42-floor) var(--l42-n)` (CSS shorthand, width-or-count) picks whichever gives
  fewer columns, so it still drops to one column under `floor` at Mobile — the same responsive behaviour the
  non-masonry `cols` grid has.
- **Gap**: the ambient `--l42-gap` (Scale mode on the container), same as every other L42 box — nothing extra to set.
- **Plain vs packed**: this is the CSS-columns `masonry` behaviour (column-major reading order), not `packed`'s
  left-to-right one — `L42Cols` has no `packed` equivalent; use `masonry.js`'s `pack()` directly outside the L42 part
  system if DOM order must stay left-to-right.
- Implementation: `L42Cols.js` sets `data-masonry`; the CSS is in `lew42/l42.css` next to the plain `.l42-cols` grid
  rule (`.l42-cols[data-masonry]`), not in this folder's `framework.css` — it is the same idea, a second box the L42
  component layer needed, kept beside the rule it specializes rather than duplicating `.masonry`/`.packed` here.

## Watch out
- `pack()` measures synchronously inside the captor — call it right after the wall is built, never after an `await` — [`doc/decisions.md`](./doc/decisions.md)
- `offsetHeight`, never `getBoundingClientRect()`: a rect is viewport space and every stage zooms — mixing them left a note-sized hole under every note — [`doc/decisions.md`](./doc/decisions.md)
- A hidden tab never packs (no rAF); MCP `eval` reads `0/N` spans and means nothing — take a headless `shot` — [`doc/decisions.md`](./doc/decisions.md)
- A wall the router mounts later is detached at the first frame — `measure()` waits until connected once before treating detachment as the end — [`doc/decisions.md`](./doc/decisions.md)
- `align-self: start` on `.packed > *` is load-bearing: without it re-measuring feeds back and the wall oscillates — [`doc/decisions.md`](./doc/decisions.md)
- A wrapping row hands slack to its LINES: give the row `alignContent: "start"` or the wall drops ~390px at 400 — [`doc/decisions.md`](./doc/decisions.md)
- Unwired, `.packed` degrades to a roomy grid (`span 40`), never to clipped nothing — [`doc/decisions.md`](./doc/decisions.md)
- `pack()` never re-observes; items added after the call stay unmeasured — [`doc/decisions.md`](./doc/decisions.md)

## More
- [Masonry](/framework/styles/layouts/masonry/) · [Packed](/framework/styles/layouts/masonry/packed/)
- [`doc/decisions.md`](./doc/decisions.md) — the record: the reading-order trade, why the words live in `framework.css` and the JS here, why not native `grid-template-rows: masonry`, how `packed` spans 4px rows, the traps in full, the open column-count and `pack()`→`util/` questions
- Files that matter: `masonry.js` (`pack()`, the measuring pass) · `framework.css` `.masonry`/`.packed` (the two words) · `page.js` / `packed/page.js` (the twin demos)
