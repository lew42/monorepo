# Scroll census (3b): who relies on `.pages` being the scroller

A census only — nothing here switches the scroller. Source: `core/Page/Page.css`, the
comment at the top of the file ("THE REGION SCROLLS, NOT THE PAGE") and every shell word
read against it.

## Relies on `.pages` scrolling (the default)

- **An ordinary page** (no shell word): no `overflow` of its own, so it is exactly as tall
  as its content and `.pages`' `overflow-y: scroll` is the only scrollbar. This is the vast
  majority of pages on the site, framework and design alike.
- **`.rail`** (`Page.css:1177`, `position: sticky; top: 0; max-height: 100dvh; overflow-y: auto`):
  a sticky element tracks its nearest *scrolling* ancestor. With no fill/solo/columns host in
  the way, that ancestor is `.pages` — the rail sticks while `.pages` scrolls past it. Its own
  `max-height: 100dvh` + `overflow-y: auto` only kicks in once the rail's own content is taller
  than the viewport; day to day it relies on `.pages`.
- **`.page-related`** (`Page.css:319-325`, the pinned link rail `related:` draws): same
  `position: sticky; top: var(--pad-y)` trick, same dependency on `.pages` as the scrolling
  ancestor.

## Opts out — manages its own scroll region

- **`.page.fill`** (`Page.css:1272`, `align-self: stretch; overflow: auto; min-height: 100%`):
  takes `.pages`' height and scrolls *itself*; `.pages` sees a page exactly one region tall
  and never grows a scrollbar of its own.
- **`.page.solo`** (`Page.css:359`, identical shape to `.fill`): the one full-screen word,
  same self-scroll.
- **`.page.columns`** (`Page.css:398-406`, the Finder shape): `height: 100%; padding: 0`, no
  overflow of its own — it hands scrolling to its children instead: `.page-columns-row`
  scrolls sideways (`overflow-x: auto`), and each `.page-column-body` scrolls vertically on
  its own (`overflow-y: auto`). `.pages` never scrolls a columns host.

## Does any design page use one

No. `fill`, `solo` and `columns(` do not appear anywhere in the design site's pages
(`C:/Code/lew42/design-worktrees/css-phase-3/public`, `git grep`/`Grep` over `*.js`, 2026-12-01)
— every page in this phase's list (`/`, `/system/`, `/layout/padding/`, `/results/css-theme/`,
`/models/`, `/three/`, `/results/sofia-concepts/`, `/read/`…) is an ordinary page and relies on
`.pages` to scroll.

## Recommendation

Leave the scroller as `.pages` for this phase (as the brief asks). Phase 6's monorepo flush
rollout is the one that will actually need to decide this for real: `fill`/`solo`/`columns`
already don't care which element scrolls, since they take over their own region — the only
things that would need a second look under a flush root are `.rail` and `.page-related`,
whose sticky math assumes `.pages` is the nearest *scrolling* ancestor. If a future phase ever
makes `.page` itself the scroller (rather than `.pages`), re-check those two sticky rules
first; nothing else in this census depends on which element it is.
