# Fresh review: the CSS and theme proposal

Budget: $3. Load the `review` skill. READ-ONLY: change nothing except files in this folder.

**The product:** http://design.localhost/results/css-theme/ (source: C:/Code/lew42/design/public/results/css-theme/page.jsonl, demo.js).
**The original request** (owner, relayed by voice-app): investigate and propose only, no CSS changes. Inventory every CSS source and token system (framework.css, the old lew42 theme at styles/layers/theme/lew42/, the new kit at public/framework/lew42/, the design repo); theme independent of App; colour modes (mode class on any element vs light-dark(), a third "primary" mode, how a child resets); surfaces (fixed #F5F5F5 fill vs a ~5% darken overlay, nesting and contrast); page root (0 padding, full-width sections are a hard requirement, sections own padding and mode, grey page with cards directly on it); the app shell's scroll model (.pages scrolls, not the document); "consolidate" vs "clean rebuild" with honest costs; a migration plan that keeps the l42-lint P0 gate and the /system/ pages passing.
**The evidence:** ../inv-framework/inventory.md and ../inv-kit/inventory.md.

Answer, in `review.md` here, one screen:
1. Does it answer all of the request? Name anything missing.
2. Spot-check five factual claims against the code (file:line), e.g. the 11 overridden names, `.pages` overflow at Page.css:58, the design app.js calling lew42(this), the `--line` 242-file count, the muted contrast numbers. Say right/wrong for each.
3. The weakest decision: which one would you push back on, and why (one paragraph)?
4. Can the owner understand level 1 (the first text block) in 30 seconds?
Never kill or restart the dev server, never drive the owner's tabs, never stash. Reply to your parent in 3 lines.
