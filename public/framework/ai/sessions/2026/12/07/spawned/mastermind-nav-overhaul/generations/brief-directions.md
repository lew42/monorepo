# Brief: two more layout directions for the generations browser (web, design.localhost)

Budget: $10. Model Sonnet, effort high. Parent: mastermind-nav-overhaul (the owner of `/results/`; docs/process/pages.md).
Card: `/framework/ai/2026/12/07/a-browser-for-ai-image-generations-in-fi/`. Load the `minion` skill first. Repo: `C:/Code/lew42/design`. Read `README.md`, `docs/process/pages.md` (§2 has the data model) and `docs/ui-kit/LAYOUT-LAW.md` first.

## What exists (direction A, the baseline; don't break it)

- A project is `public/results/<project>/data.json` (`{project, title, cover, summary, picks, updated, batches: [{id, title, cols, prompt, gens: [...]}]}`).
- `public/parts/Artboard.js` draws the project page: a summary line with batch chips and picks, then one frame per batch (ID pill, image, one data line). Each card links to its generation page, and ⛶ opens `public/parts/Lightbox.js` at 100%.
- `public/parts/Generation.js` draws a generation page (`/results/<project>/<id>/`): the large image on the left, the data on the right, prev/next and up. The pages are written by `node tools/artboard-pages.mjs <project>`.
- Live: http://design.localhost/results/shoulder-mouse/, http://design.localhost/results/exospine/, http://design.localhost/results/shoulder-mouse/sm3-16/

## Build (identify, rank, do)

Add **two alternative directions** for the batch/project view and the generation view. They sit behind a small view switch on the project page (`A · Artboard`, `B · …`, `C · …`; default A; remembered per page in localStorage like `public/app.js` `page_width()`; also `?view=b` in the URL so a link can show it). Suggested, and you may improve or replace them:

- **B · Grid + detail panel:** a dense grid on the left. Clicking a card opens its full data (everything `Generation.js` shows) in a right-hand panel without leaving the page, and ←/→ step through the batch. Below 1000 px the panel becomes a sheet. Best for comparing many images quickly.
- **C · Compare / filmstrip:** one batch at a time, large, with a filmstrip of its generations and the shared prompt once. You can pin 2–4 images side by side at the same size to compare (e.g. the same prompt on five models). Best for "which model won".

Rank the three (A, B, C) in one line each on the page itself, a small "Directions" note above the switch. Say which you recommend and why. The owner judges; your rank is a guess, and the note says so.

Rules:
- Reuse the `data.json` and the existing parts; build B and C as new parts (`public/parts/ArtboardPanel.js`, `public/parts/ArtboardCompare.js` or better names) that `Artboard.js` hands off to. Do not change the data model or `tools/`.
- Tokens and L42 nodes only. Every card is clickable. The images of the first batch start in the first screen at 1920×880 and 3440×1240 (Law 9). Nothing cropped that matters: use the image's real ratio.
- Small edits to `Artboard.js` (the switch and hand-off) are fine. Keep direction A pixel-identical.
- Update the doc your change makes stale (`docs/process/pages.md` §2 gets one line naming the directions) in the same commit.

## Check and deliver

- `node ../monorepo/public/framework/lew42/lint/lint.mjs <url> --widths 500,1000,1920,3440`: P0 = 0 for each direction on `/results/shoulder-mouse/` and on one generation page.
- Viewport shots at 1920 and 3440 of each direction (`node tools/viewshots.mjs <out dir> <url>…`). Read them yourself, and save them under `shots/` beside this brief.
- Commit by exact path on `main` in the design repo (it is the working branch there), with no unrelated files: other agents add batches to `public/results/*/data.json` and `assets/` while you work, so never commit those.
- Report to your parent in 5 lines: the URLs (`?view=b`, `?view=c`), your ranking, what you could not do, and the shot paths.

Never: kill or restart the dev server, drive the owner's tabs, `git stash`, edit `public/app.js`, or touch `public/results/*/data.json`.
