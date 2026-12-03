verdict: fix
1. [fix] 15 of the 23 pages this diff touched never render, so the rename on them can't be seen or linted. The shots show "Page Load Error" at every width: the 13 `edric/style/*` and `edric/framework/{app,view}` pages and `alex/styles/bem` fail with "Cannot read properties of undefined (reading 'el')", and `michael/branding` fails with "app.nav is not a function". The breakage was already there: the edits only change token strings inside `.style({...})`, and the pages export a plain object instead of a Page. But `report.md` says the touched pages were verified without mentioning it, and the brief warned that a page that never loaded reads as P0 0. Evidence: `layout.json` at 1920 shows empty 0.906–0.927 and items 4 on each; `shots/…-edric-style-colors/1920.png`. Name these pages in the report as unverified, and file the broken pages as a task.
2. [fix] A live reader was missed: `ux/Content/plan/plan.json:186` and `:420`. These are "after" snippets that `plan/page.js` runs live (`stage(kp.after, true)`), and they set `--card-edge: var(--prim)`, which is now undefined, so those two demo cards lose their accent edge. The census only grepped JS and CSS.
3. [fix] A second live reader was missed: `dev/Socket/Link.js:17` reads `var(--bg, #fff)`. The script's pattern didn't match the fallback form. The ring that used to resolve to `--dark` now silently paints `#fff`. Rename it to `--dark`, or decide that `#fff` is what was meant and say so.
4. [fix] Docs that teach the deleted tokens as live are now stale, and the brief asked for them in the same commits. The worst is `design/color/readme.md:7`, the colour rule agents load: it still says to use `--lighten-1/2/3`, `--darken-1/2/3`. Also stale:
   - The live colour study page, `styles/system/studies/color/page.js:41,56`, says "the six names are aliases … `--lighten-2` and `--paper-a16` paint the identical pixel". That is now false.
   - `styles/doc/architecture.md:9,31`, `styles/system/doc/rest.md:19`, `styles/system/studies/color/decisions.md:5-10`, `design/layout/doc/rules.md:280`, `ext/Figma/doc/v3-web-map.md:19`.
   - Comments in `framework.css:555,585-586`, `core/Page/card/card.css:36` and `ui/background/background.js:99,150`.
   - `core/Page/card/doc/system.md:29,42`. This file was edited in the diff, but these two lines still name `--darken-1` and `--bg`.
   - `core/Sidebar/doc/tokens.md:8`, `styles/doc/cascade.md:48`, `ui/doc/record.md:540`, `ui/tooltip/doc/architecture.md:29`.
   - The `edric/style/colors` page text: "`--bg`: a dark neutral".
5. [note] The step-1 decision checks out: `Server/figma-roundtrip.mjs:84` reads `tokens/tokens.css` for `--check`. One correction: the file the brief calls `ext/Figma/tokens.css` is really `ext/Figma/tokens/tokens.css`, and the `/framework/ext/Figma/tokens/` demo page and `doc/controls.md` also read it. The step-3 reason checks out too: `l42.css:56-57` gives `[data-mode]` only `color-scheme` and `color`.
6. [note] The scratch script and a second copy of the manifest are committed under `ai/sessions/2026/12/02/session-1abbe56c/scratch/`. That keeps the script reproducible, but it leaves two manifests. Say in the report which one is canonical.
7. [note] Deleting the 30-line lighten/darken comment in `framework.css` also deleted the "when to say a direction rather than `--fill-aNN`" guidance. The `.bg-lighten` comment still points to the colour lab for it, but the lab's text (finding 4) still describes the old names. Carry that guidance into the doc fix.

Widths given: 400, 1200, 1920 and 3440 for all 23 pages.

## Requirements
- 1 "ext/Figma/tokens.css: 0 readers. Delete it" — n/a (correctly left) — the premise is false: `figma-roundtrip.mjs:84` reads it; the report says why
- 2 "alias ladders … each reader renamed … then delete the definition" — no — definitions deleted and about 180 readers renamed by a script with a manifest, but 3 live readers were missed (`plan.json` ×2, `Link.js`) and about 20 doc lines are stale
- 3 ".bg-* grounds become data-mode … if no clean equivalent, say so" — yes — left, with a verified reason (`l42.css:56-57`)
- 4 "themes.css twin, paper.css and terminal.css" — partly — twin already gone (verified, `imagine/` absent); the guide themes are left with a reason. Acceptable under "stop at the budget", but no reader count is given
- 5 "kit/framework pairs … list the pair and its reader count" — yes — the report lists card, cols, table and code with counts; list rows are not counted
- 6 "duplicate-rule lint check" — no — not reached; the report says so
- "Done when: lint on every page whose files you touched" — no — 15 touched pages are error pages (finding 1); the report lints only 7 pages
- "Done when: design site 12 pages P0 0" — yes — report table
- "Docs in the same commits" — no — finding 4
- Class instances page — n/a

## Page structure
- page 1 (title says what it is) — yes on the 8 pages that render (`…-framework-ui-background/1920.png`: "Background"); no on 15 error pages (finding 1)
- Rest of the section — n/a — no page structure changed (token-only diff)

## Navigation
- techniques — sidebar, tabs (ui/avatar, ui/background) — unchanged by the diff
- tabs fit one row — yes — `tab_rows 1` (ui/avatar, ui/background, 1920)

## Layout
- One root container, no voids — yes on rendering pages; the error pages are a void (empty 0.91–0.93 at 1920), already there before this diff

## Sizing
- Cards sized by content, nothing tiny — yes — `…-card-grounds/1920.png`: the four ground swatches are legible and match the token labels (`var(--shade-a08)`, `var(--dark)`)

## Wrapping
- No unintended wraps — yes — `wraps` 2–3 per page, the same chrome on every page

## Spacing and padding
- Padding unchanged — yes — the diff changes no padding; `…-overlay/1920.png` and `…-background/1920.png` bands look as before

## Colour and contrast
- Renamed tokens paint the same value — yes, for the renamed ones (aliases were `var()` equal); no for the 3 missed readers (findings 2, 3)
- Dark grounds keep light ink — yes — `…-card-grounds/1920.png` Dark swatch, white text on `--dark`

## Flow
- n/a — no content order changed

## Words
- Words match what is now true — no — finding 4 (the colour readme and the colour study page describe deleted tokens)
- Report readable at a glance, one screen — no — it runs about 2 screens, and it reports P1 drift as "flakiness" without a rerun; acceptable as a note
- Could a fresh agent continue from the folder alone — mostly — `requirements.md`, `report.md`, the manifest and the script link are there; missing: the list of unverified error pages and the missed readers
