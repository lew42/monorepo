# Handoff: layout system and marketplace posts (2026-12-12, incognito voice session voice-rkct)

The chat this came from is gone. This file is the record. Every agent below finished, merged and pushed.

## What was made

| Thing | Where |
|---|---|
| Blog: phases of a marketplace with its own coin | /blog/ai/marketplace-coin/ |
| Blog: CSS sizing weirdness (% padding, grid vs flex, container-type collapse) | public/blog (mastermind-css-padding-post) |
| Grid, flex, masonry, padding rules | public/framework/styles/doc/grid-notes.md |
| Which layout when (single index of every layout page and rule) | /framework/styles/layouts/which/ |
| Sticky layouts (headings, pushing sections, bars, lead panel, footers) | /framework/styles/layouts/sticky/ |
| Masonry (column stacks over any List) + demo | /framework/ux/Masonry/ |
| Slices catalogue (single/double/quad splits) | /framework/ux/Masonry/slices/ |
| Wide layouts catalogue (10 patterns at real page widths) | /framework/ux/Masonry/wide/ |
| Lead panel class (`align: "center"` = sticky centred) | ux/Masonry/Lead.js |
| Masonry and Bento design doc | styles/layouts/masonry/doc/masonry-and-bento.md |
| l42 token audit and migration plan | public/framework/styles/doc/l42-tokens.md |
| Figma to CSS notes (Hug/Fill/Fixed) | design repo docs, figma-to-css |
| Explorer: drill-down rail, breadcrumb, fit / actual / zoom / pan | design repo, public/parts/Generation.js + ZoomPan.js |
| Design site layout audit | design repo docs/ui-kit/layout-audit.md |

## Decisions

- Coins: copper = 1 cent, silver = $1, gold = $100. Owner unsure powers of 100 are easy to think in; going with it for now.
- Grid when the layout decides sizes, flex when the items do. Simple stacks: flex.
- No background, no padding. Ask of every element: background? padding? gap? which layout? which surface?
- Consistent-height content goes in grids; variable-height content goes in Masonry. Arbitrary sections default to Masonry.
- Masonry = dumb column stacks, shortest column first, no transforms. Bento = future grid-based dense layout with size intents (1/2/4). Design only, not built.
- Orphans (a lone item on the last row) are fine in temporary grids, fixed in finished ones.
- Never let a single paragraph own a whole wide row. Plan every page for its horizontal space.
- One `--pad` plus `--size`. Grid cells now pad by % of their own cell. `--l42-gap` is an alias of `--gap`.
- Card = surface. Preview = a card that represents a page and is fully clickable.
- Pages are a tree. Layout is the parent's job, the preview is the child's job. The viewer's density control has the last word on preview size.
- TokenSync is disabled (code kept). Recommendation: Lew42 becomes a theme that sets the framework's token names.
- Old ext/figma docs are kept, not superseded; the design repo is the home for Figma docs.
- Agents commit, merge and push their own work.

## Open items

All of them are also in [ai/todo.md](../../../../todo.md).

1. ✅ **Done (commit 10b44946a, pushed):** left nav active-icon contrast. The icon, and the phone rail's AI ✦, now use `--prime-ink` (the same orange, about 4.9:1 in light mode, unchanged in dark). The merge gate passed with no override. [Report](../spawned/mastermind-session-wrapup/report.md).
2. Lead panel on /framework/ui/, /framework/core/, /framework/ext/ (queued in ai/todo.md).
3. Doc pages' cards paint over the sticky tab bar when scrolling.
4. l42 migration: remaining steps in l42-tokens.md (colour bridge and so on).
5. One old masonry system still on a few design pages (switching reorders their cards).
6. Five overlapping layout pages flagged on Which layout when, each with a recommendation. Owner to decide.
7. Design audit recommends one ImageViewer that adopts ZoomPan.js.
8. One new lint P1 (voids, paging nav at 1920) after the % padding change; logged on lint's improvements.
9. Bento is designed, not built.

Not from this session, left untouched: Servex/ext/remote/TunnelKeeper.js (monorepo); results page.jsonl files and assets/runner-test (design repo).
