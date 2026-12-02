verdict: fix
1. [fix] Dark mode: the cards lose their edges. In after-framework-1920-dark.png the cards (AI, 2026, View, Page, Sidebar…) are nearly the same near-black as the page, and their border and shadow are gone, where before-framework-1920-dark.png has a clearly lighter card with a border. `--surface` now reads the translucent `--l42-darken`. The page is not broken, since text is legible and nothing is cropped, but cards are hard to see. Fix the card fill or border in dark; it is a visible regression.
2. [fix] Brief ask 1 not met: muted text is not 60% black (report: `--l42-muted` is ~54.9%), and no AA numbers are given for light and dark. Deferred to Figma because l42.css's token block is generated; that is a reasonable block, but the result is "not done" (requirements 1, report "Fold-in items").
3. [fix] Brief ask: `--gap` and `--flow` should read the kit's scale. They do not (report "What I did not do"). Reasoned, but it is an unmet ask; needs the mastermind's explicit accept or its own task.
4. [fix] Brief Do-6 asked for a `seen:` line per page judged. report.md has none. It gives P0 counts for ~13 pages but says which pairs were looked at only for `/framework/` and `/`. before/after shots exist for only 4 pages (framework, core/Page, library, root) of the "about 20" planned.
5. [fix] `/results/css-theme/` on the design site: P0 10 at 1920, never A/B'd against HEAD (report says so). "P0 must not rise anywhere" is therefore unproven for that page.
6. [fix] Stale after this diff: `styles/doc/theme.md` lines 66, 83, 112, 119 still describe `theme-lew42` as live ("theme-lew42 now genuinely does"). Also `styles/layers/theme/guide/readme.md` and `guide/page.js`, `layers/site/page.js`, `elements/{code,text,forms}/page.js`, `stacks/stacks.css` still cite `.theme-lew42` / `layers/theme/lew42`. The report admits ~30 such files and fixes only two. The worst two (`doc/theme.md`, theme `guide/`) are in the reading chain and should be fixed.
7. [fix] Index gaps in the task folder: `fix/` holds 24 lint-output json files and a `fix/shots` folder that neither `report.md` nor any readme mentions. A fresh agent can continue from `plan.md`, `past-work.md` and `report.md`, but not tell what `fix/` is.
8. [note] Visible change at 1920 on `/framework/` (before vs after-framework-1920.png, top band): the H1 shrank from a two-line title (~48px) to one line (~32px), the section headings (AI, Research, Core) shrank the same way, and the drop shadows on cards are gone. The report says font-size is byte-identical on `.app` but does not mention the heading sizes or shadows. Confirm this is wanted.
9. [note] At 3440 the theme page's prose runs 1507px wide (`layout.json` widest_text 1507, shots/…layers-theme/3440.png) and `empty` is 0.74; `big_empty` demos at 1920 and 3440. There is no before to compare, so it is probably pre-existing and not caused by this change.
10. [note] At 400 the drawer rail buttons wrap to 3.2 lines (`layout.json` wraps `drawer-rail-ai`, `drawer-rail-menu`). Probably pre-existing.
11. [note] `--l42-link` at 4.08:1 is correctly logged for the Figma file. The report also notes that `.ui-avatar.accent` white-on-prime text is a pre-existing contrast failure.

## Requirements
- 1 "Old names point at kit tokens" — yes for seven colour names — report table; `--wash` maps to `--l42-darken` because `--l42-base` does not exist (sensible, stated)
- 1b `--pad`/`--gap`/`--flow` read the kit — no — `--pad` only; `--gap`/`--flow` deferred (finding 3)
- 1c Delete the old theme and drop `lew42(this)` — yes — diff: app.js and the deleted folder; Montserrat load kept
- F1 Muted at 60%, AA check — no (finding 2)
- F2 `--pad-card` — yes — one declaration, a real different formula, nothing to fold; stated
- F3 Lint fixture to os.tmpdir() — yes — `L42Lint.test.mjs` in the diff
- F4 `--l42-link` noted — yes — report
- Do 2 plan.md — yes
- Do 4 lint before/after, ~20 pages — partly — before→after only for `/framework/`; shots for 4 pages (finding 4)
- Do 5 docs — partly — decisions.md and rules.md done; theme.md stale (finding 6)
- Do 6 report with `seen:` lines — no (finding 4)
- Class added or changed? — no new class; n/a
## Page structure
- page 1 — n/a — a token and theme change; page structure not altered, except the theme page's own text
## Navigation
- identify — sidebar, right drawer tabs (AI/Debug/Docs/Settings/Files), toc on the theme page; unchanged
- the rest — n/a — layout.json tab_rows 0 at all widths
## Layout
- Anything plainly broken (cropped, voids, overflow)? — no — shots/after-framework-1920.png and 3440.png: sidebar, card walls and chat panel render intact; overflow_x false at 400/1200/1920/3440
- Roughly 2:1, compact at 1920? — no judgement — card wall unchanged in shape; the theme page has empty 0.667 at 1920 (layout.json), big_empty demo bands, probably pre-existing
- Masonry card groups, no voids — yes at 3440 on `/framework/`; the Core group shows a gap under Router/App (before and after alike)
## Sizing
- widest text — no at 3440 — widest_text 1507 on the theme page (finding 9); 756 at 1920 is fine
## Wrapping
- 3 — no — drawer-rail-ai/menu 3.2 lines at 400; `mode-btn` 1.7 and `drawer-menu` 1.8 at 1200 and up; `toc-link` 2 lines at 3440 (layout.json wraps)
## Spacing and padding
- `--pad` clamp, the `@layer site` padding trap — yes — the diff sets backgrounds only in `@layer site`; `--pad` unchanged
## Colour and contrast
- Old names resolve to kit values with fallbacks — yes — framework.css in the diff
- Contrast — mixed — `/framework/` P0 72 to 8, with the 8 shown pre-existing by A/B; `/results/css-theme/` P0 10 unverified (finding 5); muted below 60% (finding 2)
- Dark mode — yes — after-framework-1920-dark.png exists; `color-scheme: light dark` restored for auto
## Flow
- yes — shots/after-framework-1920.png: title, intro, then card groups top to bottom, as before
## Words
- Report words — yes — plain sentences, mostly clear; the table is helpful
- Stale wording — no — `styles/doc/theme.md` and the theme `guide/` still say `theme-lew42` (finding 6)
