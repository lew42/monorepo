# Masonry over a List: a recommendation (research, 2026-12-12)

> **Built, with one change (2026-12-12):** the owner approved the View over a List, then chose the simpler placement: **plain column divs** (each a flex stack with `--gap`), every item appended to the shortest column in list order, and the existing nodes moved between columns on a remove, a reorder or a new column count. That is way B in §3, the runner-up below; it was picked over transforms because nothing can overlap and there is nothing to position. Columns aim at 500px wide, within 300–750px. No wide spans and no `grid-lanes` path for now (native masonry needs the flat DOM that columns replace). The class: [ux/Masonry](../../../../ux/Masonry/readme.md). It replaced `pack()` and `.packed`; `L42Cols` was left as it is (see the ux/Masonry readme). The text below is the recommendation as written.

**The short answer:** build one `Masonry` **View** that takes any List as its `subject`, rather than a class that `extends List`. It places each member in the shortest column using `transform`, keeps the list's own DOM order, and on a list change re-places only the members from the first changed one onward. Later, where the browser supports native masonry, the same DOM switches to `display: grid-lanes` and the JS steps aside. Nothing has been built yet: this note is research only, and no code changed.

The ask came from the owner (session [mastermind-masonry-list-rec](/framework/ai/sessions/2026/12/12/spawned/mastermind-masonry-list-rec/)): a "masonry manager" that turns any list into a responsive masonry grid. It should re-render when items are added, removed or streamed in. It should pick the column count from the container's width and from the kinds of items it holds, use equal-width columns by default, use the `--gap` and `--pad` tokens, and place each item in the shortest column.

---

## 1. What exists today: three masonry systems, and none of them fits a live list

| | Where | How it lays out | Reading / DOM order | Live list? |
|---|---|---|---|---|
| `.masonry` | `framework.css:1179` | CSS columns (`columns: var(--column)`), no JS | top to bottom within each column; the whole order reshuffles whenever the column count changes | ❌ every appended item can push others into the next column, so the wall jumps |
| `.packed` + `pack()` | `framework.css` `.packed`, [masonry.js](../masonry.js) | a grid of 4px rows; JS gives each item `grid-row-end: span ceil((h + gap) / 4)` | DOM order, left to right | ❌ `pack()` observes only the children that exist at call time ("never re-observes", [decisions.md](./decisions.md#open)) |
| `L42Cols.pack()` (`cols` + `masonry: true`) | [lew42/L42Cols.js](../../../../lew42/L42Cols.js) | flex column wrappers; measures every card, bin-packs the biggest first, then runs a move-or-swap search to even out the columns | column-major in the DOM (cards are moved *into* the column divs) | ❌ a full reshuffle on every pass; it is not hooked to any list |

How each one does against the owner's asks:

- **Shortest-column-first:** only `L42Cols` does it, and it sorts biggest-first, so the list's order is lost. `pack()` uses grid auto-placement, which fills the next free slot in order. That is close to shortest-first, but not the same thing, and it leaves holes when heights vary a lot.
- **Streaming:** none of the three handles an item arriving after the first layout. `L42Cols` would re-measure and reshuffle every card. Its search tries every move and swap on each round and recomputes the spread on every try, which is roughly O(n³) per round, with up to n² rounds. That is instant for 6 cards and far too slow for a few hundred.
- **Late images:** `pack()` observes each item, which is right. `L42Cols` observes only the container, so an image that loads late makes its own column longer, and nothing rebalances until the next resize.
- **Measuring:** `L42Cols` measures by moving each item into a hidden probe and back. That detaches every card on every pass, so focus is lost and an iframe or video restarts.
- **Law 6 (one of everything):** three systems answer one question today. A new `Masonry` should replace two of them (see §6), not become a fourth.

**Good work worth keeping:** the traps already found and recorded in [decisions.md](./decisions.md). Use `offsetHeight` and never `getBoundingClientRect()`, because the stages zoom. A wall that is not yet in the page has not been removed, so wait until it has been mounted once. A hidden tab never lays out. Re-measure after `document.fonts.ready`. When something is not wired up, fall back to a readable grid, never clip. `L42Cols`' probe also resolves the em-based floor in the container's own font. All of this carries straight over.

---

## 2. Should Masonry extend List? No: make it a View *over* a List

[List](../../../../core/List/readme.md) (`core/List/List.js`) is the data: `class List extends Item`. It is node-safe and saved through `Item.Store`, and it announces every change as a `delta` event (`add`, `remove`, `move`, `order`, `clear`). Drawing a List is already a separate job. `List.render()` builds a `List.View`, which is `DefaultView` ([ux/Content/Object/DefaultView.js](../../../../ux/Content/Object/DefaultView.js)), and that view listens to `delta` and redraws only the rows that changed, through `DefaultView.place()`.

Why `class Masonry extends List` would hurt:

1. **"Any list can become masonry" becomes impossible.** `Chat`, `TaskList`, `PageContent` and `Paragraphs` already extend List, and JavaScript has one parent per class, so none of them could also be a Masonry. A View works on all of them, and on plain arrays too.
2. **The layout would leak into the saved data.** A List subclass is a saved type, so `"type":"Masonry"` would end up in `.jsonl` files, and changing a layout would mean migrating data.
3. **The DOM would enter a node-safe class.** List deliberately has no DOM; `List.View` is wired in from the browser. A Masonry list would break Item's node tests and the item tool.
4. **One list could not be shown two ways.** The same task list could not be a table in one place and a masonry wall in another.

What a View over a List keeps of the owner's idea: it *is* the "masonry manager". It owns one list's placement, it hears every change, and it re-places only what moved. The owner's idea is kept; only where the class sits in the hierarchy changes.

---

## 3. The four ways to place items, compared

| Way | Speed | Live list | Order | Late images | Verdict |
|---|---|---|---|---|---|
| **A. Shortest column + `transform`** (absolute items in one box) | one forced layout per pass; moving an item only repaints it | append = measure one item and place it; a change at item k re-places k..n | DOM order = list order (tab order and screen readers follow the list) | one `ResizeObserver` over every item; a change at k re-places from k | **recommended** |
| **B. Flex columns, JS distributes** (`L42Cols`' shape) | cheap; no overlap is possible even if a measurement is stale | append = add to the shortest column; a count change re-parents every item | column-major in the DOM; tab order goes down column 1 first | the column just grows; balance drifts until the next reflow | the runner-up: the most robust, but the wrong DOM for grid-lanes |
| **C. Grid row-span** (`pack()`) | each height change rewrites spans; very long lists make grids with thousands of rows | observe each new item and re-span it | DOM order | yes (one observer) | order-preserving, but not shortest-first; heights round up to 4px |
| **D. CSS columns** (`.masonry`) | free | ❌ items jump columns on every add | column-major | free | keep it only for static walls nobody reads in order |
| **E. Native `display: grid-lanes`** | the browser does it | the browser does it | DOM order, shortest lane first (with a tolerance) | the browser does it | **the end state, used as an enhancement only** |

**Native masonry status (December 2026, from web sources; check [caniuse](https://caniuse.com/?search=grid-lanes) again before relying on it):** the syntax settled on `display: grid-lanes` (the old `grid-template-rows: masonry` is gone). Safari 26.4 shipped it unflagged in March 2026. Chrome and Edge have it behind the "CSS Grid Lanes Layout" flag from version 140, and Firefox only in preview builds. Global support is about 10%. So the plan is to use it behind `@supports (display: grid-lanes)` and never as the baseline. Sources: [WebKit/Safari via dev.to](https://dev.to/richicodes/css-grid-lanes-native-masonry-now-in-safari-b5j), [cssdna.com](https://cssdna.com/blog/css-masonry-grid-lanes/), [testmuai.com](https://www.testmuai.com/learning-hub/css-grid-lanes-browser-support/).

**Why A over B:** both are fine for speed. A wins on the two things that last. First, its DOM is a flat list in list order, so `DefaultView.place()` (the one keyed loop the site already has) can reconcile it unchanged, and the grid-lanes upgrade is just "skip the JS". Second, the tab order matches the list. B's one real advantage is that it can never overlap: a wrong measurement only makes it uneven. A copes with that by re-placing on the next `ResizeObserver` callback, so the worst case is one frame of overlap.

---

## 4. How the recommended version should work

**DOM and CSS.** One box, with the members as its direct children, in list order.
- Before the JS runs (or in node, or with no JS), the box is the existing `grid auto gap` word: a readable grid, never clipped. This follows the "unwired degrades" rule in [decisions.md](./decisions.md).
- Once the JS runs, it sets `data-masonry="on"` on the box. That makes the box `position: relative` and each item `position: absolute; inset: 0 auto auto 0; width: var(--masonry-col)`. The box's height is set by the JS.
- In browsers that support it, `@supports (display: grid-lanes)` makes the box `display: grid-lanes; grid-template-columns: repeat(auto-fill, minmax(var(--column), 1fr)); gap: var(--gap)`, and the JS returns early. That is the whole upgrade.

**Tokens.** The gap is the box's computed `columnGap` from `gap: var(--gap)`, so the `cqi` clamp resolves at the box's real size. The padding is the box's own `--pad` like any other box, and items are placed inside its content box. The minimum column width is `--column` (`14em` in `framework.css`), turned into pixels with a probe the way `L42Cols` does it, so ems resolve in the box's own font.

**Column count.** `count = clamp(1, floor((W + gap) / (min + gap)), max)`, where `W` is the content width, `min` is `--column` and `max` is an optional cap. This is the same formula as `L42Cols` and the grid notes' "cap the columns at wide screens" ([grid-notes.md](../../../doc/grid-notes.md)). Item kinds feed in through one seam, `span_of(member)`, which returns 1 by default. A wide card (a chart, a hero image) returns 2. Then `count` is never less than the largest span, and placement picks the window of `span` columns whose tallest column is lowest. Unequal column widths go through a second seam, `widths(count)`, which returns fr weights (`[1, 1, 1]` by default). Keep that one unused until a page needs it.

**One pass, three batched phases** (this avoids layout thrash):
1. **Write:** set `--masonry-col` once on the box, so every item gets its width from that one write.
2. **Read:** read `offsetHeight` for every item that needs placing, which costs one forced layout in total.
3. **Write:** for each item in order, pick the shortest column, set `transform: translate(x, y)`, and add its height plus the gap to that column. Then set the box's `height` to the tallest column.

**Shortest column, with a tolerance.** Pure "shortest wins" sends item 2 under item 1 whenever the columns differ by a pixel. Treat columns within about one gap of the shortest as equal and take the leftmost. Reading order then stays close to left to right, which is what grid-lanes' `flow-tolerance` does too.

**Live changes** (from the list's `delta` event; changes are queued and handled in one `requestAnimationFrame`):
- `add` at the end, the streaming case: keep each column's running height and place only the new items. That is O(1) per item, and nothing already on screen moves.
- `add` in the middle, `remove`, `move` or `order`: reconcile the DOM with `DefaultView.place()`, then re-place from the first changed index onward. The running heights up to that index are rebuilt from the saved placements.
- `clear`: reset everything.
- An item's own height changes (a late image, text editing, an open `<details>`): one `ResizeObserver` over every item, the same one `pack()` already uses. Re-place from the lowest changed index. Reserving image space up front with `width`/`height` attributes or `aspect-ratio` prevents most of these changes, so briefs should require it.
- A container resize: one `ResizeObserver` on the box, reading its width only. If the column count and column width are unchanged, do nothing. Otherwise do a full pass. `document.fonts.ready` also triggers a full pass.

**Optional "balanced" mode.** For a small static card group (the case `L42Cols` was built for: 6 cards and a tight finish), `balance: "best"` can run the biggest-first-plus-swap search that exists today. Then the item order changes and only the positions are written. Cap it at about 30 items, and fall back to in-order placement above that.

**Traps to carry over:** use `offsetHeight`, never rects (zoom); call it synchronously inside the captor; wait until mounted once before treating a detached box as dead; a hidden tab never lays out, so verify with a headless `shot`, never an `eval`; respect `prefers-reduced-motion` before animating `transform`.

---

## 5. A rough API sketch (proposal; nothing here exists yet)

Proposed home: `public/framework/ux/Masonry/Masonry.js`, because `ux/` is the behaviour tier of classes you can extend. The two CSS words stay in `framework.css`, next to `.masonry` and `.packed`.

```js
import Masonry from "/framework/ux/Masonry/Masonry.js";

// Any List: members are drawn by their own View; the wall follows every add, remove, move and order.
new Masonry({ subject: tasks });                       // tasks is a List (or a TaskList, a Chat, ...)
new Masonry({ subject: notes, max: 6, tolerance: "1em" });

// Elements a page already built (the ui/ components page, an L42 card group):
Masonry.of(div.c("cards", () => cards.forEach(card)));

// Subclass seams: one method each.
class Board extends Masonry {
	span_of(member){ return member.type === "Chart" ? 2 : 1; }   // wide items span two columns
	view_of(member){ return new CardView({ subject: member }); } // how one member is drawn
}
```

```js
class Masonry extends View {
	// options: subject (a List, an array, or null for of(el)), min = "var(--column)", max, tolerance, balance: "order" | "best"
	render()            // the box (grid-auto fallback); members through DefaultView.place(); subject.on("delta", ...); observers
	count(width)        // the column count from the width, --column, max and the widest span
	span_of(member)     // 1 by default
	widths(count)       // fr weights, equal by default
	view_of(member)     // view(member) by default
	layout(from = 0)    // the three-phase pass from index `from`; the one method every trigger calls
	static of(el)       // wrap existing children, no List
}
```

Test (law 12): `Masonry.test.mjs` with a fake box (heights given, no DOM layout). It places 10 items in 3 columns, checks that each landed in the shortest column, appends one and checks that none of the first 10 moved, removes item 4 and checks that only items from 4 onward moved. Well under 1 s.

---

## 6. What it replaces, ranked, and the cost

1. **Build `Masonry` (way A) as above:** about 150 lines, a test and a demo page beside the existing [Masonry](/framework/styles/layouts/masonry/) demos. A Sonnet build, roughly $3–6 by our usual rates (an estimate, not a measurement).
2. **Point `L42Cols`' `masonry: true` at it** (with `balance: "best"` for its small groups), and **retire `pack()` / `.packed`**, moving their one caller, `framework/ui/page.js`. Three systems become two: `.masonry` (zero-JS CSS columns, for static walls) and `Masonry`.
3. **Add the `@supports (display: grid-lanes)` block** in the same pass. It costs a few lines and is free to keep.

The alternatives, and when they would win:
- **Way B (flex columns)** wins if overlap must be impossible even for one frame, for example cards with live-resizing editors, and DOM order does not matter.
- **Waiting for grid-lanes alone** wins if Chrome ships it stable soon. At about 10% support today, it cannot be the baseline yet.
- **`extends List`** wins only if a wall must save its own layout as data, and nothing asks for that.
