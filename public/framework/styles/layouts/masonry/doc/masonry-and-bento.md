# Masonry and Bento: dense layouts for cards and previews (design, 2026-12-12)

**This is a design doc. Nothing in it is built except the plain Masonry that exists today** ([ux/Masonry](../../../../ux/Masonry/readme.md): equal columns, each item appended to the shortest one). It is the one source of truth for where Masonry goes next and what Bento would be. Other docs link here instead of repeating it: [grid-notes.md](../../../doc/grid-notes.md), and the design repo's [docs/figma/figma-to-css.md](https://github.com/lew42/design/blob/main/docs/figma/figma-to-css.md). The ask is the owner's, relayed 2026-12-12 (session [mastermind-masonry-list-rec](/framework/ai/sessions/2026/12/12/spawned/mastermind-masonry-list-rec/)).

## The principle: dense layouts, no stray gaps

A layout full of cards should look **dense**: every card touches its neighbours at the gap, and no empty hole sits in the middle.

- **A ragged bottom edge is fine.** Masonry columns end at different heights, the way a paragraph's lines end at different points (ragged-right text). It is at the end, so it reads as "the list stopped here", not as a mistake.
- **A hole in the middle is not fine.** An empty cell between cards, or a void under a short card with more cards beside it, looks broken.

Every choice below is judged by that rule.

## 1. Names: Masonry and Bento are two different systems

| | **Masonry** | **Bento** |
|---|---|---|
| What it is | N column stacks; each item is appended to the shortest column | a CSS grid; each item spans a number of tracks |
| Items | one column wide (for now) | 1, 2 or 4 columns wide (`data-size`) |
| Heights | each item keeps its own height | items in one row share row tracks |
| Order | list order, top to bottom across the columns | DOM order, but `dense` back-fills holes, so visual order can differ |
| Gaps | none in the middle by construction; ragged bottom | holes are possible; fixed by fillers or height rules (§4) |
| Status | **built**: `ux/Masonry` | **not built**: proposed below |

The CSS word `.masonry` (CSS columns, `framework.css`) stays as the zero-JS wall for things nobody reads in order. It is not one of these two systems.

## 2. Masonry with unequal columns (proposed)

Today every column has the same width, about 500px (300 to 750). The next step lets each column have **its own width**, while it is still fed shortest-first:

- small / big / small (`[1, 2, 1]`): a wide feature column in the middle;
- two lopsided columns (`[1, 2]` or `[2, 1]`);
- equal columns (`"auto"`), the default and today's behaviour.

**Proposed API** (a sketch, not built):
```js
new Masonry({ subject: notes });                                   // equal columns near 500px (today)
new Masonry({ subject: notes, columns: [1, 2, 1] });               // fr weights: small, big, small
new Masonry({ subject: notes, columns: w => w > 1700 ? [1, 2, 1] : "auto" });   // a split per width
```
`columns` is a list of weights (like `fr`). A function picks a split for the available width. `"auto"` means today's equal count from `Lanes.count()`.

**How "shortest" works when widths differ.** One item is taller in a narrow column than in a wide one. So the rule compares the **bottom edges** (in px) and picks the column whose bottom is highest up. The item is then measured at that column's own width. This still gives a dense wall with a ragged bottom.

**Ranked options for what goes into the big column:**
1. **Shortest-first, the same as every column (pick).** It is simple and keeps list order. A wide column just takes more items.
2. Size-aware: items marked `data-size="2"` prefer the big column. This is worth adding once previews carry a size intent (§6).
3. A fixed slot: "the big column holds the featured item". This is really a page layout, not masonry.

## 3. Nesting: a layout inside a column or a cell (proposed)

A wide masonry column (or a Bento cell) can hold its **own layout**, for example two single cards side by side inside a double-wide column, or a whole small page section.

- **A nested pair stretches to equal height**, so the shorter card has no little void under it: `display: grid; grid-template-columns: 1fr 1fr; align-items: stretch; gap: var(--gap)`. The shorter card's box grows to match the taller one. Its content stays at the top, and its background fills the rest, so the pair reads as one block.
- **Each nested layout lays itself out.** A nested Masonry or Bento is its own View, measures its own width (it is a size container, `container-type: inline-size`, so `cqi` tokens resolve to it), and reports one height to the parent column. The parent treats it like any other item.
- ⚠ **Don't make every card a size container.** A size container computes its width as if it were empty, so a box that sizes to its content collapses ([grid-notes.md](../../../doc/grid-notes.md), Padding). Put the container on the nested layout's own box, not on each card.

## 4. Bento: a dense grid of size-intent cells (proposed)

Each preview **declares a size intent**, and the container maps it to a span:

| `data-size` | Intent | Span |
|---|---|---|
| `1` (the default) | single, about 500px | 1 column |
| `2` | double, about 1000px | 2 columns |
| `4` | quad, about 2000px | 4 columns |

- **The span is capped at the available column count**, so a double collapses to a single on a phone: `span = min(size, count)`. The count comes from the same rule as Masonry (about 500px columns, 300 to 750).
- **`grid-auto-flow: dense`** back-fills a hole with a later item that fits. ⚠ The screen order then differs from the DOM order, so keyboard and screen-reader order follow the DOM, not what is seen. That is fine for a gallery and wrong for a ranked list (use Masonry for that).

**Heights: four strategies, ranked**

| Strategy | How | Good | Bad |
|---|---|---|---|
| **1. Auto-height rows + fillers (pick)** | rows size to content (`grid-auto-rows: auto`); after layout, any empty cell gets a **filler tile** | real content heights, nothing cut off; the owner's idea | a filler must look deliberate, not like a missing card |
| 2. Fixed aspect ratio | each cell `aspect-ratio` by size (1 → 4:3, 2 → 8:3…) | perfectly regular grid | the dead space inside a card changes with the width, so in practice it is a fixed height; long text is cut or overflows |
| 3. Explicit row spans | measure each item and set `grid-row: span N` (the old `pack()` trick) | tight fit | must be redone whenever content or width changes; rounding leaves slivers |
| 4. Truncate to uniform cards | every card the same height, text clamped (`line-clamp`) | simplest, no holes at all | hides content; only right for uniform previews |

**Fillers (strategy 1), in more detail:**
- A filler is a **neutral tile**: the card surface, its content vertically centred (an icon, a short "more in this section" link, or nothing). It reads as a quiet part of the grid, never as an error.
- **Finding the holes:** after layout, read each item's grid position (`getComputedStyle(el).gridRowStart` and so on, or `offsetTop`/`offsetLeft` against the track sizes), mark the occupied cells, and put a filler in each empty cell **that has a card after it**. Holes at the very end are left alone (a ragged bottom is fine).
- **The owner's rule "at least one filler per row"** is worth trying as a *look* (a rhythm of quiet tiles); as a *rule for gaps* it is not needed, because a row with no hole needs no filler. Ranked: (1) fill only holes; (2) holes plus an optional rhythm filler per row, as a setting; (3) always one per row.
- Re-run the hole check whenever the column count changes (the same `ResizeObserver` Masonry uses).

**Proposed API** (a sketch, not built):
```js
new Bento({ subject: pages });             // each member's preview stamps data-size; spans capped at the column count
new Bento({ subject: pages, heights: "fillers" });   // "fillers" (default) | "aspect" | "spans" | "uniform"
```

## 5. Width catalogue: from 500 to 3440px

How many columns each common page shape gets. **Computed by `Lanes.count()`** (columns near 500px, never under 300 or over 750) with the real tokens, `--pad: clamp(1rem, 4cqi, 4rem)` and `--gap: clamp(1em, 1.5cqi - 0.3em, 2.4em)` ([framework.css](../../../../framework.css), lines 224–225), measured against the area the wall sits in. The script: [catalogue.mjs](#how-the-table-was-made). The design system's breakpoints are 500, 1000 and 1920. Sidebars appear at 1000 and up; the second outer sidebar and the inner aside at 1920 and 1440 and up.

| Page shape | Viewport | Wall width (px) | Columns | Column width (px) |
|---|---|---|---|---|
| full width | 500 | 460 | 1 | 460 |
| full width | 1000 | 920 | 2 | 452 |
| full width | 1440 | 1325 | 3 | 430 |
| full width | 1920 | 1792 | 3 | 581 |
| full width | 2560 | 2432 | 5 | 460 |
| full width | 3440 | 3312 | 6 | 520 |
| one sidebar (400) | 1000 | 552 | 1 | 552 |
| one sidebar (400) | 1440 | 957 | 2 | 470 |
| one sidebar (400) | 1920 | 1398 | 3 | 454 |
| one sidebar (400) | 2560 | 2032 | 4 | 487 |
| one sidebar (400) | 3440 | 2912 | 5 | 552 |
| two sidebars (400 + 400) | 1920 | 1030 | 2 | 507 |
| two sidebars (400 + 400) | 2560 | 1632 | 3 | 530 |
| two sidebars (400 + 400) | 3440 | 2512 | 5 | 475 |
| centered page (max 1600) | 1920 to 3440 | 1472 | 3 | 478 |
| one sidebar + inner aside (400 + 400) | 1440 | 589 | 1 | 589 |
| one sidebar + inner aside (400 + 400) | 1920 | 1030 | 2 | 507 |
| one sidebar + inner aside (400 + 400) | 3440 | 2512 | 5 | 475 |

**Asymmetric splits** (§2), worked from the same widths: column = weight × (wall − gaps) ÷ sum of weights.

| Page shape, viewport | Split | Columns (px) |
|---|---|---|
| full width, 1920 | `[1, 2, 1]` | 436 · 872 · 436 |
| full width, 3440 | `[1, 1, 2, 1, 1]` | 526 · 526 · 1053 · 526 · 526 |
| two sidebars, 1920 | `[1, 2]` | 338 · 676 |
| two sidebars, 3440 | `[1, 2, 1]` | 611 · 1221 · 611 |

What the numbers say:
- **The 750px max is what pushes 1920 full width to 3 columns of 581px** rather than 2 of about 880. With two sidebars, the same screen gets 2 columns of about 507px, close to the 500 target.
- **A big column is a "double", not a wide single.** At 872 or 1221px it is wider than the 750 max for one card, so it should hold doubles or a nested pair (§3), not stretched singles.
- **A quad (about 2000px) only fits at 3440 full width** (6 columns); everywhere else `min(size, count)` collapses it to the full row.

## 6. Pages and previews: every page can be a card

- **Every framework page can render a preview card**: an optional image, the title, a one-line blurb, and the whole card links to the page. `Page.preview_card(nav, …)` already does this for module walls (see `ux/page.js`).
- **The preview stamps its size intent**: a page may say `size: 2` and its preview card gets `data-size="2"`. **No size means 1**, so throwing any mix of previews into a Masonry or Bento container just works.
- **Masonry ignores the size today** (every item is one column wide). Once unequal columns exist, size 2 can prefer the big column (§2, option 2). **Bento uses it** for the span (§4).

## What to build, in order (each one only when a page needs it)

1. **Unequal Masonry columns** (`columns: [1, 2, 1]`), measured per column width. Small: about 40 lines in `Masonry.js` and `Lanes.js`, plus tests.
2. **The `data-size` stamp on previews**, default 1. Tiny: one line in the preview card.
3. **The nested pair** (equal-height stretch). A CSS class plus a demo.
4. **Bento** with auto-height rows and fillers. The biggest piece: a new `ux/Bento` class, with a hole finder and a filler tile.

## How the table was made

`node` with `ux/Masonry/Lanes.js`: for each shape and viewport, the wall's area is the viewport minus its sidebars; the wall's width is that area minus twice `--pad`; the gap is `--gap` at that width; the column count is `Lanes.count(wall, {min: 300, target: 500, max: 750}, gap)`. The script is in this task's scratchpad, not the repo; its one formula is in the sentence above.
