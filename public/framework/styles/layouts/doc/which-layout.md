# Which layout when: the one index to the layout system

Start here before you lay out a page, a card wall or an app screen. This page does not repeat the rules: it tells you **which page answers your question**, and links it. Live: [/framework/styles/layouts/which/](/framework/styles/layouts/which/).

## 1. Three steps, every time

1. **Read the law.** The 13 layout laws (text never touches an edge, nothing overflows, heights from content, tokens only): the design repo's `docs/ui-kit/LAYOUT-LAW.md` (summed up on [Design: layout](/framework/design/layout/), which links it). Lint before you report: `node public/framework/lew42/lint/lint.mjs <url>`, zero P0.
2. **Match your content to a layout.** One table, content on the left, the layout on the right: [content → layout](/framework/styles/layouts/catalog/) (`catalog/doc/matching.md`). Every layout ranked by how many pages use it: the [layout catalog](/framework/styles/layouts/catalog/).
3. **Copy a working page.** Each layout below is a live page with its class string; the [design system recipes](http://design.localhost/system/recipes/) are ten copyable Lew42 pages.

## 2. Which layout, by what you have

| You have | Use | Live page |
|---|---|---|
| Prose, one topic | the default page (no class) | [Document](/framework/styles/layouts/document/) · [Fit](/framework/styles/layouts/fit/) |
| A long article with headings | menu, article, contents rail | [Docs](/framework/styles/layouts/docs/) · [Tabbed TOC](/framework/styles/layouts/toc-studio/) |
| Cards that are all one height (or can be clamped) | a grid, `grid gap auto` | [Grid](/framework/styles/layouts/grid/) · [Words](/framework/styles/layouts/) |
| Cards of different heights | masonry | [Masonry](/framework/styles/layouts/masonry/) · [ux/Masonry](/framework/ux/Masonry/) |
| A few cards of different sizes (a hero tile, doubles) | bento / slices | [Layout slices](/framework/ux/Masonry/slices/) · [masonry and bento](../masonry/doc/masonry-and-bento.md) |
| A very wide screen (2000–3440px) to fill | the wide catalogue | [Wide layouts](/framework/ux/Masonry/wide/) · [grid notes: using wide space](../../doc/grid-notes.md#using-wide-space) · [grid notes, rule 3](../../doc/grid-notes.md#rules-of-thumb-the-owners) |
| 10–300 things to find by eye | filter rail beside a wall | [Gallery](/framework/styles/layouts/gallery/) · `browse()` (this library's own index) |
| A list where each row opens a detail | list and detail | [List · detail](/framework/styles/layouts/split/) · [Mail](/framework/styles/layouts/mail/) |
| An app: header, rails, work area | the shell | [App shell](/framework/styles/layouts/shell/) · [Sidebar](/framework/styles/layouts/sidebar/) · [the five-column app layout](../../doc/grid-notes.md#the-five-column-app-layout-up-to-3440px) |
| Headline numbers over panels | dashboard | [Dashboard](/framework/styles/layouts/dashboard/) |
| A front door that persuades | stacked full-bleed bands | [Landing](/framework/styles/layouts/landing/) · [Hero](/framework/styles/layouts/hero/) · [Home](/framework/styles/layouts/home/) · [Sections](/framework/styles/sections/) |
| A part that must stay in view while the rest scrolls | sticky | [Sticky](/framework/styles/layouts/sticky/) (headings, section bars, lead panel, footers) |
| A conversation, a feed | pinned composer, centred column | [Chat](/framework/styles/layouts/chat/) · [Feed](/framework/styles/layouts/feed/) |
| One item to view at full height, no page scroll | a viewer | [grid notes: viewers](../../doc/grid-notes.md#viewers-and-app-screens-full-height-zero-page-scroll) |

## 3. Every rule and caveat, in one list

| Question | Where the answer is |
|---|---|
| Grid or flex? Who decides the size? | [grid notes: grid or flex](../../doc/grid-notes.md#grid-or-flex-who-decides-the-size) · [flex defaults](../../doc/grid-notes.md#flex-defaults) · [`auto` vs `1fr`](../../doc/grid-notes.md#auto-versus-1fr) |
| Cards of uneven height leave holes | [consistent height](../../doc/grid-notes.md#-consistent-height-a-first-class-layout-strategy-the-owner-really-important): grids for fixed heights, masonry for variable |
| A lone item on the last row | [orphans](../../doc/grid-notes.md#-orphans-one-item-alone-on-the-last-row-the-owners-term) |
| Big empty areas, clipping | [grid notes: using wide space](../../doc/grid-notes.md#using-wide-space) · [using the space: no voids](/framework/design/layout/doc/space.md) · [grid notes, rule 3: the wide-screen problem](../../doc/grid-notes.md#rules-of-thumb-the-owners) |
| Masonry, bento, quads and their cuts | [masonry and bento](../masonry/doc/masonry-and-bento.md) |
| Sticky: what sticks, and why it does not | [Sticky](/framework/styles/layouts/sticky/) (the one rule: a sticky box sticks inside its parent) |
| Padding and spacing | [sizing: one pad token](../../doc/sizing.md) · [the design system's seven lengths](/framework/styles/system/) · [grid notes: padding](../../doc/grid-notes.md#padding) |
| The page grid and its five words (page, rail, wall, stage, solo) | [layout system](../../doc/layout-system.md) |
| Which region scrolls | [scrolling](../../doc/scrolling.md) |
| Layout dos and don'ts, each with a self-measuring example | [Rules](/framework/styles/rules/) |
| Preview cards and their zoom | [previews](previews.md) · `.demo-thumb-screen` in `ext/demo/demo.css` (a 16:10 screen; the card's size sets the zoom) |

## 4. Every layout page and catalogue (what each is for)

- [**Layouts**](/framework/styles/layouts/) (this library): 40+ layouts as class strings on one filterable wall: Words, Pages, Apps, Reference. **The one place to browse layouts.**
- [**Layout catalog**](/framework/styles/layouts/catalog/): the same layouts ranked by how many pages use them, with what content each suits.
- [**Wide layouts**](/framework/ux/Masonry/wide/): how a whole page uses 2000–3440px, each pattern at its real width; the lead panel class is [`ux/Masonry/Lead.js`](../../../ux/Masonry/Lead.js).
- [**Layout slices**](/framework/ux/Masonry/slices/): the preset cuts of a quad, and how each collapses at 1000 and 400.
- [**Sections**](/framework/styles/sections/): fifteen content bands that compose into a page.
- [**Rules**](/framework/styles/rules/): dos and don'ts, one page each.
- [**Design: layout**](/framework/design/layout/): the why (sizing, wrapping, spacing, flow, the approved layouts).
- [**The encyclopedia**](/layouts/): every way a page divides its room, named `N-name` and drawn (the vocabulary, not the code).
- [**core/Layout**](/framework/core/Layout/): thirty arrangements, each proven at seven widths.
- [**Page audit**](/framework/core/Page/audit/): every page on the site and the layout it uses.
- [**Design system recipes**](http://design.localhost/system/recipes/) (design repo): ten copyable Lew42 pages. The Figma side: the design repo's `docs/ui-kit/` and `docs/figma/` (a sibling repo, `C:/Code/lew42/design/`; the root [readme](../../../../../readme.md) links them).

## 5. Overlaps found (2026-12-12), and what to do

Nothing is deleted on this list; each needs a merge with a plan, not a quick cut.

| Overlap | Recommendation |
|---|---|
| **Three layout browsers:** [styles/layouts](/framework/styles/layouts/), [core/Layout](/framework/core/Layout/) and the [encyclopedia](/layouts/) each list page layouts with pictures | Keep styles/layouts as THE browsable library (code you copy), the encyclopedia as the vocabulary (names and definitions). Fold core/Layout's thirty arrangements into styles/layouts' Words and Reference bands, then retire its wall. |
| **Two catalogue rankings:** [Layout catalog](/framework/styles/layouts/catalog/) and the [Page audit](/framework/core/Page/audit/) both count layouts in use | One census: the audit's crawl feeds the catalog's counts; the audit page links there. |
| **Four skeleton sets:** [wire](/framework/styles/layouts/wire/), [anatomy](/framework/styles/layouts/anatomy/), [set](/framework/styles/layouts/set/), [screens](/framework/styles/layouts/screens/) all draw page skeletons as class strings | Merge into one Reference page with tabs (wireframes, Figma frames, phone), keeping the urls as redirects. |
| **Two masonry homes:** [styles/layouts/masonry](/framework/styles/layouts/masonry/) (the CSS word) and [ux/Masonry](/framework/ux/Masonry/) (the class) | Already split on purpose (word vs. class) and cross-linked; keep both. Wide layouts and slices live under ux/Masonry. |
| **Two "space" docs:** [design/layout/doc/space.md](/framework/design/layout/doc/space.md) and grid notes' rule 3 | Grid notes links space.md; keep space.md as the long form. |
