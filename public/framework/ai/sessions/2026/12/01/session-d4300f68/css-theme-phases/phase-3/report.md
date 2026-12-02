# Phase 3: the page root pads nothing

**The design site now wears `.app.flush`: `.pages` and `.page` pad 0, every direct child of `.page` is a full-width section that pads itself by `--pad`, its content capped at 1600px, running text at 65ch.** The monorepo does not wear it (phase 6), and its pages are unchanged.

## What changed

- **`core/Page/Page.css`** (monorepo, `worktree/qf-1`), the `.app.flush` block:
  - Each section gets `grid-column: bleed`, `padding-inline: max(--pad, (100% - 1600px) / 2)` and `max-width: none`.
  - Prose (`p`, `blockquote`, unclassed lists) stops at 65ch, the `line-length` lint law's own number.
  - Prose that is a direct `.page` child (`/read/`) starts at the headings' left edge and reaches 65ch through its end padding.
  - The first section pads the top. The last real one pads the bottom, skipping the three dev chips.
  - `.page-content-rows` loses its 40em cap.
- **Design** (`task/css-phase-3`, commits `89a1117`, `22b21b6`, `7e87f09`):
  - `app.js` now builds `div.c("app flush", …)`.
  - `styles.css` drops the rules that only fought the 40em column: both `.page:has(.l42) > .page-content-list { grid-column: wide }` and `.page-content-list:has(.l42) { padding: 0 }`.
  - `.site-bar`'s `padding: 1rem 0 0` becomes `padding-block`. `.page-content-list` keeps only `background: none`.
- **`lew42/lint/`**, two false positives fixed, each with a fixture pair (core test 84/84). The brief told the helper "don't edit lint"; I made both edits as the mastermind, because each flagged something that is not a layout fault:
  - `bg-no-pad` ignores a side that a vertical scroller has scrolled text past. It had flagged `.app`'s bottom where lint's 16000px screenshot cut the page.
  - `fixed-width-text` ignores table cells. A cell's width is its column's share of the table, so it is always narrower than its row; this was 700 P1s on the full-width table.
- **Docs:** `styles/doc/sizing.md`, `styles/doc/decisions.md`, `core/Page/readme.md`, `lew42/lint/readme.md`.

## The five audit items (1920 unless noted)

| # | What | Before | After |
|---|---|---|---|
| 6 | Header row, `/results/css-theme/` | 640px; Files button at x 647 | 1920px row; Files button at x 1690 |
| 12 | Tokens table | 640px, five squeezed columns | 1600px |
| 16 | `/results/css-theme/` content | 640px column | 1600px band, prose 65ch |
| 7 | `/system/` nesting | one painted layer (fixed in phase 2) | one layer; cards 315 → 364px |
| 14 | `/read/` | a centred 40em column at x 384 | one left edge for headings and prose (x 160; x 920 at 3440) |

## Checks

- **Design lint**, 12 pages × 500/1000/1920/3440 × light/dark (96 runs):
  - Before: P0 16, P1 408.
  - After: **P0 0**, P1 260.
  - The after run is in `qf-1/public/framework/ai/local/lint-out/final5/`.
- **What the lint edits changed:** neither one hid a real P0.
  - Without the scroller fix, the after total would be P0 2: `.app`'s bottom on `/results/css-theme/` at 3440, light and dark, where the 16000px screenshot cut the page.
  - The table-cell fix touches only P1s.
  - The 16 before-P0s came from the old 40em layout, and none of them are from these two checks.
- **Pages judged by eye:** home, `/system/`, `/read/` and `/results/css-theme/` from viewport shots, below. The other eight (`/system/recipes/`, `/system/components/`, `/system/tokens/`, `/system/lint/`, `/layout/padding/`, `/models/`, `/three/`, `/results/sofia-concepts/`) were checked by lint only (P0 0); their full-page lint shots are in `final5/`.
- **New P1s, accepted:** on `/results/css-theme/`, 13 table cells now hold lines of 70–83 characters at 1920, and one `h4` holds 67. That is the cost of a full-width table over a squeezed one. Also, 25 `fixed-width-text` P1s on `/read/` at 1920: lint reads prose held to 65ch by padding as "narrow with no max-width".
- **Live after merge** (monorepo `ff1327ffa`, design `2988acf`): `.app` reads `app flush`, and the tokens table is 1600px. `/`, `/results/css-theme/` and `/read/` show P0 0 at 1920 and 3440, matching the branch.
- **Monorepo unchanged:** `/framework/`, `core/App/`, `core/Page/` and `library/` at 1000 and 1920.
  - P0 is equal on all eight, or lower (core/Page 11 → 10 and 19 → 18, from the scroller fix).
  - The only extra P1s are console 404s for local data files that exist only on the live site.
- **Kit core test:** `L42.test.mjs` passes 47/47 against qf-1.
- **Viewport shots** (1920×880 and 3440×1240, top and after one scroll) are in `shots/` (local only, since `.gitignore` excludes every `shots/` folder). `before-*` is the live site, the rest is this branch.

**seen:**
- `results_css-theme-1920-scroll.png`: the tokens table spans the band, and each cell's text sits on one or two lines.
- `results_css-theme-3440-top.png`: the title, the Files button and the prose share the x 920 edge, and the prose stops at 65ch.
- `home-3440-top.png`: six cards sit in the band, and nothing touches an edge.
- `system-1920-top.png`: white cards sit straight on grey, one layer deep.
- `before-read-1920-top.png` → `read-1920-top.png`: the centred column becomes a left-aligned one.

## Left, and why

- **3b, document scroll:** not done. No design page needs it ([scroll-census.md](scroll-census.md)). Phase 6 re-checks `.rail` and `.page-related` if the scroller ever changes.
- **Review notes 8 and 10, kept:**
  - The last-child selector repeats the three chip names. The simpler fix is to render the chips outside `.page`, which is a Page.class.js change for phase 6.
  - The two prose rules depend on their source order, and a comment says so.
- **On a 3440 screen, prose is a 65ch column at the band's left edge.** That is the reading measure working as intended. A page that wants wider text says `.wide`.
- **The task log is `session.jsonl`** in this folder, which is this system's task log; there is no separate `task.jsonl`.

**Cost:** the helper spent $16.95 (Sonnet, effort high) against a $15 cap. The overrun came from three rounds of the same `@layer site` padding bug and the `/read/` edge fix. My own review, lint fixes and shots come on top of that.
