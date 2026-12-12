# Masonry and Bento: dense layouts for cards and previews (design, 2026-12-12)

**This is a design doc. Nothing in it is built except the plain Masonry** ([ux/Masonry](../../../../ux/Masonry/readme.md): equal columns, each item appended to the shortest one) **and the preset cuts on [Layout slices](/framework/ux/Masonry/slices/)** (`Slice.js`: a quad cut into singles and doubles, live widths at every size). How a whole page uses a wide screen (a lead panel beside a Masonry, bands, full-height columns) is on [Wide layouts](/framework/ux/Masonry/wide/) and in [grid-notes.md, Using wide space](../../../doc/grid-notes.md#using-wide-space). It is the one source of truth for where Masonry goes next and what Bento would be. Other docs link here instead of repeating it: [grid-notes.md](../../../doc/grid-notes.md), and the design repo's [docs/figma/figma-to-css.md](https://github.com/lew42/design/blob/main/docs/figma/figma-to-css.md). The ask is the owner's, relayed 2026-12-12 (session [mastermind-masonry-list-rec](/framework/ai/sessions/2026/12/12/spawned/mastermind-masonry-list-rec/)).

## The principle: dense layouts, no stray gaps

A layout full of cards should look **dense**: every card touches its neighbours at the gap, and no empty hole sits in the middle.

- **A ragged bottom edge is fine.** Masonry columns end at different heights, the way a paragraph's lines end at different points (ragged-right text). It is at the end, so it reads as "the list stopped here", not as a mistake.
- **A hole in the middle is not fine.** An empty cell between cards, or a void under a short card with more cards beside it, looks broken.

Every choice below is judged by that rule.

## Masonry is the default for any section of cards

**An arbitrary section (cards of any number and any size, often from a list) defaults to Masonry.** Masonry is the universal layout: whatever arrives, each card goes to the shortest column, so there is never a hole in the middle. Only the bottom edge is ragged.

**A CSS grid is a preset or planned layout, not a bucket for random items.** A grid suits a layout someone chose on purpose: a quad cut into a double and two singles, a hero over a pair, a dashboard. Fed random items of unequal heights, a grid leaves holes, and `grid-auto-flow: dense` only moves later items back into holes that are big enough; with unequal heights the rows still end at different points inside each track. The presets are shown on [Layout slices](/framework/ux/Masonry/slices/) (`Slice.js`).

| The content | Use |
|---|---|
| a list of cards, any count, any heights, maybe streaming in | **Masonry** (the default) |
| a cut the page designer chose (a double and two singles, a hero over a pair) | a **preset**: `Slice` today, Bento later |
| a uniform set (all the same size and shape) | a plain grid (`grid auto`) or Masonry; both work |

## The quad and its cuts

**The units are single (about 500px), double (about 1000px) and quad (about 2000px).** A quad is 4 units, so there are only six ways to fill it:

1. **4 singles** (4 × 1)
2. **2 doubles** (2 × 2)
3. **a double and two singles, double first** (2 + 1 + 1)
4. **double in the middle** (1 + 2 + 1)
5. **double last** (1 + 1 + 2)
6. **one quad item** (4)

Thirds (3 × 1⅓) and small · big · small (two narrow sides at the floor, a big middle) are not unit cuts, but they are useful presets too. A quad cell can also **hold its own cut** (§3): a hero card over two doubles or four singles.

**What a screen can show is a choice, not only the automatic count.** `Lanes.count()` gives 1920 full width 3 columns of about 580px, the best *equal* split near 500px. But 1920 can also hold **4 singles** (about 440px each, or about 295px beside the sidebar and the dev panel) or **2 doubles**, and a preset should show those. On [Layout slices](/framework/ux/Masonry/slices/), measured on 2026-12-12 with the sidebar and the dev panel open (a content width of 1251px at 1920, 2130px for a quad at 3440):

| Cut | 1920 | 3440 | 1000 | 400 |
|---|---|---|---|---|
| 4 singles | one line, 4 × 295 | one line, 4 × 500 | 2 lines of 2 | 4 lines |
| 2 doubles | one line, 2 × 614 | one line, 2 × 1043 | 2 lines | 2 lines |
| double + two singles (any order) | one line, 614 + 295 + 295 | one line, 1043 + 500 + 500 | the double gets its own line | 3 lines |
| thirds | one line, 3 × 401 | one line, 3 × 681 | 3 lines | 3 lines |
| small · big · small | 280 · 643 · 280 | 280 · 1483 · 280 | 3 lines | 3 lines |
| quad | 1251 | 2130 | 705 | 368 |
| quad + double (6 units) | 2 lines | one line, 1764 + 861 | 2 lines | 2 lines |

How a cut collapses: a slot of N units is never narrower than N × 280px plus its inner gaps. When the slots stop fitting, the row wraps, and a slot alone on its line stretches to the full width, so a collapse never leaves a hole.

## For every element: the checklist (draft decision guide)

Humans and agents ask the same five questions of every element on a page, in this order. Each answer has a default; change it only with a reason.

1. **Background, or none?** Default: **none**. A background (a surface, a card) is for something that must read as one object: a card in a wall, a panel, a dialog. A section of text or a row of cards has no background of its own.
2. **Padding?** Only **with a background**. A box with no background has no padding: its children align with the text around it. A box with a background pads with the token: `--pad` (container-relative) or `--pad-card` for a card ([sizing.md](../../../doc/sizing.md)). Text never touches a painted edge.
3. **Gap?** Between siblings, always the **`--gap` token** on the parent (flex, grid or a Masonry column), never margins on the children.
4. **Which layout?**
   - **One row or one column of a few things:** flex (`.flex`, `.flex v`) with `gap`.
   - **A cut the designer chose** (a quad as a double and two singles, a hero over a pair): a **grid preset**, today `Slice`.
   - **Cards of any number and size:** **Masonry** (the default for a section of cards).
   - **Nothing to lay out** (one block of text): no layout box at all.
5. **Which surface or card type?** Only if question 1 said "background": a plain `card`, a `surface`, or a named component card (a preview card, a stat card). Pick an existing one; a new type needs a reason and a name ([the `make` skill](/.claude/skills/make/SKILL.md)).

**As a decision tree, draft:**
```
is it a set of cards (or could it become one)?
  yes → any number / any height / live?  → Masonry
        a cut chosen on purpose?          → a preset (Slice; Bento later)
        all the same size?                → a plain grid, or Masonry
  no  → a row or a column of a few things → flex + gap
        one block of content              → no layout box
then, for each box: background? (default none) → padding only if yes → gap on the parent → which card type
```
What is still open in this guide: when a section header and its cards share one background (a panel holding a wall), and whether a nested cut inside a Masonry column counts as a preset or as Masonry. Both are worth deciding on the first real page that needs them.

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
