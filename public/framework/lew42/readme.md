# lew42 — the Lew42 v3 design system as framework Views: tokens, 23 components, and JSON a page.jsonl can hold

**What belongs here:** a component or token that two or more projects use, or that is clearly general; a one-off stays in its project until a second place needs it. **Every layout obeys the [layout law](../../../../design/docs/ui-kit/LAYOUT-LAW.md)** (design repo `docs/ui-kit/LAYOUT-LAW.md`; zero P0 from `lint/` before you report).

The Figma kit (file Lew42 v3, `JYGQX0WaBO4HcGMZTkL2rx`) rebuilt on the web. Live pages, with every component shown: [design.localhost/system/](http://design.localhost/system/) (the design repo, `public/system/`). **Start a page from a [layout recipe](http://design.localhost/system/recipes/)**: ten known-good pages, one `page.jsonl` line each, linted at four widths, light and dark. Nothing else in the framework imports this folder yet.

## Use

From code:
```js
import L42 from "/framework/lew42/L42.js";

L42.scope(() => {                 // the token root; paints nothing
	L42.card({ title: "Sign up", buttons: ["Cancel", { label: "Join", role: "primary" }] }, () => {
		L42.field({ label: "Email", placeholder: "you@site.com", icon: "mail" });
	});
});
```

From a `page.jsonl` line, with no code (agents add these live; the tab shows them without a reload):
```json
{"content":{"add":{"id":"signup","type":"part-view","class":"/framework/lew42/L42Part.js","data":{"node":
  {"is":"card","title":"Sign up","buttons":["Cancel",{"label":"Join","role":"primary"}],
   "children":[{"is":"field","label":"Email","placeholder":"you@site.com","icon":"mail"}]}}}}}
```
A node is `{ is: "<component>", ...props, children: [nodes] }`. A string child is text: `"# "` h1, `"## "` h2, `"### "` h3, `"#### "` h4 (the kicker), anything else body.

## Modes (as in Figma)

- **Scale**: not a prop any more (phase 1, 2026-12-01). Body text, `--l42-s`, follows the SCREEN — the same ramp as `framework.css`'s own body font-size (14px to ~590px, 16px at 1920, 18px from ~2490px; the mastermind's call, from the padding page's decision 6: a reader's type size is a property of their screen, not whatever box holds it). `--l42-pad` and `--l42-gap` stay container-driven (`cqi`): a box's pad grows with the width of the nearest `section`, `sidebar`, `screen` frame or `board` frame AROUND it (never its own: a box can't query itself), so a box in a narrow one still gets a narrow pad on a wide screen. A **cols column** (a card, or anything else dropped straight into `cols`) is the one exception: it's a container for whatever it holds, but a box can't query its own size, so it reads the `--l42-s` screen ramp for its own pad/gap instead (home-doors-fix, 2026-12-01) — only its OWN padding; a card's children still size off the card's real width. Every other size and type size is a multiple of `--l42-s` (`l42.css`, the scale block at the top).
- **Color Mode**: `mode: "light" | "dark"` on any node flips everything inside. Components never set it themselves.
- **Row share**: `basis: 1200` (px) or `"36em"` on any node gives it that share of a row, shrinking when the row is narrower. A stage takes a `ratio`; a fixed height is only for a Screen or a Left/Right (a board frame's `height`).
- **Tokens** are CSS custom properties named as in Figma with an `--l42-` prefix (`--l42-pad`, `--l42-card-fill`, `--l42-size-1-5`). The prefix is needed: the framework already declares `--pad`, `--gap`, `--text` on its own elements.

## Tokens come from Figma

**Figma variables are the source of truth for tokens; to change a token, change it in Figma, export, run gen.** The token block at the top of [l42.css](l42.css), between `/* tokens:begin */` and `/* tokens:end */`, is generated; never edit inside it. In the design repo:

1. **Export:** paste `figma/tokens-export.js` as one read-only `use_figma` call on Lew42 v3; save what it returns to `figma/tokens.json`.
2. **Diff:** `node tools/tokens-diff.mjs` lists every token that differs, is missing, or is web only (exit 1 on drift). Live: [design.localhost/system/tokens/](http://design.localhost/system/tokens/), "Figma ↔ web".
3. **Gen:** `node tools/tokens-gen.mjs --apply` rewrites the block, only when the diff finds drift. Then lint the /system/ pages (P0 0) and run [L42.test.mjs](L42.test.mjs).

Web-only tokens (`--l42-on-prime`, `--l42-placeholder`, `--l42-h4`) are hand-written below the block. The class: design repo `public/system/tokens/TokenSync.js`.

## Class ladder

Before you write a CSS rule, climb the one class ladder: use a kit component or recipe as it is, then compose them with their switches (`data-n`, `data-gap`, `data-mode`...), and only then write a new class. The ladder lives in one place, [code/css/doc/rules.md §2](../code/css/doc/rules.md#2-climb-the-ladder-stop-at-the-first-rung-that-works).

For the kit, that means: a switch you need goes on the component, for every use; a class two places share goes in the kit with the `l42-` prefix, reading `--l42-*` tokens only. **No new token, colour, surface class or `data-scale` outside the kit.**

## Components (one class per file; the comment at the top of each file lists its props)

| Group | `is` | Class |
|---|---|---|
| Roots and wrappers | `scope`, `stack` (gap only; `gap: "pad"` spaces full-width bands by the pad, 80 at Desktop, the parent's fill between them; `align: "start"` tops a row, `split` shares a row evenly instead of hugging each child), `cols` (n columns that stack; two tile modes for a media grid, compact `size-0-5` gap: `tile: "10em"` as many as fit at that min width, `n: 5, fixed: true` exactly n a row that never wrap, the tiles shrinking, so rows of one batch line up; `gap: "0"` flush), `section` (section-fill, pad, gap, `cols`, `actions` beside the title; as a stage: `image` behind (`tile: 256` repeats a texture), `row`, `ratio`, `card` fill, `darken` fill (a board frame's own canvas, one step under the section-fill panels it holds), `center` for content centred vertically in a taller section, `bottom` for content at its bottom (a hero's words over its photo), `squeeze` for a full-bleed band whose content stops at 1600px and stays centred, `squeeze: "28em"` stopping it at that width instead (a sign-in card, an article column), `fold` on a cutout stage: its ratio is only a minimum, and under 760px of its own width it stacks, words then figure) | `L42Scope`, `L42Stack`, `L42Cols`, `L42Section` |
| Containers | `card` (pad + gap, any children, `image`, `side`, `cover` = words on the photo (the ratio is a minimum: longer words grow the card, never cut it), `buttons`, `section` fill instead of card-fill — a preview panel straight on a darken canvas, not a card on a section; `darken` one step darker than its parent — a card nested in a card; `prime` the accent fill with `--l42-on-prime` text, for a single branded CTA card; prime is the same orange in both modes, so what sits on it reads the Light text, muted and darken values in Dark too), `panel` (0 pad, 0 gap, divided rows), `panel-section` (opens and closes), `sidebar`, `shell` (top, left, right, bottom, main; `height` + `scroll` fix its own height and scroll just the main column, sidebars staying full height — the same fixed-Screen look a board frame's own `height`/`scroll` gives, usable on its own; `side: 400` fixes each sidebar column, off it is 20–22% of the shell, 300 to 400) | `L42Card`, `L42Panel`, `L42PanelSection`, `L42Sidebar`, `L42Shell` |
| Rows | `list` (items, no gap; `marker: "bullet" | "number"` (its lines wrap); `wrap: true` (rows of whole sentences wrap instead of ending in an ellipsis); `title` with `size: "h3"`, h4 caps by default), `item` (icon or avatar or `swatch` (a colour chip — a token specimen row), label, sub, value, toggle, check, chevron; a tree row with `depth` and `caret`; the row is Figma's Row: pad `size/0-5` by `size/1`, gap `size/0-5`, one `size/1` more a tree level, the value in small muted text; its row body is `core/Page`'s `.page-row` — `L42Item` adds that class too, keeping only its own size-scale gap and padding, css-theme-pairs 2026-12-02) | `L42List`, `L42Item` |
| Controls | `button` (primary, secondary, ghost, danger; icon only = icon button), `buttons` (a wrapping row, `split` shares it evenly between the buttons, `fill` shares it evenly but wraps to full-width buttons under 10 × size/1 each: Figma's fixed 190 + 190 pair), `field` (input or textarea with icons; darken fill, a border only on focus — `outline: true` is Index 1's own variant, white fill with a 1px border always), `toggle`, `check` (checkbox or radio) — `button`/`field`/`toggle`/`check` all take `disabled` and a forced `state: "hover" \| "pressed" \| "focus" \| "disabled"` for a demo specimen | `L42Button`, `L42Buttons`, `L42Field`, `L42Toggle`, `L42Check` |
| Bars | `navbar` (its brand icon is the logo mark, prime, marked `data-logo` so the lint's contrast check skips it), `tabbar` (top, or `bottom` for phones) | `L42NavBar`, `L42TabBar` |
| Media and text | `image` (placeholder or grayscale photo, by ratio, cropped around its centre; `fill` fills its cell, and with a `ratio` keeps that ratio when nothing stretches it (two columns stacked on a phone); `cutout` a figure in a safe zone inside the pad, `cutout: "head"` + `crop` a bust, see [/system/cutouts/](http://design.localhost/system/cutouts/); `contain` shows the whole photo, never cropped, on no fill; `open: true` wraps it in a real link to its own `src` (opt-in — a caller with its own click handler, such as the `/models/` rail, leaves it off)), `avatar`, `stat` (a label then its value, or `icon` instead of `value` for a feature tile: icon, bold label, muted `sub`; `flip: true` is Index 1's own variant, the value above the label), `pill` (a small rounded tag: `prime`, `outline`), `text` (`as: "code"` for a code block; `md: true` reads inline `**bold**`, `` `code` `` and `[links](url)` as DOM nodes, never HTML), `table` (`columns`, `rows`; a column's `align: "end"` for numbers; a cell may be a node, such as a pill) | `L42Image`, `L42Avatar`, `L42Stat`, `L42Pill`, `L42Text`, `L42Table` |
| Tiles | `tile` (a flush media card: a head row `head: [left, right]` (what varies, the cost), the image whole (`src`, `ratio`, default 1), a foot row `foot: [left, right]` (the ID, the model), optional `chips`; `actions` (buttons) show on the image's right on hover; `href` links the whole tile; card fill, full-strength small text, its rows padded by `size-0-5`/`size-0-75`, never `--l42-pad`) | `L42Tile` |
| Demo | `screen` (a frame at 500, 1000 or 1920 that zooms down to fit), `board` (Figma's bird's-eye view: 1920 frames at true layout, the whole board zoomed to the window, one across up to 2600px, two from 2600, three from 4100; each frame labelled with Open in Figma, on section-fill as Figma's page; a frame can take `height` (a fixed Screen, 1080) and `scroll` (clips and scrolls at the fold)) | `L42Screen`, `L42Board` |

`L42View` is the base (props on `this.o`, `build()` for JSON); `L42.js` imports them all; `L42Part.js` is the `part-view` entry for `page.jsonl`.

## Layout for an image app (2026-12-08; live: [primitives/](primitives/))

Use these instead of a part's own grid CSS. A part's hand-rolled `display: grid`, `grid-template-*` or px/rem gap is flagged by the design repo's `tools/parts-css-check.mjs`.

```js
L42.build({ is: "cols", tile: "10em", children: tiles });                  // auto-fill
L42.build({ is: "cols", n: 5, fixed: true, gap: "0", children: row });     // a variation row, flush
L42.build({ is: "tile", src, head: ["strength 0.45", "$0.04"], foot: ["PV7-07", "flux-dev"], actions: [{ icon: "zoom_in", role: "ghost" }] });
```

**App layout (header, left, main, right, both sides resizable): use [core/Shell](../core/Shell/readme.md)**, `new Shell({ name, header, left, main, right })`, with `ext/grip` on its inner edges and widths remembered under `name`. `L42Shell` (`is: "shell"`) is the kit's static look for a Figma-style preview: no drag, no memory. Full height is the page's job (design's app mode gives the Shell `100dvh`).

## Watch out

- **A `card` needs a different fill under it** (2026-12-01, phase 2): `--l42-card-fill` is white in Light and `.l42-card` has no border or shadow of its own, so it reads as raised only by sitting on another fill. The framework's page base (`--base`, grey, on `.app`) is that fill on a bare page; a card inside a white box needs a `section`/`darken` under it.
- **The kit loads its own fonts** (2026-12-01, phase 2 of css-theme-phases): `l42.css` names Montserrat, Material Icons (`L42View.icon()`, used by several components) and JetBrains Mono (code text), but a page that skips the `lew42` theme's `app.font()` calls got none of them. `L42Scope.prerender()` now calls `Font.load("Montserrat")` and `Font.load("Material Icons")` (`core/App/Font.js`; `Font.load` is memoized by name, so a scope made on every page costs one fetch per font, ever); `l42.css`'s code rule stays on JetBrains Mono, which `Font.fonts` now also knows how to fetch. A page built straight from the kit, with no theme, now gets the fonts the kit itself names.
- `--l42-placeholder` (light `#e3e3e3`, dark `#ffffff1f`) is what `L42Image` shows with no `src`. Figma has no matching variable yet — this is a proposed token, added on the web side so an empty image is visible in both modes instead of nearly vanishing.
- No dead buttons: every action icon must do something. `+` only where it obviously adds a row; a generic overflow menu is `menu` (hamburger) — never `more_horiz` (⋯), which opens nothing in this build.
- A `button` with `trail` reads label-left / icon-right (`justify-content: space-between`) once it is wider than its content: `full`, or inside a `buttons` row. Icon-only and leading-icon buttons stay centred.
- Props live on `this.o`, never on the view: `View` already owns `text`, `href`, `toggle`, `show`. A prop named after a View method would silently replace it.
- `L42View.classify()` adds only the component's own class (`l42-card`). View's default would also add `l42` from the base class name, which is the token root, and reset every nested scale and mode.
- A token that refers to another (`--l42-h1: calc(var(--l42-s) * 3)`) is declared on every box the scale can differ at (`:where(.l42, .l42 *)`, not just `.l42`): a custom property resolves `var()` where it is declared, so writing it once at the root would freeze it to the root's own container width. Colour tokens don't have this problem — `light-dark()` resolves lazily, at whatever box reads the property.
- A `page.jsonl` part's `id` must not be a name the page's list already has (`settings`, `pages`): the line is refused with only a console warning and the part never draws (the settings recipe and the /system/ nav cards, 2026-12-01). `l42-lint` lists that warning as a `console` P1.
- No fixed heights except a Screen or a Left/Right (the owner, Dec 1): images take a `ratio`, text fills its column, button rows wrap.
- Controls carry `l42-ctl`, whose doubled class beats the framework's control grammar (`framework.css`, `@layer theme`).
- No Figma master in this file carries a Hover/Pressed/Disabled/Focus variant (checked 2026-12-01: every component page is one static specimen), so every interactive control's `:hover`/`:active`/`:focus-visible`/`:disabled` rule in `l42.css` is a web-only addition from the existing darken/prime tokens, not a copied Figma value. A static shot can't hover or press, so each of those rules also answers a forced `data-state="hover" | "pressed" | "focus" | "disabled"` attribute — set it with the `state` prop (`button`, `field`, `toggle`, `check`, `item`, a `tabbar` tab).

## More

- [`lint/`](lint/readme.md) — `l42-lint`: a headless checker for the layout law (the design repo's `docs/ui-kit/LAYOUT-LAW.md`); `node public/framework/lew42/lint/lint.mjs <url>` lists every violation as JSON plus an outlined screenshot.

- The Figma source and rules: design repo `docs/ui-kit/lew42-v3.md` and `docs/ui-kit/rules.md`.
- Shots of every page at 500, 1000 and 1920, light and dark: design repo `tools/system-shots.mjs`.
- Every component checked against its Figma master, state by state: [design.localhost/system/parity/](http://design.localhost/system/parity/) ([doc/figma-audit.md](doc/figma-audit.md) points here now).
- The core test: [L42.test.mjs](L42.test.mjs) builds one small tree from JSON in a headless page and checks what each component makes (card, section center/tile, stack align, image cutout/crop/tint, board columns and fixed/scrolling frames). `node public/framework/lew42/L42.test.mjs`; needs the dev server.
