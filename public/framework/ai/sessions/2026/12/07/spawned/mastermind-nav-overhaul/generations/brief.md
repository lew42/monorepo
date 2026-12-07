# Brief: the Generations page in Lew42 v3 (Figma)

Budget: $20. Model Opus, effort high. Parent: mastermind-nav-overhaul.
Card (the owner's ask): `public/framework/ai/sessions/2026/12/07/cards/a-browser-for-ai-image-generations-in-fi/` (url `/framework/ai/2026/12/07/a-browser-for-ai-image-generations-in-fi/`).

Load the `minion` skill first, then `figma-use` (mandatory before any `use_figma`), then `figma-generate-design`.

## The ask (the owner, Dec 7, relayed by voice)

An AI-generation browser for the design site. A top-down path: **Projects** (Shoulder Mouse, Exospine, Owls) → **Batches** (one prompt run across models or parameters: Round 1, Round 2…) → one **Generation**.

- **Batch view:** a dense image grid; the shared prompt shown once; each card has a small ID pill above the image (e.g. `SM3-01`) and ONE compact line of primary data (model, setting, billed cost). Numbers visible at a glance, minimal text.
- **Generation view:** the large image and all primary data: model, endpoint, parameters (quality, strength, creativity…), cost, request id, prompt, reference images, the batch it came from. Prev/next, and up to the batch. Clicking the image opens a full-screen lightbox at 100% zoom (show that state).
- **Project view:** its batches as rows, the picks marked (label "Pick", never a person's name), and a project summary (batches, generations, total cost, top picks).
- **Cross-cutting views:** by model, by cost, all picks. At least one frame showing how they're reached (filters/tabs vs. separate pages).
- **Where it sits:** it is the **Results** topic of the site outline on the Navigation page (`315:146`). Show the header from the Navigation page (Title Header `315:114`, the `[logo] › title` breadcrumb, row 1c `326:4`) on each view, with what the title's page menu holds at project, batch and generation level (children + a way up, the rule decided there for Q3). Instance those components; don't rebuild them.

## Deliverable

A new page **"Generations"** in Lew42 v3 (`JYGQX0WaBO4HcGMZTkL2rx`). Same rules as the Navigation page: one root auto-layout frame, no Sections, no x/y, v3 instances, variables and text styles only, never `setCurrentPageAsync`, never touch hand-made nodes. If a "Generations" page already exists, stop and log it.

1. **Directions:** identify the best 2–3 layout directions (e.g. A: grid + side detail panel; B: grid → full page detail; C: filmstrip/compare), rank them, and build all of them side by side, each at **500, 1000 and 1920**, for the batch view and the generation view; the project view and lightbox in the top-ranked direction at the three widths (more if cheap). Mark the top one "Recommended" and write one line per direction on why it ranks where it does.
2. **Real content:** use the real Shoulder Mouse and Exospine generations: data in design `public/results/shoulder-mouse/page.jsonl` and `public/results/exospine/page.jsonl` (ids, titles, cost, picks); images are served at `http://design.localhost/assets/...` (the `src` in those files). Models and parameters: design `docs/fal/image-models.md`. Getting images into Figma: design `docs/figma/figma.md` "Getting images in" (upload_assets; reuse by hash). Where a field isn't in the data (request id, endpoint), use a plausible placeholder and mark it as such in a caption.
3. **A names band** at the top: Project, Batch, Generation, Pick, and the data fields a card shows vs. the detail view shows.
4. **Check:** `node.screenshot()` of each row inside the same script, read every image (LAYOUT-LAW: cropped text, voids, overflow, text on an edge). Save shots under `shots/` beside this brief.

Read first: design `docs/figma/figma.md` (rules, the **batch rule**: queue edits, one script per flush, flush before you stop), `docs/ui-kit/lew42-v3.md`, `docs/ui-kit/LAYOUT-LAW.md`, and look at the Navigation page (`315:2`) for the structure to copy (bands, row headings, captions, width labels).

Claim the file first (`call({tool:"claim_topic", args:{thing:"figma:JYGQX0WaBO4HcGMZTkL2rx"}})`), release it when done. `create_session` first and pass `sessionId` on every Figma call.

Decide, don't ask: every open choice is identify, rank, build the top (or the top 2–3 side by side). Log decisions as `decision` lines in your task log.

Report to your parent in 5 lines: the node link, the directions and which is recommended, anything you couldn't do. Log the page id, root id, row ids and shot paths.

Never: kill or restart the dev server, drive the owner's tabs, `git stash`, touch design's `public/` (another agent, minion-artboard-layout, is building the web version there now).
