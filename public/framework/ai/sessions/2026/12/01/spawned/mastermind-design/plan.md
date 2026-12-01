# Design: proposed plan (2026-12-01)

The owner's five asks, relayed by voice-app. These are planned only; nothing big is spent before the owner sees this. In priority order, each with what already exists, the gap and the cost.

## 1. Browser first, Figma sparingly (done, $0)
- Done: design `README.md` start step 3 now says to prototype in the browser, use Figma only when a Figma file is the deliverable, and batch. `docs/figma/figma.md` has the measured facts (the 200-a-day cap is reads only; one looped `use_figma` built 18 layouts).
- Filed: the Servex counter fix (`Servex/FigmaTool.js:218`, count only reads) in the servex inbox.

## 2. Locked layouts and padding rules (next; one Sonnet audit, about $5)
- Exists: design `docs/ui-kit/LAYOUT-LAW.md` has 13 laws. Law 1 says a painted box pads. Law 2 says a box is a wrapper or a card, never both, and forbids double padding. There are also 10 locked recipes at design.localhost/system/recipes/, all at P0 0. `l42-lint` runs 75 checks, and `close_task` refuses a new P0.
- Gap: builds still broke. One example: Index 2's masonry was a section inside a section, which doubled the padding (design 9f70222). The rules exist, but there is no single statement of which layer owns padding, and no check that every page is built from recipe and L42 parts.
- Proposal: a short **padding ownership** table at the top of LAYOUT-LAW:
  - the page root never pads
  - a section pads its band
  - a card pads itself
  - a layout or wrapper never pads, only gaps
  - a component owns its own inner padding, and its children are bare
  - a wrapper is needed only to group children for gap or columns
  A Sonnet minion would also replay the last month's layout-fix commits against `l42-lint`. Every break the linter misses gets a new check, which is cheaper than a new rule. The result is either proposed rules plus checks, or "already covered".

## 3. Cutout library (later; about $5 of Fal, capped)
- Exists: the pipeline is in `docs/fal/workflow.md`: mid-gray backdrop, Bria RMBG 3.0, then `assets/cutouts/check.py`. Also /system/cutouts/, true-scale people and props in `docs/avatars/pose-set.md`, and props in the prime colour.
- Gaps:
  - one browsable library page with tags
  - the tiny-to-hero size test (not found done; only true-scale beside a person was)
  - the ramp-shadow (wall and floor sweep) backdrop
  - hi-res icons in a cartoon or 3D-ish style
- First step: 6 subjects in 2 styles, shown at 48 px through hero size, on 3 colours with and without the ramp.

## 4. Smart recolour layers (later; about $3)
- Exists: Sofia's SAM 3.1 masks in `assets/avatars/sofia-outfits/` ($0.01 a piece), built as a Figma Color-blend layer.
- Gap: one script (cutout in, named part masks out) and a web demo using `mask-image` plus `mix-blend-mode: color`.

## 5. SVG research (later; about $3 plus $1 of Fal)
- Compare on the same 4 icons: Claude writing the SVG, Recraft vector, Ideogram (raster, then traced), vtracer or potrace tracing in code. Then against the raster cutouts at 24 px and 512 px.

**Now:** 1 is done; 2 starts if the owner agrees. 3 to 5 wait until he wants them (he asked to keep them lean).

## 6. Layout library (proposal, 2026-12-01; not built)
- Exists: **/system/recipes/** (ten known-good layouts, one `page.jsonl` line each, each with its own page at /system/recipes/<id>/, linted at 500/1000/1920/3440) and **/system/layouts/** (the seven Figma-vs-web screens with step counts: evidence of parity, not a library).
- Proposal: no third set. **/system/recipes/ becomes the layout library**, and design.localhost/layout/ is a short alias to it.
  - Each recipe page shows the 1920 render large, with its 1000 and 500 versions beside it: live, scaled iframes at fixed widths, not shots.
  - Each recipe page also shows a few configurations (card grid at 2/3/4 columns, with or without a rail, light/dark).
  - /system/layouts/ moves under Twins as parity evidence.
- Cost: about $4 (one Sonnet minion). It waits for mastermind-css-theme's system so it isn't redone.
