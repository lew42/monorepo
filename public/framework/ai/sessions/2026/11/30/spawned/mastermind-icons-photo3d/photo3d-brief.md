Budget: $20. Load the `minion` skill first, then `figma:figma-use` (mandatory before any `use_figma` call).

# Photo → 3D page `242:2` (Lew42 v3, `JYGQX0WaBO4HcGMZTkL2rx`)

Card: `/framework/ai/2026/11/30/figma-hi-res-icons-photo-3d-pages/`. Parent: mastermind-icons-photo3d. Log progress as `log` lines in your own `session.jsonl`.

## Read first (extracted from the design repo's latest commit into a scratch dir)
`H=C:/Users/mike/AppData/Local/Temp/icons-photo3d/handoff/2026-11-30`, `D=C:/Users/mike/AppData/Local/Temp/icons-photo3d/docs`
- `$H/briefs/figma-rules-BRIEF.md` — Figma rules (text styles, variables `section-fill`/`card-fill`, never switch pages, screenshot everything). `/home/claude/...` paths there are the dead cloud machine; ignore them.
- `$H/briefs/TRAPS.md` — traps; the image-upload recipe is near the end.
Do NOT read from `C:/Code/lew42/design` (its working tree is one commit behind); use the scratch copies.

## Source
- `$H/photo3d/index.html` — the explainer web page to rebuild in Figma (h1 "Photo → 3D model → render, and back"; sections: In one minute, The loop (with step sections), The parts library, Garments that already have a 3D model, Scenes and planes, Who has done what, The hard parts, A practical system for our avatars, Our test: Sofia in Blender, Fal jobs and costs, Sources). `$H/photo3d/sources.md` has the links.
- `$H/photo3d/img/` — its images (photo, seg, depth, planes, body, body-clay, sam3d-objects, hunyuan-*, compare, wipe-*, ill-*, axes, eyes) and Sofia's presenter poses `sofia-S1.png` … `sofia-S6.png`.
- `$H/photo3d/scripts/` — the cloud agent's earlier build attempts (`build_a.js`, `build_b.js`, `build_full.py`, `cards.json`, `spec.py`, `libmin.js`). Reuse their card list and text if they fit; they never finished.
- Newer result: `$D/avatars/img/sofia-mpfb.png` and `$D/blender/character-system.md`.

## Build
1. The page exists: `242:2`, root `242:3` with 3 empty columns. Fill them; keep that root (don't make a second one). Never `setCurrentPageAsync`; use `getNodeByIdAsync` + `page.loadAsync()`.
2. Standard layout: one auto-layout root, a horizontal row of 3 columns of 1920-wide sections (padding 80, gap 60–80, fill bound to `section-fill`), about 2:1 overall. White `card-fill` cards, each with an H1 (file text style `h1`) and one line of explanation (`body`), then its picture(s). Follow the flow: photo → segmentation → depth/planes → 3D (SAM 3D Body, Hunyuan) → render-and-compare, and back. Keep the web page's text short on the cards; the owner reads pictures first.
3. Sofia presents: put one of her S1–S6 poses on about every third card, modest size (roughly 300–450 px tall), placed at the card's edge pointing at or looking toward the content (mirror a pose with a negative scale if she faces the wrong way). Use each pose at least once.
4. Last card, "Where this went next": `sofia-mpfb.png` with two or three lines from `character-system.md` (what MPFB Sofia is).
5. Images: image fills at full resolution, scaleMode FIT (nothing cropped). Upload via `upload_assets` with `nodeIds` of placeholder rectangles, then `curl -X POST -H "Content-Type: image/png" --data-binary @file "<url>"` (use `image/jpeg` for .jpg). Batch nodeIds per call; Figma's rate limit is about 10 calls a minute shared by every agent.
6. Screenshot every card with `get_screenshot` (curl the URL, `Read` the file) and look: clipped images or text, overflow, voids, Sofia covering content. Fix and re-shoot.

## Rules
- Figma: call `create_session` with the file key first and reuse its sessionId. If the `mcp__figma__*` tools are missing, use Servex `call({tool:"figma", ...})`: its guard locks the whole file while another agent holds a page claim; pass force only for your own page. Other agents are editing other pages of this file right now (another worker of mine is building a new "Hi-res Icons" page): touch only `242:2`.
- Non-destructive.
- Never kill or restart the dev server, never drive the owner's tabs, never `git stash`. Scratch goes in Temp, not the repo. Commit only your own session folder's records, by path.

## Deliverable
Your last message (one screen): root id, each card's node id and title, the screenshot files you checked, anything left open.
