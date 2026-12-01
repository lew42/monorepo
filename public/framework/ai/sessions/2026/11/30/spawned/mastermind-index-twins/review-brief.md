# Review: Figma Index / Index 2 web twins + the twin check

Budget: $3. Load the `review` skill first. You are a fresh reviewer; you never saw how this was built.

## The owner's ask (paraphrased from the relayed dictation, 2026-12-01)

"Once I see a page in Figma and then in the browser and they're identical, it's like, oh okay, this works. Syncing Figma and web helps whenever we ask: why is there padding on the wrong container? Was this approved in Figma?"

The mastermind turned that into:
1. Web twins of Figma pages Index (0:1) and Index 2 (82:1914), file `JYGQX0WaBO4HcGMZTkL2rx`, at design.localhost/system/index-1/ and /system/index-2/. Same sections, order, titles. Each 1920 section is an L42 Board frame (zoomed, never reflowed) with an Open in Figma link. Built only from L42 components (monorepo `public/framework/lew42/`); missing pieces added to the component, never page-only CSS. Both pages in `figma-map.json`.
2. A twin check at design.localhost/system/twins/: Figma shot beside web shot at the same width, a difference score and a list of what differs. Figma shots cached in the design repo `public/system/figma/`.

## What to look at

- Design repo `C:/Code/lew42/design` (branch main). Commits: 0d878be, a5d9f1b, 0d49615, ac0ef5f, 1e4e21b, 106724d, 7a0669d, e8638b3, 44ea5ec, 9f70222, 8baf24d, 0b1d3cf, 19cbac0. Page data: `tools/index1-page.mjs`, `tools/index2-page.mjs`; twin check: `tools/twin-check.mjs`, `tools/twin-structure.mjs`, `public/system/twins/`.
- Shots already taken (read them, don't retake): `public/system/shots/index-1-*.png`, `index-2-*.png` (1440/1920/3440, light/dark); twin pairs in `public/system/twins/shots/` (`*-figma.png`, `*-web.png`, `*-diff.png`).
- Monorepo framework commits on compliance/dev: 152454e5b5, 750671bc72, 216e5878b2, 875cb44fca, 6c000ab243, 4e9311e574, 52b33fb58d (`git show` them). Tests: `node public/framework/lew42/L42.test.mjs`.

## Questions (one answer each, with a shot path or a number as proof)

1. Does each twin page have every section of its Figma page, in the same order, with the same titles? (Compare `public/system/figma/` cached shots / figma-map.json with the pages.)
2. Pick the two worst-scoring Index 2 sections on /system/twins/ and the worst Index 1 section: is the remaining difference real layout (padding, gap, position on the wrong container) or content (different photos, text)? Name the biggest real one with numbers.
3. Is there any page-only CSS or inline style in the page data that should have been a component prop?
4. Do the framework commits keep Index 3 (/system/) unchanged? (Defaults kept, new looks opt-in.)
5. Does /system/twins/ make its one takeaway obvious to someone opening it cold?

## Output

Write `review/report.md` in this folder: first line `verdict: pass` or `verdict: fix`, then numbered findings `N. [fix] …` / `N. [note] …`, one screen. Never edit the design repo or the framework; never kill the dev server; never drive the owner's tabs; never `git stash`.
