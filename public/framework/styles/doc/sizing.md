# Padding: one token

The framework's answer to padding, size and the type ramp — the source of truth behind
[design.localhost/layout/padding/](http://design.localhost/layout/padding/), which shows all of
this live, measured off the real token.

## The one token

Every padded box (section, card, panel) uses one pad token: at least 16px, 4% of its nearest
container's width, at most 64px.

```css
--l42-pad: clamp(var(--l42-pad-min, 1rem), 4cqi, var(--l42-pad-max, 4rem));
```

Today (phase 1, landed 2026-12-01): `public/framework/lew42/l42.css`, the hand-written scale
block. Figma's three Scale modes (mobile/default/desktop) are gone from the web entirely — every
`.l42-section`, `.l42-cols` column, `.l42-sidebar` and `.l42-screen-frame` is a size container
(`container-type: inline-size`) instead, so a box's pad follows the width of the section or column it sits in (never its own width: a box can't query itself).

A `.l42-cols` column is the one case where "the column it sits in" IS itself (a card dropped
straight into `cols` is both the container and the thing that needs a pad) — there's no narrower
ancestor to read, so it falls back to the far-away page width instead, clamping to the 4rem max
regardless of its real column width (home-doors-fix, 2026-12-01: the home page's cards all read
64px). A `.l42-cols > *` now reads the `--l42-s` screen ramp for its own pad/gap instead of `cqi`
(`l42.css`, right after the container-type rule) — only its own padding; its children still read
its real width correctly, since it's still a legitimate container for whatever it holds.

Next phase (1b): lifted into `framework.css` unchanged, as `--pad`; `--l42-pad` becomes
`var(--pad)`.

A theme nudges only the two limits, never the formula: `--l42-pad-min` and `--l42-pad-max` are
the var() fallbacks above, so setting just one of them on a scope leaves the clamp's shape
untouched.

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
