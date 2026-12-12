# Padding: one token

The framework's answer to padding, size and the type ramp — the source of truth behind
[design.localhost/layout/padding/](http://design.localhost/layout/padding/), which shows all of
this live, measured off the real token.

## The one token

Every padded box (section, card, panel) uses one pad token: at least 16px, 4% of its nearest
container's width, at most 64px.

```css
--pad: calc(clamp(1rem, 4cqi, 4rem) * var(--size));   /* framework.css; --l42-pad: var(--pad) */
```

Landed (phase 1, 2026-12-01): `public/framework/lew42/l42.css`, the hand-written scale block.
Landed (phase 1b, 2026-12-01): lifted unchanged into `framework.css` as `--pad`; `l42.css`'s
`--l42-pad` is now `var(--pad)`. One formula, one place. `--pad-card` keeps its own `%` formula
for now: aliased to `--pad`, a card in a narrow box with no container above it read the window
(64px of padding in the dev bar's 280px drawer). It folds in once those boxes sit in containers
(phase 3); retested 2026-12-12, still needed ([below](#grid-cells-pad-by-)). The drawer (`ext/drawer/drawer.css`) is a size container for the same reason. Figma's three Scale modes (mobile/default/desktop) are gone from the web entirely — every
`.l42-section`, `.l42-cols` column, `.l42-sidebar`, `.l42-screen-frame` and `.l42-board-body`
(the kit's own classes, unchanged, phase 1) is a size container (`container-type: inline-size`),
so a box's pad follows the width of the section or column it sits in (never its own width: a box
can't query itself).

**Phase 1b adds NO new `container-type` boxes to the framework.** Tried on `.card`/`.surface`
and the framework's own `.cols > *`, both reverted: `container-type` would only help a box's
CHILDREN (a box can never query its own width this way either way), and costs something real —
any OTHER module's unqualified `@container` query (one with no named container) binds to the
NEAREST container ancestor, so adding one silently rebinds every such query inside it, anywhere
on the site. Measured: `/framework/ai/sessions/`'s datagrid (`sessions.css:117`,
`@container (width < 78em)`) sits inside both a `.card` and a `.cols` column somewhere in its
ancestry, and either one made that breakpoint fire at 3440 — a screen nowhere near 1248px wide
— once it became the query's new nearest container; P0 21 → 358, `lint.mjs` on that page. Same
lesson as `rails-as-containers` (Page.css), from the other direction: a full audit of every
unqualified `@container` query on the site would be needed before this is safe to try again.

A `.l42-cols` column is the one case where "the column it sits in" IS itself (a card dropped
straight into `cols` is both the container and the thing that needs a pad) — there's no
narrower ancestor to read, so it falls back to the far-away page width instead, clamping to the
4rem max regardless of its real column width (home-doors-fix, 2026-12-01: the home page's cards
all read 64px). A column reads the `--l42-s`/body screen ramp for its own pad instead of `cqi`
(`l42.css`, right after the container-type rule; the framework's own `.cols > *` carries the
identical exception, on `--pad` directly, `framework.css`) — only its own padding; its children
still read its real width correctly, since it's still a legitimate container for whatever it
holds. The same self-reference problem hits any padded box dropped straight into a `.grid`
or a `.flex.auto` row (found live on `/framework/`'s five stat tiles). A grid cell now pads by
`%` (next section). A `.flex.auto` item still takes the OLD `--pad-card` formula: a flex item's
`%` reads the whole row, not the item, so the full 4% would be too much there.

## Grid cells pad by %

Landed 2026-12-12 (gap-pad-unify). Every direct child of a framework `.grid` gets the same
token, written in `%` instead of `cqi`:

```css
.grid > * { --pad: calc(clamp(1rem, 4%, 4rem) * var(--size)); }   /* framework.css */
```

A grid item's containing block is its own grid area, so `4%` is 4% of the cell: the "4% of the
box, 16–64px" every other box gets. With `cqi` a cell read the row above it (or the window), so
narrow cells got the 64px ceiling. It replaces the `.grid.auto` half of the old exception.

**Measured.** A census loaded all 113 pages that use `.grid` twice (before and after) at 400,
1920 and 3440: of about 3,470 grid cells, 1 changed at 400, 68 (14 pages) at 1920 and 78 (17
pages) at 3440, and none overflowed. Most are fixes: a
160px note card 64 → 16px (`/notes/`), the paging cards 64 → 16px
(`/imagine/paging/navigation/`, where it also cleared 56 P0 overflow findings at 3440). Cards
in an auto grid that took the old 2.6% move to 4% (a 614px card: 16 → 24.5px). The design site
and the 8 pages measured for the gap did not change. Lint on those 19 pages, 400/1920/3440: no new
P0; one P1 `voids` on the paging lab, where the same blank space (147 → 120px) now crosses lint's
25% line because the grid got shorter.

**Caveats.** A cell narrower than its area (a `width`, a `justify-self`) pads by the area's
width (`/framework/styles/layouts/space/`: a 259px box in a 1035px area, 27 → 41px). In an
`auto` track a `%` counts as 0 while the track is sized, then resolves, so content can overflow
by the padding; the census found no case of it. Nested boxes are safe: every element declares
its own `--pad` (`:where(*)`), so nothing inherits the cell's `%`, except a rule that says
`inherit` (`.l42-card > .l42-card-image`, an `.l42-card` that is a `.grid` cell would bleed 4%
of the card's content box instead of the card; none found).

**`--pad-card` is still needed.** Aliased to `--pad` (`--pad-card: var(--pad)`), a card outside
a grid reads `cqi` again: 715 of 59,072 elements on 22 of the first pages checked changed, cards
doubled (a 1351px card 32 → 64px), and 18 boxes went to 0 (the `.flex.auto` rule points
`--pad` back at `--pad-card`, a cycle). It can fold in only once cards sit in containers.

`--l42-pad-min`/`-max` are gone (phase 1b): nothing on the site ever set them (checked by
`git grep`), so the indirection they existed for had no caller. `--l42-gap-min`/`-max` went the
same way with the gap (below).

## The one gap

The space between things in a row or a stack is one token too, the framework's `--gap`:

```css
--gap: calc(clamp(1em, 1.5cqi - 0.3em, 2.4em) * var(--size));   /* framework.css; --l42-gap: var(--gap) */
```

Landed 2026-12-12 (gap-pad-unify): the kit's `--l42-gap` is now an alias of `--gap`, the same
move phase 1b made for pad. Before, the kit had its own `clamp(1rem, 2.5cqi, 3.75rem)`: in a
1600px container that was 40px against `--gap`'s 19px. The framework's formula won, because it
has 1,127 uses against the kit's 14, it was tuned by the owner's own verdicts (its ceiling sits
under `--flow`'s, [decisions.md](decisions.md)), and it scales with `--size`. The alternative,
the kit's formula in `--gap`, would have doubled every gap on the site at 1920.

What changed, measured on 8 pages (blog, `/framework/ux/`, `ux/Masonry`, the masonry layouts,
`/framework/`, and the design site's home, `/system/` and `/layout/padding/`) at 400, 1920 and
3440: lint findings identical before and after; only kit boxes moved. A kit gap in a wide box
went from 48–60px to 23–43px (the design home's card wall: 48 → 24px at 1920, 60 → 43px at
3440), and from 16 to 14px at 400 (`1em` is 14px there, `1rem` is 16). A `cols` column keeps its
own `--l42-gap: var(--l42-size-2)` exception (`l42.css`), for the same reason as its pad.

## The page root: `flush`

Landed (phase 3, 2026-12-01): `core/Page/Page.css`, `.app.flush`. Opt-in, because the
monorepo's 130+ pages are built on the padded 40em `main` track (`Page.css`, `.page`'s grid; still the default everywhere but the design site) and switching them is
its own phase (6). Under `flush`, `.pages`/`.page` give up their own inset — every direct
child of `.page` becomes a full-width SECTION instead, and pays `--pad` inline itself, the
same token every other padded box on the site already reads. A section's content still stops
at a measure, but by **padding**, not `max-width` + auto margins: `padding-inline:
max(var(--pad), (100% - 1600px) / 2)` keeps the section's own fill (a background, a photo, a
dark band) running edge to edge, and only pushes its content in once the box is wider than
1600px plus two pads — capping the box itself would leave grey showing around an island on a
wide screen. Running text (`p`, `blockquote`, unclassed lists) narrows further still, to
65ch, the cap the sitewide `line-length` lint check enforces: a 1600px band is too wide a line
to read. A page's content rows (`.page-content-rows`) lose their 40em cap, so a table or a grid
in a row gets the full band. A direct `.page` child that is itself prose (`core/Page/read/`
flattens a markdown file onto `.page`) starts at the same left edge as a heading beside it and
reaches 65ch through its end padding. The first section carries the page's top inset and the
last its bottom one; a section in between relies on its own flow/margin for
rhythm. The design site wears `flush`; the monorepo does not yet.
[`core/Page/readme.md`](/framework/core/Page/readme.md).

## Variants: none yet

A wide section is already roomy, because it is wide — there is no "roomy" variant. One candidate,
`tight` (half the pad, for dense rows: table cells, list rows, toolbars), is a name worth keeping
in mind, not a class to build before something earns it.

## The Figma size steps stay in components

The Figma ½/1/2/3/4 size steps are not a choice on the web. They stay only inside components (an
icon's gap to its label, a label above a field, heading ratios), mapped later to the framework's
four gap rungs (`--gap-*`, `framework.css` after its `--gap`/`--flow` block). A page never picks
one.

## Units: rem, cqi, em

- **`rem`** for the minimum and maximum: stable — it follows the reader's browser setting and
  zoom, and ignores a box's local font-size.
- **`cqi`** for the slope: the box's own container, never the viewport and never the box's own
  font.
- **`em`** only for what must grow with its own text: an icon, a button's inner padding, a
  heading's margin.

## The type ramp

The body font-size, in `framework.css`:

```css
font-size: clamp(0.875rem, max(0.82rem + 0.15vw, 0.58rem + 0.35vw), 1.125rem);
```

`html` stays at the browser's 16px, so `1rem` is always 16px; the responsive size is on `body`
only. Measured (same-origin iframe per width, the real rule — not a re-typed formula): 14px up to
about 590px wide, rising on the shallow line to 16px at 1920, then faster on the steep line to
18px at about 2490px, flat at 18px beyond.

**Decided (phase 1):** the kit's text size, `--l42-s`, uses this same screen ramp, so there is one
reading size per screen, whether in a sidebar card or the main column. Only pad and gap follow
`cqi`. Still open for phase 1b: headings could get a `cqi` clamp, so a big title shrinks in a
narrow card. The alternative, everything on `cqi`, was built first and dropped: at 1920 it made the
kit's text 23% bigger and wrapped a six-card row.

## Section-specific styles

A one-off section style is fine as a page-scoped rule: its selector starts with the page's own
class, it reads only tokens, no raw colours or px spacing. An inline style is only for a value
computed from data. It becomes a shared class once a second page or section needs it — the
duplicate lint catches the copy.

## Pitfalls

- **Never `style("--pad", "calc(var(--pad) * 0.5)")` on the box itself.** A custom property that
  reads itself is a cycle, so it computes to nothing and the box's padding is 0 (text touching
  its own wash; found 2026-12-12 on `styles/layouts/flex/` and `grid/`, failing the merge smoke).
  Write a plain value (`"0.5em 0.75em"`), or scale a parent's token from the parent.
- A `font-size` set on a container rescales every `em` inside it — an `em`-based child isn't
  "relative to itself", it's relative to whatever the nearest ancestor's font-size is doing.
- A box can't query its own size: its own `cqi` reads the container **above** it, not itself. A
  section that also pads itself shrinks its own content box, so a child inside it reads a
  slightly smaller cqi base than the section's own outer width (measured on the live page: a
  1000px section with its own 64px padding gives its children a 872px content box, so 4% reads
  35px, not 40).
- `cqi` with no declared container reads the viewport — silently; nothing errors, the number is
  just wrong for the box wearing it.
- `container-type` traps a `position: fixed` child: it starts behaving like `absolute`, pinned to
  the container instead of the viewport.

## Measured, live

[design.localhost/layout/padding/](http://design.localhost/layout/padding/) shows the real
token on a real `L42Card`/`L42Section` at five container widths (300/500/1000/1920/3440px),
nested, with the formula and the type-ramp table — never a copy of the formula.
