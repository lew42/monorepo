Budget: $25 (Fal spend: at most 40¢ in total, the extra backdrop test at most 20¢ of that).

# Cutouts page: finish it (Lew42 v3, Figma)

Load the `minion` skill first, then the `figma:figma-use` skill before your first `use_figma` call. Parent: `mastermind-finish-cutouts-scale`. Card: `/framework/ai/2026/11/30/finish-the-cutouts-and-scale-pages-in-fi/` (the owner's raw words are in the parent's prompt; this brief carries them all).

## Where things are
- Figma file Lew42 v3 `JYGQX0WaBO4HcGMZTkL2rx`. Cutouts page `235:504`, root `236:94`. Columns 1–2 hold 16 finished cutouts. Column 3 "Edge tests" `236:176`: the first 2 method rows are filled; the 4 "on texture" rows `236:206`, `236:217`, `236:228`, `236:239` are empty stage frames.
- Design repo `C:\Code\lew42\design` (already pulled). Read first: `handoff/2026-11-30/README.md`, `handoff/2026-11-30/briefs/figma-rules-BRIEF.md`, `handoff/2026-11-30/briefs/TRAPS.md` (the Cutouts and upload_assets traps at the bottom matter most), `handoff/2026-11-30/cutouts/results.json` (every endpoint, request id, cost and source URL), `docs/fal/workflow.md`.
- Images: `handoff/2026-11-30/cutouts/edge/` (busy-texture.png; per subject dog, flowers, wine, man: `-gray-bria-decontam`, `-green-chroma`, `-green-birefnet`). The 16 originals and cutouts are on fal URLs in results.json (`generate.url`, `birefnet.url`, `bria.url`).

## Figma rules (all of them hold)
- Use the direct `mcp__figma__*` tools (load with ToolSearch: create_session, use_figma, get_screenshot, upload_assets, get_metadata). Do not claim the file in Servex: other agents (icons-photo3d, sofia-props, scenes-fix) write other pages of it right now. Touch only page `235:504`.
- **Never switch pages** (`setCurrentPageAsync` drags the owner's view): `const p = await figma.getNodeByIdAsync("235:504"); await p.loadAsync();`.
- One auto-layout root per page, no Sections. Bind tokens (`section-fill`, `card-fill`, `panel-border`, `pad`, `gap`, `text-gap`, `size/*`) and the file's text styles (h1…small).
- Figma allows about 10 calls a minute and 200 a day for the whole account, shared with the other agents: batch work into few large scripts; aim under 50 Figma calls in total.
- Images in: a temporary tray of rectangles, `upload_assets` with `nodeIds`, then `curl -X POST -H "Content-Type: image/png" --data-binary @file "<url>"` per file; each answer gives an `imageHash`. Delete the tray after.
- Screenshot everything you build (`get_screenshot`, then curl the URL to a file in your session folder and Read it); use maxDimension near 1:1 crops to judge edges. Look at each image.
- Non-destructive: anything you replace goes to the Archive page, never deleted. A script that throws is rolled back.

## Deliverables (numbered; each is ticked only with its proof)
1. **The 4 texture rows filled.** In each, `busy-texture.png` is the stage fill (behind), the cutout on top, at the same size and placement as the filled rows above. Rows: gray + BiRefNet (reuse row 1's imageHash) · gray + Bria (`*-gray-bria-decontam.png`) · green + chroma key (`*-green-chroma.png`) · green + BiRefNet (`*-green-birefnet.png`).
2. **Method labels not truncated** (they cut off mid-word now) and **the model name on every tile** of the page, columns 1–2 included.
3. **A findings line per row**, from your own zoomed-in look plus the owner's verdict below.
4. **The owner's verdict, recorded** in the findings lines and in `docs/fal/workflow.md`:
   - Bria RMBG 3.0 is the only method that keeps the wine glass transparent without pulling green in.
   - Both green-screen methods carry green over, worst around hair: don't use green screens.
   - Default now: gray backdrop + Bria RMBG 3.0. BiRefNet v2 is the fallback.
   - A cutout on a plain background can't show whether transparency works; that's why the texture rows exist.
   - Gray + Bria is a starting point, not the only setup. Its weak spots: a light gray halo in the man's hair, a fainter one on the dog; bright glass edges where gray bleeds into the wine glass.
5. **One more backdrop test (≤20¢):** regenerate the man and the wine glass on a mid or dark neutral backdrop (same prompts from results.json with the backdrop words changed; GPT 2.5 low, ~1¢ each), cut out with Bria (`bria/rmbg-3`, 1.8¢), compare the halos against gray + Bria on the texture. Add them as a row (or tiles) with a findings line, and say in workflow.md which backdrop wins.
6. **The upscale rule in `docs/fal/workflow.md`:** upscalers like SeedVR drop transparency. Upscale the original photo on its backdrop FIRST, then cut out at the big size. Fallback: upscale colour and alpha mask separately and recombine; edges get softer that way.
7. **Two defects fixed:**
   - Ramen: a hole right under the chopsticks that shouldn't be there.
   - Latte: through the cup handle the background should show on the right side of the saucer, but the left edge of the saucer must be solid; it looks transparent now.
   Fix by redoing the cutout with Bria, or by hand-patching the mask in Python (PIL, numpy and scipy are installed). Replace the tile image in Figma (old one to the Archive page) and say which fix you used.
8. **A cutout check, built and run on all 16** (name and home decided: `assets/cutouts/check.py` in the design repo; the 16 final cutouts as `assets/cutouts/<key>.png`, its output in `assets/cutouts/check/`). It composites every cutout on bright magenta and on a checkerboard (saved images), and flags (a) transparent islands inside the subject (holes: alpha-low regions not connected to the outside), (b) solid areas that should be open (enclosed regions whose colour matches the backdrop gray, like inside a handle). Prints one line per subject with counts and the largest region's size and position, writes `check/report.json`. It must catch the ramen and latte defects on the old files (prove it), and pass the fixed ones. This answers the owner's question "can AI catch these errors on its own"; say in one line how well it did (hits, misses, false alarms you checked by eye).
9. **A "How these were made" section at the top of the page** (text in card fills, pad token, the file's text styles):
   - Pipeline: generate on a gray backdrop → background removal → the check (item 8).
   - Each model tried: name, endpoint, cost, good at / bad at. Bria RMBG 3.0 (`bria/rmbg-3`, the winner, the only one that handled glass), BiRefNet v2 (`fal-ai/birefnet/v2`, fallback), GPT Image 2.5 (the generator), any other tested (chroma key, native transparent background). Why no green screen (spill).
   - SAM 3: NOT used for these; it splits an image into named parts (hair, shirt).
10. **Docs:** `docs/fal/workflow.md` updated (items 4–6, the check in 8); a short `assets/cutouts/README.md` (what the folder is, how to run check.py). Commit in the design repo by exact path (other agents commit there too; never `git add .`, never push, never stash).

## Report back (to your parent, one screen, in your session folder as `report.md`)
Node ids made or changed, the screenshots you checked (paths), what you fixed, the check's output table, Fal spent, anything left open. Log progress as `log` lines in your own `session.jsonl`. Never kill or restart a dev server; never drive the owner's browser tabs.
