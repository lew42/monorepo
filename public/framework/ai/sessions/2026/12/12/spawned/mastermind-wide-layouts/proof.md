# Proof: before and after, lint

## Lint (l42-lint, light mode, P0 count; before = the live site on compliance/dev, after = worktree wide-layouts)

`node public/framework/lew42/lint/lint.mjs <url> --widths 400,1000,1920,3440 --modes light`, 2026-12-12.

| Page | 400 | 1000 | 1920 | 3440 |
|---|---|---|---|---|
| `/framework/ux/` before | 22 | 11 | 21 | 21 |
| `/framework/ux/` after | 19 | 8 | 15 | 15 |
| `/framework/ux/Masonry/` before | 2 | 1 | 8 | 8 |
| `/framework/ux/Masonry/` after | 2 | 1 | 8 | 8 |
| `/framework/ux/Masonry/slices/` before | 2 | 1 | 8 | 8 |
| `/framework/ux/Masonry/slices/` after | 2 | 1 | 8 | 8 |
| `/framework/ux/Masonry/wide/` (new) | 2 | 1 | 8 | 8 |

No page got worse. Every P0 left on the Masonry pages and the new catalogue is site chrome every page carries (the right drawer's chat panel overflowing by 14px, its session row, one sidebar icon's contrast); the catalogue's own P0s (a clipped fold label, borders read as painted boxes) were fixed before landing. `/framework/ux/`'s remaining P0s are inside the module previews (text-edge spans) and the same chrome.

## Shots (local, gitignored: `shots/before-after/`)

Each page at 400, 1000, 1920 and 3440, the last two with the right drawer open and closed (`-drawer`, `-nodrawer`):
- `ux-before-*.png`, `ux-after-*.png`: `/framework/ux/`. At 3440 before: the title and intro in a 40em column, about 80% of the first band empty, previews 14em wide below. After: the intro in a lead panel, previews in a 5-column Masonry beside it from the top, the long-form sections as four columns under it.
- `masonry-before-*.png`, `masonry-after-*.png`: `/framework/ux/Masonry/`. After: the description and buttons in a centred sticky panel left of the wall; Use and How it works side by side.
- `masonry-sticky-1920-after-streaming-37.png`: after 37 notes were streamed in, the panel still fills the screen's height at top 0 with the buttons in view, and the newest notes carry the arrival ring (measured: `.pages` scrolled 2750px, the panel at top 0, height 1080).
- `wide-*.png`: the catalogue page; `patterns/<screen>-<pattern>.png`: each pattern's frame at 3440, 1920 + drawer and 400.
