Budget: $20. Load the `minion` skill first, then `figma:figma-use` (mandatory before any `use_figma` call).

# Hi-res Icons page (Lew42 v3, `JYGQX0WaBO4HcGMZTkL2rx`)

Card: `/framework/ai/2026/11/30/figma-hi-res-icons-photo-3d-pages/`. Parent: mastermind-icons-photo3d. Log progress as `log` lines in your own `session.jsonl`.

## Read first (all extracted from the design repo's latest commit into a scratch dir)
`H=C:/Users/mike/AppData/Local/Temp/icons-photo3d/handoff/2026-11-30`
- `$H/briefs/cutout-lab-BRIEF.md` — the owner's idea ("Mike's idea" + "Background test" bullets). Paths like `/home/claude/...` there are the dead cloud machine; ignore them.
- `$H/briefs/figma-rules-BRIEF.md` — Figma rules (text styles, variables `section-fill`/`card-fill`, never switch pages, screenshot everything).
- `$H/briefs/TRAPS.md` — traps; the image-upload recipe is near the end.
Do NOT read from `C:/Code/lew42/design` (its working tree is one commit behind); use `$H`.

## Inputs
- `$H/icons/cut/<subject>-L<n>.png` — 18 RGBA cutouts, 1024², subjects castle, dragon, house, island, knight, tree; L1 simplest (low-poly), L2 stylized, L3 most detailed.
- `$H/icons/sq/` has only 4 of the 18 square crops. Make the rest yourself (alpha bbox, pad to a square with ~4% margin, transparent) into your scratch folder, matching the 4 that exist; use the square crops for the size ladder so 24 px means the subject, not empty margin.
- `$H/icons/prompts.json` — `icons[]` (id, subject, level, prompt) and `bg[]` (32 rows: id `bg-<subject>-<backdrop>-<model>`, backdrop ∈ gray / green / plain (model picks the colour) / contrast, model ∈ gpt / flux). Check every file name maps to an id; report any that don't.
- `$H/icons/bg/raw/` (RGB, as generated) and `$H/icons/bg/cut/` (BiRefNet v2). `$H/icons/crops/` has a few earlier zoom crops. No chroma-key versions exist: make one per green raw locally in Python (numpy/PIL: key on green dominance, soft edge), so green shows BiRefNet vs chroma key.

## Build
1. New page "Hi-res Icons", placed right after the page named "Cutouts" (`235:504`): `figma.createPage()`, then `figma.root.insertChild(indexOfCutouts + 1, page)`. Never `setCurrentPageAsync`; build with `getNodeByIdAsync` + `page.loadAsync()`.
2. Standard layout: one auto-layout `Root` frame, a horizontal row of 3 columns, each a vertical stack of 1920-wide sections (padding 80, gap 60–80, fill bound to `section-fill`), the whole thing about 2:1. Each section holds white `card-fill` cards; each card has an H1 (file text style `h1`) and one line of explanation (`body`).
3. **Size ladder**: one card per subject (6). Rows L1, L2, L3; in each row the square crop shown at 24, 64, 300 and ~1000 px, on one baseline, labelled with the size. The 24 and 64 px must really be 24 and 64 px frames on the canvas. Order the subjects so the page reads well; add one short card stating the idea: the smallest meaningful detail decides how small an image can go.
4. **Background test**: per subject, a row: gray / green / plain / contrast, for each model, raw above cut; for green add the chroma-key cut. Then a zoomed edge crop card (crop the same edge region, e.g. a horn or roof tip, from each cut at 4× with nearest-neighbour, composited on a dark and a light swatch, saved as PNG). Show cutouts on a stage colour that differs from the subject (TRAPS: deep teal #4F7478 or slate #7E8FA3), not on white.
5. **Conclusions card**, short (3–5 lines): (a) did asking for green change the subject itself (compare gray vs green per subject: colour cast, green spill, shape/style drift — look at the images, and measure: mean hue/saturation of the subject pixels inside the alpha, gray vs green); (b) which gives cleaner edges (look at the zooms; measure the width of the semi-transparent edge ring and the green/gray tint inside it). State the answer, then the numbers.
6. Images: image fills at full resolution, scaleMode FIT (nothing cropped). Upload via `upload_assets` with `nodeIds` of placeholder rectangles, then `curl -X POST -H "Content-Type: image/png" --data-binary @file "<url>"`; identical bytes reuse the hash. 18 + 18 + 32 + 32 + 8 + crops is many uploads: batch nodeIds per `upload_assets` call, and mind Figma's rate limit (about 10 calls a minute shared by every agent).
7. Screenshot every card with `get_screenshot` (curl the URL, `Read` the file) and look: clipped images, overflow, wrong sizes, empty fills (a fill drawn right after createImage can show blank in plugin screenshots; `get_screenshot` is the truth). Fix and re-shoot.

## Rules
- Figma: call `create_session` with the file key first and reuse its sessionId. If the `mcp__figma__*` tools are missing, use Servex `call({tool:"figma", ...})`: its guard locks the whole file while another agent holds a page claim; pass force only for your own page. Other agents are editing other pages of this file right now: touch only your page.
- Non-destructive: nothing on other pages changes.
- Never kill or restart the dev server, never drive the owner's tabs, never `git stash`. Scratch goes in your session folder's scratch or Temp, not the repo root. Commit only your own session folder's records, by path.

## Deliverable
Your last message (one screen): page id, Root id, each card's node id, the screenshot files you checked, the two answers of the background test with their numbers, anything left open.
