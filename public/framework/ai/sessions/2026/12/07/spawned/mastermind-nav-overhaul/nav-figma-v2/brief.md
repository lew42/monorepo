# Brief: make the Figma Navigation page readable (content vs navigation)

Budget: $12. Load the `minion` skill, then the `figma:figma-use` and `figma:figma-generate-design` skills, before any `use_figma` call. The owner's words are in the card at `public/framework/ai/sessions/2026/12/08/cards/page-and-nav-map-app-mode-resizable-colu/`.

**File:** Lew42 v3, fileKey `JYGQX0WaBO4HcGMZTkL2rx`, page "Navigation" `315:2`, root frame `315:3`. Call `create_session` first and reuse its id. Never call `figma.setCurrentPageAsync` on any page other than 315:2.

## The problem

The owner looked the page over and couldn't tell what was CONTENT and what was NAVIGATION. Many screenshots look alike, with no clear difference between them.

## What to do

1. **Content becomes plain placeholders.** In every demo frame, replace the page content (body text, images, cards that stand for "the page") with plain blank white cards or clearly labelled grey placeholders ("page content"). Keep the navigation (header, breadcrumb, menus, dropdowns, side nav, pins) in full colour and detail, so the navigation is the only thing that draws the eye.
2. **Label every frame with its point.** Each demo frame gets a short label above it saying what it demonstrates and how it differs from its neighbour, e.g. "Sticky: the header stays when you scroll (vs. above: it scrolls away)". Where the difference is small, mark it on the frame itself with a callout.
3. **Most important first.** The page order should be:
   - "Start here" (333:18): the recommended navigation, already there. Keep it first and simplify it to the same content-as-placeholder rule.
   - A one-screen index of every row, with its question and the recommended answer.
   - The rows, most consequential first.

   Use the space above the fold well at each width. A row taller than one screen gets a one-line summary at its top.
4. **Cut the duplicates.** Where two frames show the same thing, keep one and give its label the difference. Don't delete anything the owner made by hand.

## Fences

- **Hand-made nodes:** the earlier builders' logs list what agents made. They are `../generations/` and `../brief-start-here.md` in this task folder, plus the session folders of minion-nav-start-here and the first nav builder (find them under `public/framework/ai/sessions/2026/12/07/spawned/`). Any node not in those logs, or whose name or style looks hand-made, is the owner's: leave it exactly as it is, in place.
- Work only inside root 315:3 on page 315:2.

## Proof

- Take a `get_screenshot` of the Start here frame and of two revised rows. Save them as PNGs in `shots/` in this folder.
- Log one line per changed row in your task.jsonl (frame id, what changed).
- Check: in each revised frame, can a stranger point at the navigation in 3 seconds? Say yes or no per row in the log.

Never drive the owner's tabs, never `git stash`, and never write the owner's name. End with one line: the node ids of Start here, the index, and the shots folder.
