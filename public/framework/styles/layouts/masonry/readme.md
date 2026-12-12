# Masonry — a ragged wall with no gaps at the column bottoms, for anyone laying out cards, notes or screenshots: `masonry` reads down each column for free; the [ux/Masonry](../../../ux/Masonry/readme.md) class keeps the list's order and follows a live List.

## Index

- [packed](./packed/) — the same wall with its order kept, drawn by `ux/Masonry` ([readme](./packed/readme.md))
- [doc/decisions.md](./doc/decisions.md) — the record (CSS columns vs order kept, the traps)
- [doc/masonry-list.md](./doc/masonry-list.md) — why `ux/Masonry` is a View over a List, the placements weighed, and the owner's pick (plain columns)
- [doc/masonry-and-bento.md](./doc/masonry-and-bento.md) — the design for what comes next (not built): unequal columns, nesting, Bento's size-intent spans and fillers, a width catalogue to 3440px

## Use
```js
div.c("masonry", () => site.notes(24)).style("--column", "15em");   // CSS columns, no JS — reads down each column

import Masonry from "/framework/ux/Masonry/Masonry.js";
new Masonry({ subject: notes });                     // a List, live: each item joins the shortest column, in order
Masonry.of(div(() => site.notes(24)), { target: 280 });   // a box already filled
```
Pick `masonry` unless the sequence means something: column-major order reshuffles whenever the column count changes. For anything ranked, dated or live, use `ux/Masonry` (it replaced `pack()` and `.packed`, 2026-12-12).

## From an L42 page (`cols`, not this file directly)

A card group built with L42 parts (`{ is: "section", cols: 3, children: [...] }`, or `{ is: "cols", n: 3, children }` on
its own) uses `L42Cols` (`/framework/lew42/L42Cols.js`), not `ux/Masonry`: a CSS grid, one row of equal-height tracks,
which leaves a void under any child shorter than its row. Add `"masonry": true` beside `cols` to switch that one
group to shortest-column placement instead — each card goes into whichever column is currently shortest, so a short
card has nothing below it but the next card, not empty space:

```json
{ "is": "section", "cols": 3, "masonry": true, "children": [ /* cards of uneven height */ ] }
```

- **Column width or count**: `floor` sets the minimum column width (default `16em`); `n` (from `cols`) is the column
  count at full width. The same formula the non-masonry `cols` grid uses picks the actual count from the container's
  width, so it still drops to one column under `floor` at Mobile.
- **Gap**: the ambient `--l42-gap` (an alias of the framework's `--gap`, [sizing.md](../../doc/sizing.md#the-one-gap)), same as every other L42 box — nothing extra to set.
- **Not CSS columns**: an earlier version of this option used `columns: n` (the plain CSS-columns trick below) —
  its balancing is an *estimate* (total height ÷ column count) and visibly undershoots with only a handful of
  unevenly sized cards, leaving one column short at the bottom. `L42Cols.pack()` instead measures every card's real
  height at its column's own width, bin-packs biggest-card-first, then runs a short local search (move or swap one
  card at a time) that keeps improving the split until no single move shrinks it further — on the Components page's
  Cards section (6 cards, 3 columns, 1920 wide) the three column bottoms land within a couple of pixels of the
  mathematical optimum for that exact card set. It re-measures on resize (`ResizeObserver`) and again once
  `document.fonts.ready` resolves, since a late-loading font changes every height.
- **Not `ux/Masonry`**: `L42Cols` packs biggest-first for the tightest finish on a handful of cards, and each of its
  columns is a size container the cards scale from. `ux/Masonry` places in list order instead (first items at the
  top); moving `L42Cols` onto it would change card order on the design site's pages, so the two stay separate
  (2026-12-12). Outside the L42 part system, use `ux/Masonry` when order matters. At one column, cards keep their
  DOM order in both.
- Implementation: `L42Cols.pack()` (`lew42/L42Cols.js`) builds the column wrapper divs and moves cards into them; the
  CSS is in `lew42/l42.css` next to the plain `.l42-cols` grid rule (`.l42-cols[data-masonry]`), not in this folder's
  `framework.css` — a second box the L42 component layer needed, kept beside the rule it specializes rather than
  duplicating `.masonry` here.

## Watch out
- `Masonry.of()` takes the box's children as they are when it is called: call it right after the box is filled, never after an `await` — [ux/Masonry readme](../../../ux/Masonry/readme.md)
- `offsetHeight`, never `getBoundingClientRect()`: a rect is viewport space and every stage zooms — [`doc/decisions.md`](./doc/decisions.md)
- A hidden tab never lays out (no rAF, no size); MCP `eval` reads nothing useful there — take a headless `shot` — [`doc/decisions.md`](./doc/decisions.md)
- A wrapping row hands slack to its LINES: give the row `alignContent: "start"` or the wall drops ~390px at 400 — [`doc/decisions.md`](./doc/decisions.md)
- The `pack()` / `.packed` traps (4px row spans, `align-self: start`, never re-observing) are history since 2026-12-12 — [`doc/decisions.md`](./doc/decisions.md)

## More
- [Masonry](/framework/styles/layouts/masonry/) · [Packed](/framework/styles/layouts/masonry/packed/)
- [`doc/decisions.md`](./doc/decisions.md) — the record: the reading-order trade, why the words live in `framework.css` and the JS here, why not native `grid-template-rows: masonry`, how the old `packed` spanned 4px rows, the traps in full
- Files that matter: `framework.css` `.masonry` (the CSS-columns word) · [ux/Masonry](../../../ux/Masonry/readme.md) (the order-keeping class) · `page.js` / `packed/page.js` (the twin demos)
