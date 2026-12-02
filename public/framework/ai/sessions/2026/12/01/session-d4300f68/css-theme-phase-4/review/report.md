verdict: fix
1. [fix] Brief ask: `--gap` and `--flow` should read the kit's scale (requirements Do/ask, plan row 4). They do not (report "What I did not do"). The reasoning is sound, but it is an unmet ask and needs its own task or the mastermind's explicit accept, not a silent skip.
2. [fix] `/results/css-theme/` on the design site: P0 10 at 1920 in both modes, never A/B'd against HEAD (report, "Design site re-lint"). The brief says "P0 must not rise anywhere", so for this page that is unproven; the pattern (overflow, 3-4px) cannot be ruled out as caused by the new `--prime-ink`/`--ink` code spans.
3. [fix] Docs still stale after this diff: `styles/doc/theme.md` lines 66, 83, 112, 119 describe `theme-lew42` as a live theme; `styles/layers/site/page.js:25` says "the site wears `theme-lew42`". The report admits about 30 such files and fixes two. These two are in the reading chain (theme and site layer readers), so they are [fix]; the rest should be indexed as one follow-up task, not just a bullet in the report.
4. [fix] The brief's Do-6 asks for a `seen:` line per page judged; `report.md` has none (it gives P0 counts for 13 pages but says what was looked at only for `/framework/`, `/` and the font check). Before/after shots exist for 4 pages (framework, core/Page, library, root) against the "about 20" planned.
5. [fix] `report.md` is stale against the diff: its table says `--surface` reads `--l42-card-fill`, but framework.css now uses `light-dark(var(--l42-card-fill…), color-mix(in srgb, #fff 5%, var(--base)))`, with dark deliberately NOT reading the kit (translucent `--l42-darken` made cards vanish). The report never mentions this exception, so a fresh agent would believe `--surface` is fully bridged.
6. [fix] Index gap in the task folder: `fix/` and `final-lint/` (lint json output) and `shots/final/` are not named in `report.md` or any readme here; a fresh agent cannot tell what they are without opening them.
7. [note] Fold-in 1 (muted at 60%, AA check in light and dark) is not done: `--l42-muted` is about 55% black. Blocked by the generated token block, which is a fair reason; but `--subtle` could be overridden in framework.css, and no AA ratios are given for light and dark. Flagged for Figma in the report, so a note.
8. [note] Visual (a): nothing plainly broken in the shots (no crops, overflow or tiny cards). At 1920 and 3440 the Core card group has voids (Router/App short beside tall Page, 3440 dark grey gaps under Section/Router); `before-framework-1920.png` shows the same, so it predates this change and is not masonry. Rule (b) reviewer note, not this task.
9. [note] The dark-neutral cards (View, Page, Sidebar…) changed from near-black (`#222`) to a warm brown (`shots/final/v-framework-1920-light.png`). It is the expected one-time colour shift, but the owner should confirm they like it; I cannot judge it from the diff.

## Requirements
- Widths given: the four-width sheet for the three theme pages (400, 1200, 1920, 3440) plus the hand-taken before/after and final 1920/3440 light/dark pairs.
- 1 old names point at the kit (`--ink`, `--subtle`, `--surface`, `--line`, `--wash`, `--prime`, `--dark`) — yes — diff framework.css; `--wash` reads `--l42-darken` (no `--l42-base`), and `--surface` dark deviates (finding 5)
- 1b `--pad`, `--gap`, `--flow` read the kit's scale — no — `--pad` did already; `--gap`/`--flow` not changed (finding 1)
- 2 old theme deleted, `lew42(this)` dropped from `app.js` — yes — diff deletes `layers/theme/lew42/` and rewrites `app.js`; Montserrat and Material Icons loads kept
- 3 fold-in: muted 60% — no — ~55%, deferred to Figma (finding 7)
- 4 fold-in: `--pad-card` — yes — one declaration, a real different formula, none to fold; said so in the report
- 5 fold-in: lint fixture to `os.tmpdir()` — yes — diff L42Lint.test.mjs
- 6 fold-in: `--l42-link` 4.08:1 noted for Figma — yes — report "Fold-in items"
- 7 `past-work.md`, `plan.md` — yes — both present, 73 and 56 lines
- 8 docs in the same commits (`decisions.md`, framework.css/theme readme) — partly — `decisions.md` and two readmes done; `theme.md` and site `page.js` still stale (finding 3)
- 9 report with the `seen:` lines and before → after lint — partly — lint totals present, no `seen:` lines (finding 4)
- Class change with live instances page — n/a — no class added or changed
- Task folder continuable alone — partly — `fix/`, `final-lint/` unindexed (finding 6)
## Page structure
- /framework/ title says what it is, one H1 — yes — shots/final/v-framework-1920-light.png, top band
- theme page — yes — shots/127-0-0-1-56482-framework-styles-layers-theme/sheet.png: title "theme", intro card, Tokens section
## Navigation
- techniques: a sidebar tree, an app rail on small widths, a docs "on this page" rail, a chat drawer
- sidebar reads at 1920 — yes — shots/final/v-framework-1920-light.png, left; light fill (before: also light)
- tab_rows — yes — layout.json tab_rows 0 (theme), 1 (guide), 0 (studies)
## Layout
- no overflow — yes — layout.json overflow_x false at 400 for every page
- 1920 compact, one root container — yes — shots/final/v-framework-1920-light.png
- no voids — no — Core card group voids at 1920 and 3440 (finding 8), pre-existing; sheet.png theme page `empty 67%` at 1920, 74% at 3440 (doc page, text-led)
## Sizing
- widest line — no at 3440 — layout.json theme page widest_text 1507px at 3440 (sheet.png caption); 756px at 1920 is fine. Pre-existing doc-well width, not this diff.
## Wrapping
- title wraps — yes, better — before-framework-1920.png wraps to two lines; after is one line (shots/final/v-framework-1920-light.png)
- nothing wraps that should not — yes — tab_rows ≤ 1 at all widths
## Spacing and padding
- band padding — yes — shots/final/v-framework-1920-light.png, bands unchanged vs before; `left_stack` totals 16 at all widths
## Colour and contrast
- text AA — measured: report claims P0 0 for contrast after the sidebar, Page.css and prime-ink fixes — yes (not re-measured by me)
- `--prime-ink` as text — yes — 4.91:1 per diff comment
- dark cards visible on the page — yes — shots/final/v-framework-3440-dark.png: cards one step lighter than the floor, edge visible
- `.ui-avatar.accent` white on prime 2.59:1 — no — pre-existing, listed in the report's "Left open"
- light-mode `--l42-link` 4.08:1 — no — logged for Figma
## Flow
- reading order top to bottom, headings before groups — yes — shots/final/v-framework-1920-light.png: AI, Research, Core
## Words
- diff comments and docs say what and why in plain sentences — yes — framework.css bridge comment, decisions.md entry
- report one screen — no — about 175 lines, far over; also leans on jargon ("bridge", "belt-and-braces"). Trim to one screen with the long reasoning moved to `plan.md` or a doc.
