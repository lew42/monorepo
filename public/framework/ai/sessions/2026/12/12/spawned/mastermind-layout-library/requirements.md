# Layout library: previews, Sticky, index

Card: 2026/12/12/layout-library-previews-sticky-index

The owner's ask is the first prompt of this session ([session.jsonl](session.jsonl)); its deliverables, numbered:

1. **Fix the preview cards** on /framework/styles/layouts/: each card had big white spaces. Find the cause and fix it.
2. **Preview sizing by detail:** the word blocks up top were too large and the page previews too small, above all at 3440. Size previews by their level of detail, not a fixed tiny zoom. (/framework/ux/'s own wall belongs to mastermind-wide-layouts.)
3. **A new Sticky page** under layouts with live demos: sticky headings; sections whose sticky H2 is pushed out by the next (heading inside its own section wrapper); full-bleed sticky section bars; the sticky vertically-centred side panel beside a scrolling column, with a proposed name; sticky footers; why sticky helps.
4. **Index everything:** root readme and framework readme link the design system and layout library (and the design repo's docs); one "which layout when" index pointing at every layout page, catalogue and rule (including the owner's later ask: orphans, flex vs grid vs masonry, consistent height, voids, sticky, all indexed from one place); flag duplicate layout pages with a recommendation.

Principle: no big unplanned voids; framework tokens; nothing worse; shots at 400, 1000, 1920, 3440, plus lint.

## Plan (as built)

- Cause: `shape()` fixed a 7em height inside a 16:10 thumb; `demo.layout`'s card rendered a `56em` frame at `zoom-25` inside a thumb capped at 14em (a near-square ~988×896 screen: a void above every footer, 4px text).
- Fix: a layout card is a 16:10 screen whose zoom steps with the card's width (`.demo-thumb-screen`, ext/demo/demo.css); word shapes fill their thumb; layouts.css sizes cards per band (Words small, screens big) with column counts that divide each band (no orphans).
- New pages: `styles/layouts/sticky/` and `styles/layouts/which/` (renders `styles/layouts/doc/which-layout.md`); Orphans section in `styles/doc/grid-notes.md`; links from four readmes.
