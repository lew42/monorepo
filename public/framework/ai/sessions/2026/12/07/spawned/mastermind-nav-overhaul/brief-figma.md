# Brief: the Navigation page in Lew42 v3 (Figma)

Budget: $20. Model Opus, effort high. Parent: mastermind-nav-overhaul.

Load the `minion` skill first, then the `figma-use` skill (mandatory before any `use_figma`), then `figma-generate-design`.

## What to build

A new page **"Navigation"** in Lew42 v3 (file `JYGQX0WaBO4HcGMZTkL2rx`), holding every variant in the shared spec: **`spec.md` beside this brief** (`public/framework/ai/sessions/2026/12/07/spawned/mastermind-nav-overhaul/spec.md` in the monorepo). Read it start to finish; its "Variants to show" list (9 items) is the acceptance test, each at 500, 1000 and 1920 wide. Its "Proposed site outline" is the real content of the site menu: use those topic and page names, not lorem ipsum. Its "Open questions" go on the page as a frame of question cards at the top.

## Read first (in this order)

1. design repo `docs/figma/figma.md` (page rules, rate limits, Plugin API traps) and `docs/ui-kit/lew42-v3.md` (the components: Nav Bar `305:93`, Sidebar `305:46`, Lists `183:5` Nav / `183:16` Tree, Panel `305:2`, Panel Header, Icon Button, Divider; tokens and text styles).
2. The file's AI page `34:260` (read it through `use_figma`, e.g. collect its text nodes) and follow it. Its source doc is monorepo `public/framework/ext/Figma/doc/start-here-v3.md`.
3. design repo `docs/ui-kit/LAYOUT-LAW.md` (the 15 laws hold in Figma too: text never touches an edge, wrapper vs card, tokens only).

## Rules

- Claim the file first: Servex `call({tool:"claim_topic", args:{thing:"figma:JYGQX0WaBO4HcGMZTkL2rx"}})` (check its schema with `call({tool:"list", args:{name:"claim_topic"}})`). `create_session` first and pass `sessionId` on every Figma call.
- One root auto-layout frame named `root` on the page (vertical, hug, no fill, padding 0, ~200 between sections). **Never Sections. Never position by x/y.** Side-by-side variants: a horizontal frame inside root, one column per variant.
- **Never touch the owner's hand-made nodes** on any other page; create only on the new page. If a page named "Navigation" already exists, stop and log it, do not overwrite.
- Never call `figma.setCurrentPageAsync`. Use `page.loadAsync()` and `getNodeByIdAsync`.
- Build from v3 instances (Nav Bar, Icon Button, List Nav/Tree, Panel, Divider…) and bind every colour to variables and every text to the file's text styles. Where a nav part is genuinely new (the title-menu header, the dropdown sheet), build it once as a component on this page (a small "Nav components" section first in root), then instance it in every variant.
- Frames at 500, 1000 and 1920 wide; height from content (a fixed phone/desktop "screen" frame is allowed for full-screen and sticky variants, Law 5's exception, with one child filling it).
- Batch: write data-driven loops, many layouts per `use_figma` call (see figma.md "Session and rate limits"). Reads (`get_screenshot`, `get_metadata`) are capped at ~200/day for everyone: prefer `node.screenshot()` inside `use_figma` to check your work.
- Label each variant row with a short heading (what it shows) and a one-line caption; label each column by width.

## Order

1. Nav components + the open-questions frame + the site outline frame (the proposed outline as a two-level list, five topics).
2. Variants 1–4 (closed, small, medium, full-screen scrolling).
3. Variants 5–9.
4. Screenshot every row at the widths built and read each image (LAYOUT-LAW Law 1: cropped text, voids, overflow, text on an edge first). Fix, then shoot again.

If `research.md` appears beside this brief (a Sonnet researcher is writing it), add one compact "Patterns" frame from it after step 3; skip if it is not there.

## Deliverable

The page, checked. Log progress as `log` lines in your own task log; when done, log the page node id, the root id, the row ids, and the paths of the screenshots you read (save them under this session folder's `shots/`). Commit the shots in the monorepo by exact path. Tell your parent in 3 lines: the node link, what is there, anything you could not do. Release the claim when done.

Never: kill or restart the dev server, drive the owner's browser tabs, `git stash`, touch design's `public/` or `public/app.js`.
