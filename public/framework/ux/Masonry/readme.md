# Masonry — any List as a masonry wall: plain columns, each item appended to the shortest one, in list order

`class Masonry extends View` draws a List (or a box a page already filled) as N column divs in a row. Each item joins the column that is shortest so far, in list order, so the top of the list stays near the top of the wall. It follows the List live: an item streamed onto the end joins one column and nothing else moves.

## Use
```js
import Masonry from "/framework/ux/Masonry/Masonry.js";

new Masonry({ subject: notes });                         // any List; follows add, remove, move, order, clear
new Masonry({ subject: notes, min: 260, target: 400 });  // column widths in px (defaults: min 300, target 500, max 750)
Masonry.of(div(() => site.notes(24)));                   // a box a page already filled, no List

class Board extends Masonry {
	view_of(m){ return new CardView({ subject: m, capture: false }); }   // how one member is drawn (default: view(m))
}
```

## How it works
- **DOM:** the box (`.ux-masonry`, `data-masonry="<count>"`) holds N `.ux-masonry-col` divs in a flex row; each column is a flex stack with `gap: var(--gap)`. The wall is in normal flow, so it scrolls with the page as one block. Before the first layout it is a plain grid, never clipped.
- **Column count:** `Lanes.count(width, {min, target, max}, gap)`: the whole count whose columns come nearest `target` px, then nudged so no column is wider than `max` or narrower than `min` (one column on a phone). Never more columns than items (`columns()`): three items on a wide screen are three wider columns, not three and an empty void.
- **Placing:** `Lanes.place(h)` picks the shortest column; columns within one gap of the shortest count as equal and the leftmost wins, so similar items read left to right across the top.
- **Live changes:** an add at the end places only the new items, on the columns' measured bottoms. A remove, a reorder, a new column count (a resize) or the web font landing redistributes everything, by **moving the existing nodes** (`DefaultView.place()`'s keyed loop: a node already in place is not touched). Each pass reads every height in one go before moving anything.
- **A streamed item flashes once** where it lands (`arrived(item)`, the `.ux-masonry-new` ring), so the eye finds it; a page can also scroll it into view (the demo does).
- **An item that grows later** (an image loading) just makes its own column longer; nothing moves sideways. Reserve image space with `width`/`height` or `aspect-ratio` so balance holds.

## Map
| File | What it does |
|---|---|
| `Masonry.js` | the View: draws members (`view_of`), keeps the columns, places items, watches the List and the box width |
| `Lanes.js` | the arithmetic, no DOM: `Lanes.count()` and `place(h)`; tested by `Lanes.test.mjs` (node, 15 checks) |
| `Masonry.css` | the fallback grid, the flex row, the column stack |
| `page.js` | the demo: a live List of notes with add, stream, remove, reverse and a late-growing card |
| `Slice.js`, `Slice.css` | `class Slice extends View`: a PRESET row cut into unit columns (single 1, double 2, quad 4, `"narrow"`), each a column stack; wraps when the slots stop fitting; `nested: true` stretches a pair to one height. Tested by `Slice.test.mjs` (node) |
| `Lead.js`, `Lead.css` | `class Lead extends View`: a narrow lead panel (title, intro, controls) beside its content, sticky; `align: "center"` centres it in the screen's height (the owner's sticky lead panel); stacks below 56em. Tested by `Lead.test.mjs` (node). Used by `/framework/ux/` and this page's demo |
| `wide/page.js`, `wide/wide.css` | [Wide layouts](/framework/ux/Masonry/wide/): ten ways to use a wide screen, each drawn at a real page-area width (3440, 1920, with and without the drawer, 1000, 400) |
| `slices/page.js` | [Layout slices](/framework/ux/Masonry/slices/): every cut of a quad, thirds, small · big · small, six units, with each card's live width |

**Masonry or Slice?** Masonry for a section of cards of any number and size (the default); Slice for a cut the page chose on purpose. Why: [masonry-and-bento.md](../../styles/layouts/masonry/doc/masonry-and-bento.md), "Masonry is the default".

## Watch out
- **The class is only `ux-masonry`**, never `masonry`: View's name-derived class would collide with framework.css's `.masonry` (CSS columns). `classify()` is overridden for that.
- **`Masonry.of()` takes the box's children as they are when it is called**: call it right after the box is filled, before any `await`. It does not follow later children; give it a List for that.
- **Not tested in node beyond `Lanes`**: `Masonry` needs layout. The demo is checked headless: no overlap, streaming moves no existing card, remove and reverse keep the same nodes.

## More
- What comes next (designed, not built): unequal columns, nesting, and Bento: [masonry-and-bento.md](../../styles/layouts/masonry/doc/masonry-and-bento.md).
- Why this shape, and what was weighed (transforms, grid row-spans, CSS columns, native `grid-lanes`): [masonry-list.md](../../styles/layouts/masonry/doc/masonry-list.md). The owner chose plain columns over transforms (2026-12-12).
- The CSS-columns wall and this one side by side: [styles/layouts/masonry](/framework/styles/layouts/masonry/) · [Packed](/framework/styles/layouts/masonry/packed/) (this class).
- Not migrated: `L42Cols`' `masonry: true` ([lew42/L42Cols.js](../../lew42/L42Cols.js)) still packs biggest-first into its own size-container columns for the design site's card groups; moving it here would change card order on those pages.
