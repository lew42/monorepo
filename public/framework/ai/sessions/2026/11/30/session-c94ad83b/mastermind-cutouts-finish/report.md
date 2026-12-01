# Cutouts page: finished

Figma Lew42 v3, page **Cutouts** `235:504`, root `236:94`. Design repo commit `3950c9c`.

## What changed in Figma

| # | Deliverable | Where | Proof |
|---|---|---|---|
| 1 | Texture rows filled | `236:206`, `236:217`, `236:228`, `236:239` were already filled when I arrived; row `236:217` held plain Bria, now the `*-gray-bria-decontam` files | [edge-2.png](shots/edge-2.png) |
| 2 | Labels whole, model on every tile | method label layers renamed to their full text (they were cut at 30 characters); every tile in columns 1–2 reads "Subject · model"; every edge tile is now `Tile · <subject>` with a caption | [root-1.png](shots/root-1.png), [food-row.png](shots/food-row.png) |
| 3, 4 | A findings line per row, the owner's verdict in them | a `Findings` text under each of the 7 rows | [edge-2.png](shots/edge-2.png) |
| 5 | Backdrop test row | `275:78`: man and wine on light, mid and dark gray, Bria, on texture | [backdrop-row.png](shots/backdrop-row.png) |
| 7 | Latte and ramen fixed | `236:146`, `236:150` now Bria reruns; wine `236:154` now Bria + decontam (green-screen cutout retired, per the verdict) | [food-row.png](shots/food-row.png) |
| 9 | "How these were made" | `275:106`, top of column 1: pipeline, 6 model cards (`275:109`), backdrop, check, upscale | [how-1.png](shots/how-1.png), [model-cards.png](shots/model-cards.png) |

- The 7 replaced images are on the **Archive** page, frame `275:2` "Cutouts · replaced 2026-11-30".
- "Home" moved under column 2 to balance the columns (3596 / 3903 / 4388 px).
- 13 Figma calls in all. The upload tray is deleted.

**Fix used for the defects:** a rerun with Bria RMBG 3.0. It leaves the backdrop showing only above the saucer inside the latte handle, and the ramen has no hole. No hand-patching was needed.

## Backdrop test: mid gray wins

- **Light gray:** the glass goes milky (edge alpha about 0.75) and the hair keeps a light halo.
- **Mid gray (50%):** the glass stays clear (alpha about 0.5) and the hair blends on both light and dark texture.
- **Dark gray:** clear glass, but dark edges show on light backgrounds.
- **Caveat:** one run per backdrop, and each generation is a different man.

Crops: [hair-1to1.png](shots/hair-1to1.png), [backdrop-sheet.png](shots/backdrop-sheet.png); the Figma row: [backdrop-row.png](shots/backdrop-row.png).

## The cutout check (`assets/cutouts/check.py`)

| Files | Result |
|---|---|
| Old BiRefNet files | ramen **hole** 11505 px · latte **suspect** 4611 px (saucer in the handle) · wine **solid** 45774 px (gray baked into the glass) · flowers holes (daisy cut away; BiRefNet bouquet, never used) |
| 16 finals | latte and ramen pass; 2 flagged: flowers 7 holes (≤301 px) and monstera 2 holes (≤185 px), tiny gaps between stems, false alarms by eye |

- **Can AI catch these on its own?** Yes for these two: it caught both owner-found defects and passes their fixes, with 2 small false alarms.
- **Weak spot:** the latte saucer is the same gray as the backdrop (204 against 196). It can only come out as "suspect", which needs a look at the flags image.
- The output is in `assets/cutouts/check/` (`summary.txt`, `old-birefnet-files.txt`, `report.json`, `*-flags.png`).

## Docs

- `docs/fal/workflow.md` has a new "Cutouts" section: the verdict, mid gray wins, no green screen, upscale before cutting out, and the check.
- `assets/cutouts/README.md` is new, and `assets/README.md` indexes it.

## Fal spend

- 4 GPT Image 2.5 low generations and 6 Bria jobs, about 15¢ at list price. That is under the 40¢ cap; the backdrop test was about 11¢, under its 20¢ cap.
- Billed cost was not read: Servex `fal_usage` was not used in this session.
- **Mistake:** 2 Bria jobs went out with placeholder URLs. Both failed with 422 ("Could not load image") and should bill $0. Ids are in `assets/cutouts/fal-runs-2026-11-30.json`.

## Left open

- Billed Fal cost, to confirm with `fal_usage` against the request ids in `fal-runs-2026-11-30.json`.
- The finals still come from a light-gray backdrop. Regenerating all 16 on mid gray would follow the new rule; not done, because it was not asked.
