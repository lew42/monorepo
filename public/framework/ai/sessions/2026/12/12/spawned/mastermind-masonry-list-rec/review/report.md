verdict: fix
1. [fix] Masonry can't be found from the UX section. `ux/page.js` line 71 `children:` doesn't list `Masonry`, so the page is missing from the sidebar (shots/…ux-Masonry/1920.png, left rail: Auth … Hotkeys, no Masonry) and from the UX wall. Only `ux/readme.md` links it (law 10: index everything you create; navigation 1).
2. [fix] A stale line remains: `styles/layouts/masonry/readme.md` line 22 still says L42 cards use `L42Cols` "not `masonry.js`", and `masonry.js` is deleted in this diff. Say "not `ux/Masonry`" or drop the clause.
3. [note] Not merged yet. The commit `ee990d633c` sits on `worktree/qf-8`, and compliance/dev is still at `e9cb544f35`. Ask 9 (merge into compliance/dev, push) is open until merge.mjs lands it.
4. [note] There is no page that shows live `Masonry` instances and their state (column count, `shown`, items per column). The demo shows the wall but not the object. A small "count: 5 · items 16" readout under the demo wall would cover it.
5. [note] Inside each demo card, the `#n` label and the paragraph sit about one line apart (shots/…ux-Masonry/1920.png, every card). The label and the text read as two separate blocks. Tightening the gap would make the cards about 20% shorter.
6. [note] `styles/layouts/doc/architecture.md:57` still cites "`pack()` a note-sized hole" as its example. That is fine as history, but it names a function that no longer exists.

Widths given: 400, 1920 and 3440 for both pages (`ux/Masonry/`, `styles/layouts/masonry/packed/`).

Big problems first: (a) nothing is broken. No overflow at any width (`overflow_x false`), no overlap, no void, and no cropped or tiny cards. The columns run 1 at 400, 2 at 1920 (about 613px each, under the 750 max) and 5 at 3440 (about 500px). (b) There is one root container. The wall is masonry, as the card-group rule asks. 1920 has two columns beside the page rail and the AI panel. (c) This is what the owner asked for: plain columns, shortest column first, in list order.

## Requirements
- 1 "A Masonry View over any List" — yes — `ux/Masonry/Masonry.js`: `class Masonry extends View` with `subject` set to a List; the demo uses `new List`
- 2 "Plain columns, no transforms or absolute positioning" — yes — `Masonry.css`: `.ux-masonry[data-masonry]` is a flex row of `.ux-masonry-col` flex stacks with `gap: var(--gap)`; there is no transform or position anywhere
- 3 "appends each item into the currently shortest column, in list order" — yes — `Lanes.place()`, where the leftmost wins within one gap; shots/…ux-Masonry/3440.png, top band: #1–#5 sit across the top row in order
- 4 "Streaming: new items just append to the shortest column" — yes — `layout()`'s `grew` path places only `items.slice(from)` onto the measured bottoms
- 5 "redistribute by moving the existing DOM nodes" — yes — the non-grew path uses `DefaultView.place` (keyed moves), and `draw()` makes a view only for a new member
- 6 "The whole wall scrolls as one block" — yes — the wall is in normal flow; the 1920 tab-panel band is 2.253 screens tall and scrolls with the page
- 7 "Column count … 300–750, aim ~500. No double-wide spans" — yes — `Lanes.count` and `Lanes.test.mjs` PASS (15 checks, run in this review); the shots show 1, 2 and 5 columns at 400, 1920 and 3440; there are no spans
- 8 "Migrate the existing masonry users if safe; otherwise keep both and note it" — yes — Packed is migrated (`pack()` and `.packed` removed); L42Cols is kept, and why is noted in the ux/Masonry readme and the masonry readme
- 9 "A demo page, screenshots and lint at 400, 1920, 3440; commit, merge, push" — no — the demo exists, the shots are taken and lint was run (session.jsonl shows lint.mjs at 400 and 1920); the commit is on worktree/qf-8 but not merged into compliance/dev yet (finding 3)
- class page — no — there is no live-instance view of `Masonry` (finding 4)

## Page structure
- page 1 (title says what it is) — yes — shots/…ux-Masonry/1920.png: the tab is "Masonry" and the bold lead says what the wall does
- page 2 (one takeaway, shown) — yes — the live wall with its List buttons sits directly under the lead
- page 3 (one root container) — yes — the Doc tab-panel holds the content in one column
- page (Packed) — yes — shots/…packed/1920.png: the twin stage shows the order kept (Overview, Layout, Type across the top)

## Navigation
- techniques — tabs (Overview, MD, Files, Tasks, Inbox), a sidebar, the AI side panel, and a bottom rail at 400
- tabs one row — yes — layout.json tab_rows 1 at 400 and 1920
- reachable from parent — no — Masonry is not in `ux/page.js` children, so the sidebar doesn't show it (finding 1)

## Layout
- roughly 2:1 / compact at 1920 — yes — shots/…ux-Masonry/1920.png: a 2-column wall fills the main track between the rail and the AI panel
- masonry for card groups, no voids — yes — 3440.png: the column bottoms are ragged by less than one card, with no holes
- wide screens used — yes — 3440: 5 columns run to the AI panel

## Sizing
- cards neither tiny nor stretched — yes — about 613px at 1920 and about 500px at 3440, within the 300–750 range
- widest text — yes — layout.json widest_text 613 at 1920; the lead paragraph is held to its measure
- mobile — yes — 400.png: one full-width column; widest_text 365

## Wrapping
- unwanted wraps — no — the only wraps are framework chrome (drawer-rail buttons at 400, mode-btn at 1920), not part of this diff
- toolbar — yes — 400.png: the five buttons wrap to two rows cleanly

## Spacing and padding
- gap token between cards and columns — yes — the column gap and row gap look equal in 1920.png and 3440.png
- in-card spacing — yes, with a note — the label-to-text gap is loose (finding 5)

## Colour and contrast
- contrast — yes — white cards on the light-grey well, dark text, a muted `#n` label that is still readable
- tokens only — yes — `Masonry.css` uses only `var(--gap)`, with no colours

## Flow
- top-down order — yes — lead, then buttons, then the wall, then Use, then Readme; the wall reads #1 to #5 across, then down
- first screen useful — yes — 1920 top band: the lead, the buttons and the first cards are all above the fold

## Words
- lead says the takeaway in plain words — yes — "Each note is appended to the shortest column, in list order, so the first notes stay near the top."
- readme shape (what · Use · how · Watch out · More) — yes — `ux/Masonry/readme.md`
- index and stale check — no — the module is listed in the ux readme but missing from `ux/page.js` children (finding 1); there is a stale `masonry.js` mention (finding 2)
- a fresh agent can continue from the task folder — yes — requirements.md names what was built, what was migrated, what was not and why; the diff and the shots are beside it
