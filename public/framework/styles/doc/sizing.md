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
(phase 3). The drawer (`ext/drawer/drawer.css`) is a size container for the same reason. Figma's three Scale modes (mobile/default/desktop) are gone from the web entirely — every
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
holds. The same self-reference problem also hits any `.surface`/`.card`/`.pad` box dropped
straight into `.grid.auto`/`.flex.auto` (the framework's generic auto-fit/auto-fill row or grid,
~90+60 call sites, found live on `/framework/`'s five stat tiles) — its fix is the OLD
`--pad-card` formula (a plain `%`, which always resolves against the box's own real containing
block, container or none) rather than the cols-column's flat em multiple, because these cells
can be any width, not consistently as wide as an `.l42-cols`/`.cols` column.

`--l42-pad-min`/`-max` are gone (phase 1b): nothing on the site ever set them (checked by
`git grep`), so the indirection they existed for had no caller. `--l42-gap-min`/`-max` are
UNCHANGED — the brief scoped the drop to pad, and `--l42-gap` itself isn't merging into `--gap`
this phase (below), so its own knobs stay even though nothing sets them either, yet.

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
