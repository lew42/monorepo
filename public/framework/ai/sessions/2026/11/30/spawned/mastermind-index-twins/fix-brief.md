# Fix: the vertical drift on the twins, and the twins page's takeaway

Budget: $8. Load the `minion` skill first. Repo: `C:/Code/lew42/design` (branch main; commit by exact path, push when done, never force). Framework edits, if a component is the cause: monorepo `public/framework/lew42/` on compliance/dev, commit by exact path, don't push the monorepo; `node public/framework/lew42/L42.test.mjs` must stay passing and Index 3 (/system/) must look unchanged.

The owner's ask: a Figma page and its web twin should look identical, so "why is there padding on the wrong container?" can be answered by comparing them. The review that sent you here: [review/report.md](review/report.md). Read it first.

## 1. The vertical drift (the main job)

The web sections are taller than Figma, and the gap grows the further down a section you go. That is extra space on some container, not different content.

| Section | Figma node | Figma height | Web height |
|---|---|---|---|
| Index 2 Media | 82:3789 | 1558 | 2326 (+768) |
| Index 2 Layout | 82:1916 | 3743 | 4040 (+297) |
| Index 1 500 preview | 31:887 | 1537 | 1760 (+223) |

The numbers come from `public/system/twins/twins.json`; the diff images are in `public/system/twins/shots/`.

For each of these sections:

1. Find which container adds the height. Measure the web side: read the DOM rects at 1920 with a headless Playwright script in the temp folder. Measure the Figma side from the cached data in `public/system/figma/` and `figma-map.json`.
   - **Figma budget:** at most 10 Figma MCP calls in total, read-only. Never switch Figma pages.
2. Fix it, at the cause:
   - If one section's data is wrong, fix its page data in `tools/index1-page.mjs` or `tools/index2-page.mjs`.
   - If a component is wrong (padding or gap on the wrong element, an image box with the wrong height), fix it in `public/framework/lew42/`. If the fix would change Index 3, add an opt-in prop instead.
   - Never add page-only CSS.
3. Then check the other Index 2 sections the report says drift (it says 6 of 9) with the same measurement. Fix what is the same cause.

Goal: each fixed section's web height is within about 3% of Figma's.

## 2. The "#000000" fills (note, check only)

`twins.json` reports some fills as web `#000000` that the plain page shot does not show as black.

- Find whether the twin-check harness causes it (`tools/twin-check.mjs` forces `--l42-z:1` and a tall viewport) or whether it is a real colour bug.
- If the harness causes it, fix the harness so it reads the colour the way a normal render does.

## 3. /system/twins/ shows its one takeaway

`public/system/twins/page.jsonl` is written by `tools/twin-check.mjs`.

- The top card should say how many sections are close (under 5%), how many are in between, and how many are off (over 15%).
- The sections should be listed worst first.
- A reader opening the page cold should see at once which sections still differ.

## Then

- Rerun the twin check.
- Reshoot `node tools/system-shots.mjs index-1` and `index-2`, and look at the 1920 light shots.
- Commit and push the design repo. Commit the framework changes on compliance/dev.
- Write your outcome to your task log: before and after heights per section, the commits, and anything left with its reason.
- Never kill the dev server. Never drive the owner's tabs. Never `git stash`. Don't write the owner's name anywhere.
