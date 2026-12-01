# Brief: the Textures page in Lew42 v3

Budget: $6. Load the `minion` skill first, then the `figma:figma-use` skill (mandatory before any `use_figma`).

## The job (Mike, voice, Nov 30, 2026)

Mike wants one reusable texture kit instead of a backdrop baked behind every avatar. The textures are made and committed. Your job is the Figma page that shows them. The full ask is in this folder's `session.jsonl` line 1 (my brief); you own only step 4.

Make a new page **"Textures"** in Lew42 v3 (`JYGQX0WaBO4HcGMZTkL2rx`), placed in the page list right after **Avatars**.

## The files (already made; read, don't regenerate)

`C:\Code\lew42\design\assets\textures\` (its `README.md` says what each is):

- `tile/t-*.png` — 16 repeating 1024×1024 tiles. `results.json` → each item's `seam.worst` (seam score: 1.0 = no seam) and `post`.
- `overlay/o-*.png` — 7 non-repeating PNGs with transparency (1024² or 1536×1024).
- Upload tiles as JPEG quality 92 (convert in your scratchpad, not in the repo: a script there, `python file.py` is allowed, `python -` heredocs are blocked); overlays stay PNG (they need alpha).

## The page

Read first: `C:\Code\lew42\design\docs\figma\figma.md` (page rules, getting images in, traps) and `public/framework/ext/Figma/doc/start-here-v3.md` (the 13 rules). Then look at the **Avatars** page's structure with `get_metadata` (read only; never edit it) and copy its layout: one auto-layout `root`, 3 columns of 1920-wide sections, white card-fill cards on light gray, about 2:1 overall. Text through the file's text styles, colours through its variables.

Sections, in this order:

1. **Repeating tiles** — one card per tile (16): the tile at 1:1-ish (say 320×320), and beside or under it a large area (at least 640×400) filled with the same image in **TILE** mode at two scales (`scalingFactor` about 0.25 and 0.5), so the wrap seams repeat many times and can be checked by eye. Label: name, seam score from `results.json` (`seam.worst`, say "seam 1.02"), one line on use.
2. **Overlays** — one card per overlay (7), each shown twice: on light (Colors `light`) and on dark (Colors `dark`).
3. **In use** — a texture behind a **Sofia** instance (component set `222:229`, on the Avatars page; place an instance, never move or edit the master) and behind a short text block (h3 + body), in **light and dark**. Suggested pairs: `t-paper` and `t-concrete-dark` behind Sofia; `t-linen` + `o-grunge` overlay and `t-canvas-dark` behind text. Your call; keep it subtle.

Images: upload each file once (`upload_assets` with `nodeIds`, POST raw bytes, see figma.md "Getting images in"), then reuse its `imageHash` for every other fill. Image fills for tiles: `{type:'IMAGE', imageHash, scaleMode:'TILE', scalingFactor}`.

## Rules that bite

- **Never switch Figma pages** (`setCurrentPageAsync` is forbidden; use `page.loadAsync()` and `getNodeByIdAsync`).
- Figma goes through Servex: `call({tool:"figma", args:{tool:"use_figma", args:{fileKey, ...}}})`, `create_session` first. The file is likely claimed by other agents working on other pages: you may pass `force: true` **only for writes to your own Textures page** (creating it included). Never touch any other page.
- Never delete or move anything that isn't yours. No Sections.
- About 10 Figma calls a minute shared by every agent; batch edits into a few large `use_figma` scripts.
- Screenshot **every card** you build (`node.screenshot()` in `use_figma`, or `get_screenshot`) and look at each image: seams, clipping, empty gaps, text. Fix what you see.
- Never kill or restart the dev server, never drive the owner's browser tabs, never `git stash`.

## Deliverable

- The page id and node id of `root`; a screenshot of the whole page and of each section saved under this folder as `shots/*.png`.
- Log progress as `log` lines in this folder's `session.jsonl` (`node .claude/hooks/append.mjs <file> <lines.json>` or the Servex `log` tool with `path`). End with one line: page id, cards built, anything left wrong.
- If a skill misled you, one line in that skill's `improvements.md`.
