# Layout slices catalogue + design-doc additions

Asked by the owner (relayed by voice-rkct, 2026-12-12):

1. A **layout catalogue page** (a demo next to Masonry, linked from the ux/layouts index) showing many ways to slice the space at **1920 and 3440**, and how each collapses at **1000 and 400**. Units: single (~500), double (~1000), quad (~2000).
2. Show: **4 singles, 2 doubles, double+single+single in all three orders** (double first, middle, last), **thirds, a quad hero, a quad holding doubles or singles, asymmetric small/big/small**.
3. Add to masonry-and-bento.md: (a) **arbitrary sections default to Masonry** (the universal layout for any number and size of cards); CSS grids are preset or planned layouts, not a bucket for random items (dense flow still leaves holes with unequal heights). (b) The **element checklist** for humans and agents: background or none (none is the default)? padding (only with a background)? gap? which layout (flex / grid preset / masonry)? which surface or card type? and a **draft decision guide** from it. (c) **The quad is 4 units** and can only be sliced as 4×1, 2×2, 2+1+1 (3 orders) or a single quad item; **1920 full width can hold 3-4 singles or 2 doubles**, so show those rather than just the auto column count.
4. Use the **simple column-stack approach and framework tokens**. Check with screenshots at 400/1000/1920/3440; commit, merge, push.

Built: `ux/Masonry/Slice.js` + `Slice.css` + `Slice.test.mjs` (a preset row of unit-width column stacks that wraps), `ux/Masonry/slices/page.js` (the catalogue, live widths on every card), the doc sections in `styles/layouts/masonry/doc/masonry-and-bento.md`, and index lines in `ux/readme.md`, `styles/layouts/readme.md` and `ux/Masonry/readme.md`.
