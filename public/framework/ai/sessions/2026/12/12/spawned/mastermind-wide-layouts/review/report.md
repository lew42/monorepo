verdict: fix
1. [fix] Ask 1 is only half linked: the Wide layouts catalogue is linked from the ux index (readme and page) but not from the layouts index (`styles/layouts/` readme or page). The handoff to mastermind-layout-library is a message, not a tracked task, so nothing makes sure it lands. File it as a task on that session, or add the one link here.
2. [fix] Preview captions on `/framework/ux/` sit as close to the NEXT card as to their own (spacing/flow: proximity). Each caption sits under its thumb, but the Masonry gap is small. Measured at 1920: Auth thumb bottom 282 → "Auth" 310 → Course card top 342, so "Auth" reads as the heading of Course. See shots/127-0-0-1-52858-framework-ux/1920.png, column 1, and 1200.png. Widen the gap between cards, or tighten caption to thumb.
3. [note] Nothing is plainly broken at any width: no crop, no overflow (`overflow_x false` on all three pages, all widths), no tiny cards. `/framework/ux/` at 3440 went from about 80% empty first band (ux-before-3440-nodrawer.png) to a lead panel plus a 5-column wall from the top. This is the owner's ask met.
4. [note] The Auth preview has no white card ground; the sign-in form floats narrower than its column, unlike its neighbours (ux/1920.png, column 1 top; 3440.png). Probably the module's own preview; worth matching.
5. [note] At 400, the catalogue's lead (screen picker plus the ten pattern links) stacks above everything, so the first pattern starts far below the fold (Masonry-wide/sheet.png, 400; layout.json one `ux-lead` band, share 4.85). Fine as a table of contents; a collapsed list on phones would be better.
6. [note] On `/framework/ux/Masonry/` after scrolling, the cards show through above the sticky tab bar, above the tab labels (before-after/masonry-sticky-1920-after-streaming-37.png, top band). Likely site chrome, not this diff.
7. [note] The before/after shots are gitignored, as proof.md says ("local, gitignored"). The committed record keeps proof.md's description, but a fresh agent on another machine can't see the evidence. Commit the few key pairs (ux 3440 before/after) or say where they live.
8. [note] `Lead` is a new class with a core test but no page showing its live instances. It holds almost no state, so a note only.
9. [note] Lint: no page got worse (proof.md: `/framework/ux/` 1920 P0 21 → 15). P0 isn't 0, but what's left is shared chrome and module previews, and the landing adds none.

Widths given: 400, 1200, 1920 and 3440 for all three pages (plus the builder's before-after set at 400, 1000, 1920 and 3440, with and without the drawer).

## Requirements
- 1 "A 'Wide layouts' catalogue page next to the slices catalogue, linked from the ux and layouts indexes" — partly — a WIDE LAYOUTS tab beside LAYOUT SLICES (Masonry-wide/1920.png, tab bar); ten patterns; a screen picker for 3440, 3440 + drawer, 1920, 1920 + drawer, 1000 and 400; a multi-column hierarchy warning in grid-notes; linked from ux/readme.md and ux/page.js "The long form", but not from the styles/layouts index (finding 1)
- 2 "Fix /framework/ux/: previews in a Masonry at the top, beside the intro, no void, a sensible size" — yes — ux/3440.png and 1920.png: the lead plus the wall from the first band; thumbs zoomed in by ux.css; cards about 440px
- 3 "grid-notes.md: a short 'Using wide space' section with the principle, checklist and links" — yes — diff: principle, page-area table, 5-step checklist, pattern table, links to the catalogue
- 4 "Sticky lead panel, vertically centred, stops at the end of its section, stacked on narrow screens; on Masonry and the catalogue; in grid-notes; highlight the newest" — yes — masonry-sticky-1920-after-streaming-37.png: the panel is centred and in view after 37 streamed notes, and the newest carry the ring; Masonry/400 stacks; the grid-notes paragraph. On the catalogue the lead is top-aligned, because it is taller than the screen (`safe center`)
- "Don't make anything worse: before/after at 400, 1000, 1920, 3440, and lint" — yes — shots/before-after/*, proof.md lint table
- new class `Lead`: can you open a page with its live instances? — no — a note (finding 8)

## Page structure
- page 1 (the title says what it is) — yes — ux/1920.png: "UX"; Masonry-wide/1920.png: "Wide layouts"
- page: one root container, the first band carries real content — yes — ux/3440.png: the lead and the wall share band 1
- page: the most important thing first — yes — the previews are above the fold at every width ≥1200

## Navigation
- techniques — a sidebar, tabs (Masonry pages), the right drawer
- tabs fit one row — yes — layout.json tab_rows 1 at 400, 1200, 1920 and 3440 (Masonry, Masonry-wide)
- the new page is reachable — yes — the sidebar shows Masonry > Wide layouts (masonry-sticky shot, bottom left); the tab is in the bar
- the catalogue links into its own patterns — yes — the PATTERNS list in the lead (Masonry-wide/1920.png)

## Layout
- roughly 2:1 at 1920, no void — yes — ux/1920.png: lead about 300px, wall about 920px; Masonry/1920.png the same
- masonry for card groups — yes — ux wall, Masonry demo, ux long-form sections
- one paragraph never owns a whole row — yes — except the catalogue's pattern descriptions, which run about 40em beside an empty right half at 3440 (Masonry-wide/3440.png, band 1); minor, since the frame below fills the width
- responsive down to 400 — yes — ux/400.png and Masonry-wide 400: the lead stacks, overflow_x false

## Sizing
- cards a sensible size, not tiny or zoomed out — yes — ux/1920.png about 450px cards with readable thumbs; compare ux-before-3440 (14em thumbs)
- text column ≤ 65ch — yes — widest_text 604 (ux 1920), 628 (ux 3440), 685 (wide 1920)
- column count follows the items — yes — "never more columns than items"; ux long form is four columns at 3440 (ux/3440.png, bottom)

## Wrapping
- nothing wraps that shouldn't — yes — layout.json wraps show only chrome buttons (drawer rail, mode-btn); the h1 "Wide layouts" on 2 lines at 1200/1920 in a 300px lead is acceptable
- tab bar one row — yes — tab_rows 1

## Spacing and padding
- grouping by proximity — no — the captions sit as near the next card as their own (finding 2)
- left edges align — yes — left_stack h1 and p both 38 at 1200
- gaps consistent between columns — yes — ux/1920.png, Masonry/1920.png

## Colour and contrast
- tokens only, contrast passes — yes — the diff uses vars; lint shows no new contrast P0 (proof.md)
- accent used sparingly — yes — the orange is only on the active screen button, the arrival ring and links

## Flow
- the eye reads lead → content → long form — yes — ux/3440.png: lead left, wall right, sections under
- the sticky lead keeps the controls in view while the wall grows — yes — masonry-sticky shot
- several reading columns are headed — yes — ux long form: "ui/ and ux/", "The graduation rule", …; the catalogue's three-columns pattern is numbered 1·2·3

## Words
- plain sentences, one takeaway per block — yes — the catalogue lead: "Plan every page for its width."; grid-notes opens with the owner's principle
- counts computed, not typed — yes — `${this.children.size} classes` replaces "Fourteen" (which was stale)
- docs current and indexed — partly — the Masonry readme lists Lead and wide/; the ux readme lists Wide layouts; core/Page/doc/jsonl.md documents `own_title`; css-scopes updated; missing: the layouts index link (finding 1), and the shots are gitignored (finding 7)
- can a fresh agent continue from the task folder — yes — requirements.md "What was built" plus proof.md
