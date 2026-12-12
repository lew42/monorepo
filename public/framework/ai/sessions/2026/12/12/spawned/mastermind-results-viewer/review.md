verdict: fix
1. [fix] Part 2 (the layout audit) is not delivered: `docs/ui-kit/layout-audit.md` does not exist, `audit-shots/` is empty, there are no `layout audit:` commits, and `minion-layout-audit` was still running when this review started (its scratch file `tools/scratch-probe2.mjs` sits untracked in the design repo). Either wait for it and review it as well, or say in requirements.md that Part 2 is still open.
2. [fix] At ≤700px the rail's cards are not the 7rem the CSS asks for. `.gx-rail-list > *` (specificity 0,1,0) inside the media query loses to the earlier `.gx-tree-side .preview-card { flex: none; }` (0,2,0) at `public/parts/Generation.js` (the `.gx-tree-side .preview-card` rule), so a plain card is laid out at its own full width. In shots/results-shoulder-mouse-sm-03-400-after.png, bottom band, one rail card fills the column (orange "current" top edge), so the rail pushes the image out of the first screen. Raise the selector, e.g. `.gx-tree-side .gx-rail-list > *`.
3. [note] `via` lasts only one level. `go(p, "back")` clears it, so after drilling A → B → C, pressing ↑ twice goes to B's *first* parent, not to A, whenever B has several refs (Generation.js `go()`: `else if (dir !== "swap") via = null`). It is also not in the URL, so a reload loses it.
4. [note] The zoom chip reads "`200% · fit`" (Generation.js `chip.textContent = \`${z.pct}% · fit\``). It is a click target meaning "back to fit", but the wording reads as if it is at fit now. "200% · back to fit" or "200% ⤺" would say what it does.
5. [note] Every draw makes a new `ResizeObserver` in `zoom_pan` (ZoomPan.js:86), and it is never disconnected. The old figures stay observed after they are removed. Return a `destroy()` and call it before the next draw.
6. [note] Requirement 3 is half done. `.gx-main` and the tree moved to `--pad`/`--gap`, but `.gx-left`/`.gx-right` still pad with `--l42-pad` and gap with `--l42-size-1` (Generation.js, the "every panel pads by --l42-pad" rule), so one file mixes both token families.
7. [note] On a narrow screen (`.gx-main { height: auto }`, the page scrolls), a wheel or trackpad scroll over the image zooms instead of scrolling the page, because ZoomPan's wheel handler always calls `preventDefault`.
8. [note] `public/parts/` has no readme, so the new `ZoomPan.js` is documented only by its own header and one line in `docs/fal/generations.md`.

Widths given: 400, 1920, 3440 (the author's own before/after shots in `shots/`; no layout.json, so nothing is measured). Reviewed the final `-after.png` set, written 05:17.

## Requirements
- 1 "Drill-down rail … the rail becomes that group's children; breadcrumb; crumb or Escape goes up" — yes — shots/…pv4-11-1920-after.png: the rail "↑ PV4-08 (10)" left of the image, with "63 ▸" and "9 ▸" drill badges; batches-level-1920.png shows the batch crumb's level; interact.mjs covers drill, Esc and the batches level
- 2 "Strict full-height, zero page scroll, fit never upscaled, dbl-click/1 toggles, wheel/pinch around cursor, drag pans" — yes — `.gx-main` is a single row with `minmax(0,1fr)`; `.gx-frame` width is `min(…, --gx-nw)`; ZoomPan.js does all the gestures; 3440 shot: the 1024px image is shown at 100%, not upscaled
- 3 "Extend the classes, don't fork; framework tokens; ux/Masonry where it fits" — partly — Generation.js extended in place and ZoomPan is a small helper, but the tokens are mixed (finding 6); Masonry n/a
- Part 2 layout audit — no — finding 1
- "Before/after shots at 400/1920/3440 and lint" — yes for Part 1 — shots/ has the full set; the session log says lint P0 0 at 400/1920/3440 in light and dark
- "Commit and push" — yes — 5240825 on main, nothing ahead of origin
- Class with live instances — n/a (no new class; ZoomPan is a function)
## Page structure
- page 1 — yes — pv4-11-1920-after.png: the header crumb and the title name the image
## Navigation
- page 13 — techniques: a breadcrumb, a drill-down rail, a variants strip, three shell panels
- breadcrumb shows the path — yes — 1920 top band
- current item marked in the rail — yes — orange outline on PV4-11, 1920 middle band
- way up always visible — yes — "↑" in the rail head, 1920 and 3440
## Layout
- the image is the largest thing on screen — yes at 1920/3440; no at 400 (finding 2)
- the columns fit their content — yes — rail about 155px, variants about 155px at 1920
## Sizing
- the image fits and is never upscaled — yes — sm-03-3440-after.png shows it at its natural 1024px (about 595 display px × 1.72)
- the side panels' padding follows the cell — yes — 1920 before: 64px; after: about 16px (container-type on the shell cells)
## Wrapping
- crumbs and the head on one row — yes at 1920/3440; at 400 the crumb collapses to "…", fine
## Spacing and padding
- panel padding consistent — yes — 1920 after, left and right panels
- space wasted — note — sm-03-3440-after.png: a wide empty gap between the rail and the image, because the image is capped at its natural size. This is what the requirement asks for
## Colour and contrast
- the current card and the badges are legible — yes — the "63 ▸" chip is readable on the image, 1920
## Flow
- variant click → drill, Esc → up — yes — interact.mjs log (session.jsonl)
## Words
- labels match the model — yes — "Children" became "Variants" in the column and in the Vary text; the Generation.js header comment and docs/fal/generations.md:42 describe the new centre
- stale docs — none found; docs/fal/generations.md is the only doc that described the right panel's siblings, and it is updated
