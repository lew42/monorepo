# One gap, and % padding on grid cells

![Design home at 1920 after: the card wall's gap is 24px, was 48px](shots/gap-design-home-1920-after.png)

## 1. One gap: `--l42-gap: var(--gap)`

- **What:** the kit's gap is now an alias of the framework's `--gap`, as pad already was.
- **Why this formula:** 1,127 uses against 14, tuned to sit under `--flow`, scales with `--size`. The kit's formula in `--gap` would double every gap on the site.
- **Measured** on 8 pages (blog, `/framework/ux/`, `ux/Masonry`, masonry layouts, `/framework/`, design home, `/system/`, `/layout/padding/`) at 400, 1920 and 3440:
  - Lint: identical, finding by finding.
  - Kit gaps: 48 → 24px at 1920, 60 → 43px at 3440, 16 → 14px at 400. Nothing else moved.
- Shots: [1920 before](shots/gap-design-home-1920-before.png) · [3440 before](shots/gap-design-home-3440-before.png) · [3440 after](shots/gap-design-home-3440-after.png) · [/system/ 400 before](shots/gap-design-system-400-before.png) · [after](shots/gap-design-system-400-after.png)

## 2. Grid cells pad by `%`

- **What:** `.grid > * { --pad: calc(clamp(1rem, 4%, 4rem) * var(--size)) }`. A cell pads 4% of its own width, like every other box.
- **Measured:** all 113 pages that use `.grid`, before and after. About 3,470 cells each:
  - 1 changed at 400, 68 at 1920, 78 at 3440. None overflowed.
  - Mostly fixes: narrow cards that got 64px padding from the window now get 16px.
- **Lint** on the 19 pages that changed:
  - 56 P0 overflow findings gone.
  - No new P0.
  - One new P1 (`voids`, paging navigation, 1920). The blank space there shrank (147 → 120px), but the grid got shorter, so lint's ratio crossed 25%. Logged on [lint's improvements](/framework/lew42/lint/).
- **`--pad-card` stays.** As an alias of `--pad`, cards outside grids doubled (32 → 64px).
- Shots: [paging nav before](shots/pad-paging-nav-1920-before.png) · [after](shots/pad-paging-nav-1920-after.png)

## Docs

[sizing.md](/framework/styles/doc/sizing.md) · [grid-notes.md](/framework/styles/doc/grid-notes.md) · [l42-tokens.md](/framework/styles/doc/l42-tokens.md) · [decisions.md](/framework/styles/doc/decisions.md). Review: [review.md](review.md), diff in `review/`.
