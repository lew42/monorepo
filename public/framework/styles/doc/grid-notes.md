# Grid and column layout notes

Working notes for a future simple grid system: a small set of named grid layouts (classes), plus config for wrapping, containers and padding. Mostly not built yet; what has landed since is marked ([Using wide space](#using-wide-space) links the `Lead` class and the Wide layouts catalogue). Each claim was checked against the specs ([CSS Grid 1, track sizing](https://www.w3.org/TR/css-grid-1/#algo-track-sizing), [CSS Box 3 / CSS 2 percentages](https://www.w3.org/TR/CSS2/box.html#padding-properties), [CSS Containment 3, container units](https://www.w3.org/TR/css-contain-3/#container-lengths)). What exists today: the five layout words ([layout-system.md](./layout-system.md)) and the one pad token ([sizing.md](./sizing.md)).

## Rules of thumb (the owner's)

1. **No background, no padding.** A grid or layout with no background colour of its own gets no padding. Padding belongs to surfaces.
2. **Three basic questions for any grid:** background or transparent? Gap or no gap? Padding or none (that follows from rule 1)?
3. **The wide-screen problem.** A 3-column section that looks great at 1920 looks lost and centred in a huge area at 3440. The options:
   - unwrap more items into one row (six items as 1 row of 6, instead of 2 rows of 3);
   - on hero and home pages, design the item count for the widest layout;
   - otherwise, cap the section's max width and centre it, or let a few items span (bento).

   Too few items to fill the width is a content question, not just a CSS one. The whole-page version of this: [Using wide space](#using-wide-space).
4. **Sizing modes, per axis: fill, hug, fixed** (Figma's model, [mapped below](#figma-auto-layout-mapped-to-css)). Roles (sidebar, page, card, chip) carry a default sizing, and they are separate from the sizing modes. A default `div` is fill-x, hug-y.
5. **A card is a surface, not a layout:** its appearance is background, radius, border or shadow, and padding. A **preview** is a card that stands for a page and is clickable everywhere. Grid children now pad by percentage (landed 2026-12-12, [sizing.md](./sizing.md#grid-cells-pad-by-)). Dropping `--pad-card` was tested the same day and fails: cards outside a grid read `cqi` again and double.
6. **Size intents single / double / quad are column counts** (about 500px each), capped at the columns available. A triple may be more useful than a quad.
7. **Wide pages: unstack a mobile page by sections, not by text.** At wide widths the sections sit side by side, and each still reads top to bottom at about 500px wide. Avoid CSS multi-column for long text.

## Using wide space

**Never let a single paragraph own a whole row and kill all the space beside it.** A wide screen is not a phone column made wider: plan every page for how it uses horizontal space. Not everything has to be filled, but no big voids by default. (The owner, 2026-12-12: on `/framework/ux/` at 3440 the title and a few narrow paragraphs sat left-aligned, about 80% of the first band was empty canvas, and the previews sat below it, small and zoomed out.) Every option, drawn at each screen's real width: **[Wide layouts](/framework/ux/Masonry/wide/)**.

**The width you really have is the page area, not the screen.** The left nav is always there, and some pages open the right drawer. Measured on `/framework/ux/`:

| Screen | Page area | With the right drawer |
|---|---|---|
| 3440 | 3152px | 2848px |
| 1920 | 1664px | 1360px |
| 1000 | 766px (the sidebar stays) | — |
| 400 | 400px | — |

**Plan a page: the checklist.**
1. **How many things?** The intro, the sections, the cards. One paragraph alone is never a row.
2. **How big is each?** A card is a single (about 500px), a double (about 1000) or a quad (about 2000). Text reads at 65ch at most (500 to 650px), so a wide area holds several reading columns, never one long line.
3. **Which split?** Pick a pattern below. Five cards on a 3000px row is a content question too: more items per row, or fewer, bigger ones.
4. **What is above the fold** at 3440 and at 1920? The intro and the first real content should both show before any scroll.
5. **Check it** at 400, 1000, 1920 (with and without the drawer) and 3440, and run the lint.

**The patterns** (each live on [Wide layouts](/framework/ux/Masonry/wide/)):

| Pattern | Use it for | Built with |
|---|---|---|
| **Lead panel beside a wall**: the title and the intro in a narrow column (about one single), the cards filling the rest | any index page ([`/framework/ux/`](/framework/ux/)) | `Lead` + `Masonry` |
| **Sticky lead panel**: the description and the controls left of a demo, sticky and centred | a demo whose content grows ([`/framework/ux/Masonry/`](/framework/ux/Masonry/)) | `Lead({ align: "center" })` |
| **The intro as the first masonry item** | the cheapest fix; the intro scrolls away | `Masonry` |
| **Full-bleed sections as rows**: each band edge to edge, splitting its own content | home and landing pages | bands + a grid or `Lead` per band |
| **Full-height columns** (two of about 1500, or three of about 1000) | long pages of separate reads | a grid of column stacks |
| **Several rows above the fold**: short rows of different things | overviews | short rows, consistent-height cards |
| **Dashboard**: fixed panels filling the screen, no page scroll | status and tools | grid areas, fixed heights |
| **Sections that make their own columns**: a cut row whose slots each lay out their cards | a section index | `Slice` |

⚠ **Several reading columns cost visual hierarchy.** The reader must know to read left, then centre, then right, before scrolling. Head and number each column, and keep strong spacing (a wide gap, a divider) between them. A dashboard cares less: the eye jumps anywhere.

**The sticky lead panel** (the owner, 2026-12-12: "adding items pushed them out of view and forced scrolling up and down"). The panel is a grid cell stretched to its row's height; the box inside it is `position: sticky; top: 0` with `height: min(100%, 100dvh - <top chrome>)` and flex centring (`justify-content: safe center`, so a panel taller than the screen keeps its first lines). It stays in view while the wall grows and stops at the end of its section. Below about 1000px it stacks above the content as a normal block, not sticky. A newly added item flashes where it lands (`Masonry.arrived()`) and is scrolled into view (`scrollIntoView({ block: "nearest" })`). The class: [ux/Masonry/Lead.js](../../ux/Masonry/Lead.js).

**Small rules that came out of it:**
- **A small fixed set uses `auto-fit`, not `auto-fill`**: two to six cards stretch across their row instead of leaving empty tracks after them. `auto-fill` is right for a wall that keeps growing.
- **A Masonry never makes more columns than it has items** (`Masonry.columns()`), so four sections at 3440 are four reading columns, not four and two empty ones.
- **The parent may size its previews**: `/framework/ux/` zooms its module thumbs in (`ux.css`), because a thumb drawn for a 14em card reads as zoomed out in a 440px one.

## ⚠ Consistent height: a first-class layout strategy (the owner: really important)

**If every card has a predictable height that doesn't vary with its content, a plain auto grid just works, with no holes.**

How to get there:
- **Images:** crop to a fixed aspect ratio (`aspect-ratio: 4 / 3; object-fit: cover`).
- **Text:** clamp it to a set number of lines (`line-clamp`; today written as `display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; overflow: hidden`).
- **Property tables** (name on the left, value on the right): truncate a long value (`text-overflow: ellipsis`), with a hover that shows the full value.
- **Tags and chips:** cap them at one row, with a "+N" for the rest. A second row of tags breaks the layout.
- **Give it room to breathe,** so the content fits comfortably inside the fixed height.

**The tradeoff:** a card can't hold an arbitrary amount of content. And equal heights with free content (stretch) is not the same thing: it leaves gaps inside the short cards, and one long card throws off the whole grid.

**The rule: variable content goes in masonry; consistent-height templates go in grids.** Without one of the two, you get holey layouts or wasted space.

### Which layout, by how much the content varies

| Content | Layout |
|---|---|
| Uniform, or clampable to one height | grid, `repeat(auto-fill, …)` ([below](#equal-width-repeating-grids)) |
| Variable height, no spans | masonry ([ux/Masonry](../../ux/Masonry/readme.md)) |
| Variable height, with spans | native CSS grid-lanes later (`display: grid-lanes`, not shipped everywhere yet), or typed lanes ([masonry-and-bento.md](../layouts/masonry/doc/masonry-and-bento.md)) |
| Fixed app regions (sidebars, page, toolbars) | a shell grid ([the five-column app layout](#the-five-column-app-layout-up-to-3440px)) |

### Viewers and app screens: full height, zero page scroll

From the image generator in the design repo:
- **A single-item viewer is a full-height layout:** `height: calc(100dvh - <chrome>)`, grid rows like `auto 1fr auto` (header, the item, a toolbar), and the image `object-fit: contain` inside the `1fr` area, with **zero page scroll**. Write the middle row as `minmax(0, 1fr)` and give the image `width: 100%; height: 100%`, or the image's own height pushes the row taller than the screen.
- **Avoid "almost fits" layouts** that leave a few pixels of vertical scroll.
- **The pattern that worked:** a preview rail (a list of previews) on the left, acting as a tree; the selected item in the centre; its variants in the right sidebar.
- **Thumbnail sizes come from a deliberate scale** (the size intents and the density control, [below](#pages-trees-and-previews-the-owners-model)), never an arbitrary size per component.

## ⚠ Orphans: one item alone on the last row (the owner's term)

An **orphan** is a lone item on a grid's last row: the 4th item sitting under column 1 of a 3-column grid. It looks like a mistake. Equal-height masonry has the same problem, since it also drops the 4th item under column 1.

**Fine while a grid is still filling** (generation results streaming in, a search that just filtered the wall). **Not fine in a finished layout.** The fixes, best first:

1. **Pick a column count that divides the count:** 4 items go 2×2 or 4×1, never 3+1; 6 go 2, 3 or 6 across, never 5+1. Set the counts per width with container queries instead of `auto-fit` when the count is known ([the layout library does this](../layouts/layouts.css)).
2. **Choose item counts that fill rows** (design the count for the widest layout, rule 3 above).
3. **Let the last row grow to fill:** a wrapping flex row with `flex-grow` on its items, or `auto-fit` (which collapses empty tracks).
4. **Span the orphan** across the row (`grid-column: 1 / -1`), when a wider card still reads well.
5. **Add a filler tile** (a "see all", a call to action, a note).

## Grid or flex: who decides the size

- **Grid when the layout decides sizes.** Columns of a page, a dashboard, a card wall: the parent says how wide each column is, and items fill their cells.
- **Flex when the items decide their own size.** Tags, toolbars, a row of buttons, wrapping content: each item is as wide as it needs, and the row wraps when it runs out.

## The three display modes

- **Block flow** is the default (`display: block`). Children stack vertically, each as wide as the parent. There is **no `gap`** in block flow (gap works only in flex, grid and multi-column), so spacing has to come from margins, and vertical margins collapse into each other.
- **Flex:** the items decide their sizes, along **one axis** (a row or a column).
- **Grid:** the parent decides the sizes, on **both axes** (columns and rows).
- **A simple stack (a row or a column, with `gap` and padding): use flex.** Grid can do it too, and in practice they look the same; flex is slightly simpler and cheaper.
- **A grid stack needs `minmax(0, 1fr)`.** A bare `display: grid` stack has one implicit `auto` column, and a grid item's `min-width: auto` keeps it at its min-content width. One long word, URL or `pre` then widens the whole grid past its parent. Write `grid-template-columns: minmax(0, 1fr)` (or `min-width: 0` on the items). A flex **row** has the same trap (items won't shrink below min-content; `min-width: 0` fixes it), which is why `.flex.auto > *` sets it. A flex **column** doesn't: its items are stretched to the container's width, so long content overflows the item instead of widening the stack.

## Flex defaults

- **The container fills, the children hug.** `display: flex` is block-level, so the container **fills its parent's width** and its **height hugs** its content.
- **Children are `flex: 0 1 auto`:** they don't grow, they may shrink, and they start at their content size. So along the row they hug their content and **bunch at the start**.
- **Across the row they stretch.** The default `align-items` stretches every child to the row's height (unless the child has its own height). That is why a short button beside a tall card grows tall; `.v-center` stops it.
- **To make the container hug too:** `display: inline-flex`, or `width: fit-content`.
- **Row and no wrap by default.** `flex-direction: row`, `flex-wrap: nowrap`: items squeeze onto one line, then overflow. Wrapping is opt-in: the `.wrap` class (`.flex.wrap`); a column is `.flex.v` (both in `framework.css`).

## Figma auto layout, mapped to CSS

The Figma side (frame settings, Hug/Fill/Fixed, `pad`/`gap` to our tokens) is in the design repo: [docs/figma/figma-to-css.md](https://github.com/lew42/design/blob/main/docs/figma/figma-to-css.md).

| Figma (set on the child) | CSS |
|---|---|
| **Hug** | `flex: none` in a flex parent (content size, no grow, no shrink), or `width: fit-content` |
| **Fill** | along the parent's direction: `flex: 1`; across it: `align-self: stretch` |
| **Fixed** | an explicit `width` / `height` (add `flex-shrink: 0`, or a flex row still squeezes it) |
| Auto layout direction (horizontal / vertical) | `display: flex`, `flex-direction: row` / `column` |
| Auto layout grid | `display: grid` |

**Why nesting gets confusing:** in Figma, Hug / Fill / Fixed is a setting **on the child**, and it means the same thing anywhere. In CSS, a child's sizing **depends on the parent's mode**: "fill" is `flex: 1` along a flex row's main axis, `align-self: stretch` across it, already true for a block child's width, and a track size (set on the parent) in grid. So the same Figma setting becomes different CSS at each level of a nested layout, and a child moved to a different parent changes size.

## Tracks: sizing lives on the parent

A **track** is one column or one row of a grid. In grid, sizing lives on the parent (`grid-template-columns`). A child's `min-width` / `max-width` only sizes the item inside its cell; it does not resize the track.

The exception: a track that sizes from its content reads the child's size. That is `auto`, `min-content`, `max-content`, `fit-content()`, and also a plain `1fr` (its minimum is `auto`, see below). So `min-width: 20rem` on an item widens an `auto` or `1fr` column, but not a `16rem` or `minmax(0, 1fr)` one; there the item overflows its cell instead.

## `auto` versus `1fr`

- **`auto` sizes to content first.** It stretches to share leftover space only when there are no `fr` tracks (the spec's last step, "stretch auto tracks", only runs on space nothing else took; `fr` tracks always take it all).
- **`1fr` takes a share of the leftover space**, after the non-flexible tracks are sized.
- **`auto 1fr`** gives a sidebar as wide as its content, and a main that fills the rest.
- **Plain `1fr` is `minmax(auto, 1fr)`**, so it never shrinks below its content's minimum (a long word, a wide image, a `pre`). Write `minmax(0, 1fr)` to let it shrink to zero; the content then wraps, scrolls or overflows instead of pushing the grid wider.

## Sizing order: fixed maxes grow before `fr`

The track sizing algorithm runs in this order: size content-based tracks, then **grow every non-flexible track toward its max** ("maximize tracks"), then hand what is left to the `fr` tracks ("expand flexible tracks").

So `minmax(0, 75rem)` reaches 75rem **before** any `fr` track gets a pixel. That is what makes a centered page work: the page column wins, and the `1fr` gutters on either side split whatever is left. At a narrow width the gutters reach 0 first, then the page shrinks.

## The five-column app layout (up to 3440px)

```css
.app-grid {
	grid-template-columns:
		var(--left, 16rem)              /* left sidebar */
		minmax(0, 1fr)                  /* inner left aside */
		minmax(0, var(--page, 75rem))   /* page */
		minmax(0, 1fr)                  /* inner right aside */
		var(--right, 18rem);            /* right sidebar */
}
```

- **Look:** white outer sidebars; a light-gray **canvas** (the well) around a white page. The two inner asides sit on the canvas.
- **Names:** left sidebar, inner left aside, page, inner right aside, right sidebar; "canvas" for the gray well behind the page.
- **Behaviour:** by the sizing order above, the page fills to 75rem first; the inner asides get the leftover, which at 3440px is wide (3440 − 16rem − 18rem − 75rem leaves about 1700px to split). Below some width, the inner asides are 0 and the outer sidebars need a container query to collapse or become drawers (not decided).
- **Prior art for the names:**
  - HTML: `nav`, `main`, `aside`.
  - The Holy Grail layout: header, footer, a center column with a left and a right column.
  - VS Code: activity bar, primary side bar, editor, secondary side bar, panel.
  - Apple (split views): sidebar, content, detail.
  - Google Docs and design tools: the gray "canvas" or "pasteboard" around the white page.
  - Docs sites (MDN, Docusaurus, Stripe): a left secondary nav, the article, and an "On this page" table of contents on the right.

## Resizable sidebars

- **Fixed width, resizable:** a drag updates the CSS variable in px (`--left: 280px`), clamped to a min and a max, and saved (localStorage). The track reads the variable, so nothing else changes. The existing drag handle is `ext/grip` (`grip({axis: "x"})`).
- **Fluid and resizable** means storing a ratio instead: an `fr` pair (`3fr 2fr`) or a percentage. That is best saved for split views (two editors side by side), where both sides should scale with the window.

## Equal-width repeating grids

- **A wall of equal cards:** `grid-template-columns: repeat(auto-fill, minmax(16rem, 1fr))`. As many 16rem columns as fit, stretched to fill the row.
- **Cap the columns at wide screens:** `minmax(max(16rem, 100% / 6), 1fr)` keeps at most six. Mind the gap: six columns of `100% / 6` plus five gaps is wider than 100%, so this gives five; for exactly six, use `(100% - 5 * var(--gap)) / 6`.
- **`auto-fill` versus `auto-fit`:** `auto-fill` keeps empty tracks, so a short row keeps its card width; `auto-fit` collapses them, so two cards stretch across the whole row.
- **Unequal and dashboard layouts:** `grid-column: span 2` on the big items, or named `grid-template-areas`. `grid-auto-flow: dense` back-fills the holes that spans leave, but it moves items out of DOM order (keyboard and screen-reader order no longer match what you see).
- **Masonry and Bento** (cards of uneven height; size-intent spans, fillers, nesting, and a computed width catalogue up to 3440px): [masonry-and-bento.md](../layouts/masonry/doc/masonry-and-bento.md), the one source of truth. The built part is [ux/Masonry](../../ux/Masonry/readme.md).

## Pages, trees and previews (the owner's model)

- **Everything is a node in a tree**, like Figma layers, a file tree or Notion. Any node can have children; a group is just a node that holds children. Duplicating a node copies its whole subtree.
- **Layout is the parent's job, the preview is the child's job.** A page picks how to lay out its children (masonry, a grid of previews, a list), and each child brings its own preview.
- **One responsive preview per page, with progressive detail.** The detail is driven by the **container's width, not the device**: the title only when small, then a blurb, then an image and richer detail at mega-desktop widths. Low-value detail is hidden when small. (So the preview reads its width with container queries, which means a size container on the cell around it, not on the preview itself; see [Padding](#padding).)
- **Preview size: the item declares a default, the parent and the viewer can override it.** The item's default size intent is 1, 2 or 4 columns (the `data-size` stamp: [masonry-and-bento.md §6](../layouts/masonry/doc/masonry-and-bento.md#6-pages-and-previews-every-page-can-be-a-card)). The parent can override it for its layout, and the viewer gets a **density / zoom control** (like Finder, Photos or Midjourney) to choose many small previews or fewer big ones.
- **Where it came from:** the image-generator work, where batches have pages, subpages and groups.

## Padding

- **The token:** `--pad: calc(clamp(1rem, 4cqi, 4rem) * var(--size))` (in `framework.css`; [sizing.md](./sizing.md)). On a `.grid` cell it is `clamp(1rem, 4%, 4rem)` instead (landed 2026-12-12), so it reads the cell.
- **`cqi` measures the nearest ANCESTOR size container, never the element itself.** With no container above it, it falls back to the viewport (the small viewport), which is how a narrow drawer once got 64px of padding.
- **Percentage padding resolves against the containing block's inline size** (both top/bottom and left/right):
  - A **grid item's** containing block is its own grid area, so per-cell padding works. `.grid > *` uses 4% of its cell; `--pad-card: calc(clamp(1rem, 2.6%, 2em) * var(--size))` (`.card`) is 2.6% of it. A cell narrower than its area (a `width`, `justify-self`) still pads by the area.
  - A **flex item's** containing block is the whole flex container, so every item gets the same padding, however narrow it is.
  - In a content-sized track (`auto`), percentage padding counts as 0 while the track is sized, then resolves after; the content can overflow by that amount.
- **`container-type: inline-size` makes content-sized boxes collapse.** A container's inline size is computed as if it were empty, so anything that sizes to its content shrinks to its padding: a flex item at `flex: 0 1 auto`, a box in an `auto` track, an `inline-block`, any shrink-to-fit box (float, absolute, `width: fit-content`). So don't make every grid item a container; put the container on the cell or column whose width the layout decides.
- **Wrapper or no wrapper:**
  - *No wrapper* (the item is the cell, and pads itself): fewer boxes, simpler markup. But it can't be a size container if it sizes to its content, and `cqi` in its own padding reads the grid's container, not the cell.
  - *Wrapper* (a cell box that is the container, with the content inside): the content's `cqi` reads its own cell's width, and the cell can be a container safely because the grid sizes it. The cost is one extra box per item, and every style has to choose which of the two it goes on.

## Open questions

- **Which padding tokens:** `--pad` (container-relative, and %-of-cell on a grid cell since 2026-12-12) plus `--pad-card`. Folding `--pad-card` into `--pad` was measured and still breaks cards outside grids; it waits for cards to sit in containers ([sizing.md](./sizing.md#grid-cells-pad-by-)).
- **The set of grid types:** a first guess is the five-column app grid, the centered page, the equal-width wall, the sidebar + main (`auto 1fr`), and a dashboard (spans or areas). How they line up with the five layout words ([layout-system.md](./layout-system.md)) is open.
- **When to wrap items:** always (a cell box per item), only when the item needs container-relative padding, or never (items pad themselves with `%`).
