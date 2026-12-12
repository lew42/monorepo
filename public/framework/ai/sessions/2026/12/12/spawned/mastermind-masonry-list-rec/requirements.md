# Masonry as a View over any List — the build

Asked by the owner (relayed by voice-rkct, 2026-12-12), after approving [the recommendation](/framework/styles/layouts/masonry/doc/masonry-list.md):

1. A Masonry **View over any List** (vanilla JS, the framework's View class; not a List subclass).
2. **Plain columns, no transforms or absolute positioning** (the owner's change of direction): N column divs in a row; each column a block stack (flex column with the `--gap` token).
3. JS **appends each item into the currently shortest column, in list order**, so top-ranked items stay near the top.
4. **Streaming:** new items just append to the shortest column.
5. When the **column count changes on resize**, or items are **removed or reordered**, redistribute by **moving the existing DOM nodes** (no re-creating).
6. The whole wall **scrolls as one block**.
7. **Column count** = how many columns fit at a target width, min/max range about 300px to 750px, aim ~500px. **No double-wide spans** for now.
8. **Migrate** the existing masonry users if it is a safe replacement; otherwise keep both and note it.
9. A **demo page**, checked with screenshots and lint at 400, 1920 and 3440; commit, merge into compliance/dev, push.

What was built: `public/framework/ux/Masonry/` (Masonry.js, Lanes.js + Lanes.test.mjs, Masonry.css, page.js, readme.md). Migrated: the Packed demo (`pack()` and `.packed` removed). Not migrated: `L42Cols`' `masonry: true` (design-site card groups; biggest-first order and per-column size containers; moving it would change card order on those pages).
