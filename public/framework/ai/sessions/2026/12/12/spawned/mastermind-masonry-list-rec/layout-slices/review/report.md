verdict: fix
1. [fix] A void opens in the middle of the page at 1000: "4 singles" wraps to 2 + 2, slot 1 holds two stacked cards and slot 2 holds one short card, so about 190px of empty space sits under slot 2 before the second line starts (layout 4, no voids). The doc claims "a collapse never leaves a hole". Evidence: shots/…-slices/1000.png, x 624–968, y 610–815. Fix the layout (for example, give the demo's extra card to every slot or to none, or let the wrapped line start under each slot), or correct the claim in masonry-and-bento.md and Slice.js.
2. [fix] The Masonry page's `files:` index is stale. `ux/Masonry/page.js` still lists only "Masonry.js Lanes.js Masonry.css page.js readme.md", so the Files tab hides `Slice.js`, `Slice.css`, `Slice.test.mjs` and `slices/page.js`, while the readme's table lists all four (agents.md law 10, index everything). If they are added, each also needs its `doc/file/<name>.md` entry; the Files tab 404s without one (see commit caccf1dfa8).
3. [note] Requirement 1 says "linked from the ux/layouts index". The line went into `styles/layouts/readme.md`, but the live Layouts wall (`styles/layouts/page.js`) is built from its declared `BANDS`, which have no slices entry. The page and its readme now disagree, and /framework/styles/layouts/ shows no link. The ux/readme.md line does exist.
4. [note] At 3440, a quad is capped near 2130px, so about 1300px of the content area stays empty on every quad row (layout.json `empty` 0.704 at 3440; shots/…-slices/3440.png, right third). This matches the owner's "quad about 2000". Showing two quads side by side, or a 4 + 2 row near the top, would show off 3440 better. The six-unit rows only appear at the bottom.
5. [note] The shots cover only the first viewport, so only "4 singles" can be seen. The three double orders, thirds, small · big · small, quad hero, the quads holding doubles or singles, and the six-unit rows were judged from layout.json band heights and the builder's log only. I could not check them by eye.
6. [note] Every width logs a 404 for a resource on both pages (layout.json `errors`). It is not identified, and it may be pre-existing.
7. [note] "Framework tokens": the gap uses `--gap` and the cards use `.card`, but `--unit: 500px` and `--unit-min: 280px` are new hard-coded px values local to Slice.css. If the units are meant to be sitewide (masonry-and-bento.md treats them that way), they belong with the sizing tokens.
8. [note] The intro paragraph is about 95 words (content: words). Its bold lead carries the point; the rest could be cut to the three widths and the link to Masonry.

Widths given: 400, 1000, 1920, 3440 for /framework/ux/Masonry/ and /framework/ux/Masonry/slices/.

## Requirements
- 1 "A layout catalogue page … next to Masonry, linked from the ux/layouts index … at 1920 and 3440, and how each collapses at 1000 and 400" — yes, with gaps: the "Layout slices" tab sits under Masonry (shots/…-Masonry/1920.png, tab bar) and ux/readme.md links it. It is missing from the live Layouts wall (finding 3), and the 1000 collapse leaves a void (finding 1).
- 2 "4 singles, 2 doubles, double+single+single in all three orders, thirds, a quad hero, a quad holding doubles or singles, asymmetric small/big/small" — yes: all twelve sections are in slices/page.js (diff lines 310–321). Only "4 singles" is visible in the shots (finding 5).
- 3a "arbitrary sections default to Masonry … grids are preset or planned layouts" — yes: masonry-and-bento.md, "Masonry is the default for any section of cards", with a table.
- 3b "element checklist … and a draft decision guide" — yes: the five questions in order, with defaults, and a decision tree.
- 3c "the quad is 4 units … 4×1, 2×2, 2+1+1 (3 orders) or a single quad; 1920 can hold 3-4 singles or 2 doubles" — yes: "The quad and its cuts" lists the six cuts, with a measured table at 1920, 3440, 1000 and 400.
- 4 "simple column-stack approach and framework tokens; screenshots at 400/1000/1920/3440; commit, merge, push" — partly: each slot is a flex column stack with `--gap`. `--unit` and `--unit-min` are local px values (finding 7). The work is committed in qf-1 at 5e01cb444e and not merged yet, which is expected while it is in review (task.jsonl).
- New class `Slice` — can you open a page of its live instances? — no, but it holds no state worth watching: it is a stateless preset view, and the catalogue page shows every instance. Not a finding.
## Page structure
- page 1 (title says what it is) — yes — shots/…-slices/1920.png: "Layout slices" under the Masonry tab.
- page 2 (one root container) — yes — each section is a `wide` div in `page`; layout.json left_stack shows a single layer at every width.
- page 3 (most important first) — yes — the cut rule is the bold lead, then the cuts from simplest to most complex.
## Navigation
- navigation 1 (techniques) — tabs, a sidebar, a bottom rail at 400.
- tabs fit on one row — yes — tab_rows 1 at every width.
- current tab marked — yes — shots/…-slices/1920.png, "LAYOUT SLICES" is outlined.
- 400 tab bar — yes — it scrolls horizontally, with "INBOX" off-screen (shots/…-slices/400.png). This is pre-existing site chrome.
## Layout
- no voids — no — a void at 1000 (finding 1).
- compact use of 1920 — yes — all four singles sit on one line at 295px (shots/…-slices/1920.png, band 4).
- 3440 uses the space — partly — about 1300px stays empty to the right of each quad (finding 4).
- masonry for card groups — n/a: these are presets by design, and the doc says so.
## Sizing
- cards near their target width — yes — 500px at 3440, 295px at 1920 (the 280 floor beside two panels), 345px at 1000 and 368px at 400, read from the cards' live labels.
- text measure — yes — widest_text is 633 at 1920 and 981 at 3440 (the 981 is the card text in a double, not the intro).
## Wrapping
- overflow — no overflow — overflow_x false at every width.
- unwanted wraps — none in the page; the wraps list holds only site chrome (mode-btn, drawer-menu, chatbox-compose-more).
- rows collapse as described — yes at 400 (every slot full width, shots/…-slices/400.png). At 1000 they collapse to 2 + 2, but with a void (finding 1).
## Spacing and padding
- gap from the token — yes — `--gap` on the row and on the slot stacks (Slice.css).
- padding only with a background — yes — only `.card` pads; the row and the slots have none.
- left edges line up — yes — left_stack h1 and p are equal at every width (54 at 1920).
## Colour and contrast
- contrast — yes — white cards on the light-gray page; the muted width labels are readable (shots/…-slices/1920.png).
## Flow
- reading order — yes — text, then the row, for each cut; Use at the end.
- band sizes — yes — each section's note is 0.03 of the screen and each row 0.29–0.51 at 1920 (layout.json bands).
## Words
- lead is bold and states the point — yes.
- length — note — the intro paragraph is about 95 words (finding 8).
- the owner's names — yes — single, double, quad, thirds, small · big · small.
- the doc's claims match the screen — no — "a collapse never leaves a hole" is contradicted at 1000 (finding 1).

## Docs and the task folder
- ux/Masonry/readme.md — updated with Slice and slices; the `files:` index in page.js is stale (finding 2).
- styles/layouts/readme.md — line added; page.js BANDS not updated (finding 3).
- masonry-and-bento.md — current, with one false claim (finding 1).
- Could a fresh agent continue from the task folder alone? Yes: requirements.md, task.jsonl (commit 5e01cb444e in qf-1, "built, in review"), shots and diff are all there.
