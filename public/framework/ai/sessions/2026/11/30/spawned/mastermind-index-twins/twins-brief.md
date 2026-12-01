# Brief: the twin check, /system/twins/

Budget: $12. Load the `minion` skill first, then `page`. Card: `public/framework/ai/sessions/2026/11/30/cards/figma-index-and-index-2-on-the-web-plus/`. Parent: mastermind-index-twins.

## The ask (the owner, Dec 1)

"Once I see a page in Figma and then in the browser and they're identical, it's like, oh okay, this works. Syncing Figma and web helps whenever we ask: why is there padding on the wrong container? Was this approved in Figma?"

Build a check that puts every twinned section's Figma screenshot beside its web screenshot at the same width, gives a simple difference score, and lists what differs.

## What exists

- Design repo `C:/Code/lew42/design` (`git pull --ff-only` first). Site: http://design.localhost/system/ (Servex serves it; never start or kill a server).
- `public/system/figma-map.json`: each page's `path` and `sections` (web section id → Figma node). Today: `/system/` (Index 3, 9 sections, built), `/system/index-1/` and `/system/index-2/` (being built right now by another minion; their sections appear as it lands them).
- `public/system/figma/<node>.png`: the cached Figma shot of each section at true size, 1920 wide (`41-500.png` = node `41:500`); `<node>.tree.txt`: its layer tree with exact boxes, pad, gap and fill variable (format in that folder's `readme.md`). **You have no Figma budget: use only these files.**
- The web pages draw each section as a frame of the L42 Board (`monorepo public/framework/lew42/L42Board.js`): frames at true 1920 layout, the whole board zoomed with CSS `zoom` on the columns element; each frame's label has an "Open in Figma" link whose href ends `node-id=<node with ->`. Find a section's frame by that link. To shoot it at true size, set the zoom to 1 in your Playwright script (don't edit L42Board; if you need a hook in it, say so in a log line and the parent adds it).
- `tools/system-shots.mjs`: how we already drive headless Chromium (monorepo `Server/Browser.mjs`). Playwright is installed globally; Python 3 with PIL is installed. No new npm dependency.

## Build

1. **`tools/twin-check.mjs`** (`node tools/twin-check.mjs [page path] [section]`): for every section in figma-map.json with a cached Figma png, shoot the web frame at 1920 (light), and compare.
   - **Score**: the share of pixels that differ (per-channel difference over a threshold you pick and state), over the union of both heights (missing height counts as different). 0% = identical. Also save a diff image (the web shot with differing pixels in red).
   - **What differs**, as a short list of plain sentences with px numbers: height (Figma 1286, web 1310); the boxes: find the filled rectangles (cards, panels, buttons) in both images (flat-colour regions, or use the tree's boxes for Figma and the DOM's boxes for the web) and match them, then report the gaps: "card 2: padding 42 in Figma, 48 on the web", "gap between columns 60 vs 64", "fill: Figma #f5f5f5, web #ffffff", "missing on the web: the purple outline", "text 'Today' 6px lower". Five to ten lines at most per section, biggest first.
   - Writes `public/system/twins/twins.json` (one row per section: page, section, node, title, figma png, web png, diff png, score, differences, at) and the pngs into `public/system/twins/shots/`.
2. **The page `/system/twins/`**: one row per section, grouped by page (Index 3, Index, Index 2): the title with its score, the Figma shot and the web shot side by side at the same width, the diff on demand, the list of differences, Open in Figma, and a link to the web section. Sorted worst first inside each page. A one-line header says when it was last run and the command to rerun it. Build it with the L42 components (`/framework/lew42/`, readme first) the way `/system/cutouts/` or `/system/parity/` are built (read `tools/parity-page.mjs`); if you need a component prop that is missing, log it for the parent rather than writing page-only CSS.
3. Check it yourself: run it on `/system/` (Index 3) now; look at three of the results and say in a log line whether the score and the list match what your eyes see in the two pictures. A check that says "identical" on two different pictures, or flags everything on two identical ones, is the bug to fix first: first prove it on a pair you know (a section against itself must score 0%).
4. Add the page to `public/system/page.jsonl`'s site links if there is a list of pages, and to figma-map.json (`/system/twins/`, status `live`).

## Rules

Never kill or restart the dev server, never drive the owner's tabs, never `git stash`. You own `tools/twin-check.mjs` and `public/system/twins/**` only; don't edit `public/framework/lew42/` or the other pages. Commit by exact path in the design repo and push. Shots of the twins page at 1440 and 1920, look at them. Report one screen: the URL, the score per Index 3 section, and the three checks you made by eye.
