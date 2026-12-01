# The owner's review of design.localhost (2026-12-01, relayed by voice-app)

Budget about $20 total, delegate, report with screenshots.

1. SCREENSHOT-FIRST REVIEW (most important; make it Layout Law #1). No UI work is accepted until the agent has actually LOOKED at screenshots, at least 1920 and 3440, plus 500/1000 where relevant. Review checklist:
   (a) Is anything plainly broken: cropped faces, voids, tiny cards, overflow?
   (b) Did it follow our rules: compact roughly 2:1 layouts at 1920, one root container, masonry, no voids?
   (c) Is this what the owner wants, and could it be better? If unsure, try one alternate and show both.
   Big problems first. Agents should not bicker over subtle details while missing big breakage. Wire this into LAYOUT-LAW, the reviewer brief and the close gate.
2. REDO THE HOME PAGE (design.localhost/). Screenshot it at 3440 first; it's badly broken: tiny cards, poor layout, far too much stuff. Rebuild it as a clear front door: short navigation to the main areas (System, Models, Sofia 3D, Twins, Status, Docs), one root masonry, compact. Keep the pictures at the bottom; the owner likes those. Site navigation in general is iffy, and this should fix most of it.
3. MASONRY. The framework already has styles/layouts/masonry/ (masonry.js plus a packed/ variant; L42Board uses it). Check that it's responsive and use it for card groups. The Components page Cards section is a broken grid with big voids, and voids are never OK: use masonry with balanced columns. Document how to configure it.
4. COMPONENTS PAGE. The Annalima card image cuts off her eyes and head; fix image framing (aspect / object-position; faces never cropped). Also propose a simple rule for what counts as a component: should Panel live on that page?
5. MODELS PAGE. Every cutout should be clickable, leading to a page for that model that shows it large (plus any other images of that model).
6. The link to /system/#meet-sofia doesn't land on its section. Fix it.
7. PARITY PAGE. It's very long, and the section titles are Figma node ids (e.g. 195:265). Lead with human names and make it scannable.
8. Low priority: Sofia's recoloured shirt mask is rough under her hair, at the collar and on her right chest, where a grey leftover shows through. Try one cheap programmatic fix (≤$1). If it's not clean, park the recolour pipeline and say so.

The owner likes the pages filling 3440, the three-column cards, and how close the twins are to Figma.
