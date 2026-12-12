verdict: fix
1. [fix] The Pages band leaves a half-empty last row at 3440: 10 cards at 4 across go 4+4+2, and at a wall of 3000px or more, 6 across go 6+4. layouts.css promises "column counts that divide each band" (layout 2, the orphans rule in grid-notes). Evidence: a fresh headless shot of 127.0.0.1:59828/framework/styles/layouts/ at 3440 shows 4 across in the top row. Fix: use 5 across for Pages (10), or 2 across up to the 3000px step.
2. [fix] Two docs still state the old preview mechanism as the current decision. `styles/layouts/doc/architecture.md` lines 28–29 say "Decided: every card is one `zoom-25` frame at `56em`". `doc/decisions.md` lines 225–234 give that same verdict and record no 2026-12-12 reversal. previews.md and twin.md got a banner; these two did not. A fresh agent reading the decision record would put zoom-25 back.
3. [note] The task folder's shots are older than the fix commit (245fc0f2a9). They show 5:2 word strips that crop the three-row shapes at 1920, and two narrow Choose cards with a void between them at 3440. A fresh headless shot of the live worktree (1920, 3440) shows both fixed. The report judges the live page; anyone reading only shots/ is misled. Re-shoot before landing.
4. [note] At 3440 a page preview is about 1000px wide, and the text inside is still roughly 7px. That is better than before, but the owner said the previews were "too small, above all at 3440". Fewer, bigger cards (2–3 across, at a count that divides the band) would read better. Unsure whether this is what the owner wants.
5. [note] A page preview card has no edge. The Aurora footer sits on the page's own grey, so each card reads as a white block with a loose footer under it (shots/…layouts/1920.png, Pages band). An outline on `.demo-thumb-screen` would close it.
6. [note] The Sticky demos stretch to about 1500px at 3440, so the prose inside the scrollers runs past the reading measure (shots/…sticky/3440.png, band 3). At 400, the lead-panel demo squeezes its h2 to 5 lines (layout.json wraps: "Stays centred while the column", lines 5).
7. [note] The Which page links to itself ("Live: /framework/styles/layouts/which/") because it renders the doc file verbatim (shots/…which/1920.png, intro). That line belongs in the .md only for readers of the file. Harmless, but it reads as noise on the page.

Widths given: 400, 1200, 1920, 3440 for all three pages (the brief asked for 1000; review.mjs picked 1200). I also took fresh headless shots of /styles/layouts/ at 1920 and 3440 and /which/ at 3440, because the folder shots predate the last fix.

## Requirements
- 1 "Fix the preview cards… big white spaces" — yes — live 1920 shot: each page card is a full 16:10 screen with its footer pinned; word shapes fill their thumbs; cause recorded in requirements.md (7em shape, 56em frame in a 14em thumb)
- 2 "Size previews by their level of detail… above all at 3440" — yes, partly — Words are small and screens are big (layouts.css bands), but page text at 3440 is still about 7px (note 4), and Pages orphans at 3440 (fix 1)
- 3 "A new Sticky page… headings, pushed-out sections, full-bleed bars, centred side panel with a proposed name, footers, why sticky" — yes — shots/…sticky/1920.png: "Why sticky" intro plus five split demos; the name proposed is "lead panel". Scrolling is not proven by a static shot.
- 4 "Index everything… one which-layout-when index… flag duplicates" — yes — root readme, framework readme, styles readme and layouts readme all link which-layout.md; its sections 3 and 4 cover orphans, flex vs grid, consistent height, voids and sticky; section 5 lists five overlaps, each with a recommendation
- new class: can you open a page of its live instances — n/a (no class added; CSS and pages only)
- readmes/docs current, fresh agent can continue — no — architecture.md and decisions.md are stale (fix 2); otherwise session.jsonl holds the log, decisions, commits and lint numbers
## Page structure
- page 1 (title says what it is) — yes — "Layouts", "Sticky", "Which layout when" at 1920
- one root container — yes — each page is one main column beside the site rail
- most important first — yes — layouts: Choose band (catalog, which) comes before Words and Pages
## Navigation
- techniques — a sidebar (site tree), a filter rail (browse), a bottom rail at 400
- the new pages are reachable from the tree — yes — shots/…which/1920.png: "Which layout when" sits under Layouts in the tree; Sticky sits in the Apps band (layouts page.js BANDS)
- filter rail counts match — yes — Choose 2, Words 6, Pages 10, Apps 12, Reference 12 = 42
## Layout
- compact, about 2:1 at 1920 — yes — layouts 1920: rail beside the wall; sticky: words beside the demo
- card groups use masonry or a dividing grid — no at 3440 — Pages 4+4+2 (fix 1)
- no voids — yes on the live page (the stale folder shot shows a Choose void at 3440; note 3); Which at 3440 leaves the right half empty, acceptable for a reading page
## Sizing
- sized by content and detail — yes, partly — words small, screens large; page text still small at 3440 (note 4)
- prose at measure — yes on Which (live 3440, about 60em); no inside the Sticky demos at 3440 (note 6)
## Wrapping
- unwanted wraps — no at 1920; one at 400 — layout.json sticky 400: lead h2 wraps to 5 lines (note 6); "flex gap › basis + flex-1" caption wraps to 2 lines at 1920, fine
- tab_rows — 1 at every width (browse rail), fine
## Spacing and padding
- page pads step with width — yes — layout.json left_stack: 16 / 38 / 54 px at 400 / 1200 / 1920
- table cell pad above 8px — yes — which/page.js sets `--pad-cell` 0.5em 0.75em
- card edge — no (note 5)
## Colour and contrast
- token colours only — yes — sticky demos use var(--surface), var(--light), var(--line)
- text contrast — yes — dark text on white or light grey throughout
## Flow
- reads top to bottom: choose, then browse — yes — the Choose band sits above Words, then Pages
- each Sticky demo has its words beside its live box — yes — shots/…sticky/1920.png
## Words
- plain, full sentences — yes — the Sticky intro and the Which steps read clearly
- no noise — no, minor — Which links to itself (note 7)
- the owner's words used — yes — "orphan", "voids", "consistent height", "lead panel (proposed)"
