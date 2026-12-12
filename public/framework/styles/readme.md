# Style library — every token, ground, class and layout the CSS ships, shown live

**What goes here:** the vocabulary (tokens, the four grounds, `.card`, utilities, layouts, sections). **Next door:** how and where to write a rule → [Code: CSS](/framework/code/css/); what a thing should look like → [Design](/framework/design/). The system on one screen: [doc/architecture.md](./doc/architecture.md) (three colour tokens, four `bg-` grounds, one card); what earlier audits concluded: [doc/past-work.md](./doc/past-work.md).

## Index

- [colour schemes](./doc/colour-schemes.md) — one simple default (white, light, dark ground stack freely); prime is a checked callout
- [grid and column layout notes](./doc/grid-notes.md) — working notes for a future grid system: block / flex / grid, flex defaults, Figma auto layout in CSS, `auto` vs `1fr`, the five-column app layout, repeating walls, padding and containers (nothing built)
- [sizing](./doc/sizing.md) — the one pad token (`clamp`, container-query), the type ramp, and the pitfalls; live at [design.localhost/layout/padding/](http://design.localhost/layout/padding/)
- [the `--l42-*` tokens](./doc/l42-tokens.md) — audit 2026-12-12: 34 kit tokens left, why, their clashes with `--pad`/`--gap`, and the recommendation (Lew42 as a theme that sets the framework's names)

- [system](./system/) — the design system: the seven spacing lengths, painted live
- [elements](./elements/) — every element `framework.css` styles, for plain-HTML writers
- [layers](./layers/) — the four cascade layers and their order
- [layouts](./layouts/) — [ranked catalog](./layouts/catalog/) and every whole-page layout as a class string on one filterable wall; **start at [which layout when](./layouts/doc/which-layout.md)** (every layout page, rule and caveat in one index)
- [rules](./rules/) — layout dos and don'ts, one page each, with self-measuring examples
- [sections](./sections/) — fifteen content bands that compose into a page
- [stacks](./stacks/) — every fill on every floor, measured, and the alpha ladder
- [doc](./doc/cascade.md) — the detail notes: cascade, ownership, theme, stacking (docs only)
- [css-scopes.txt](./css-scopes.txt) — reserved CSS class prefixes, checked when naming a new class

## Use
**The design system: [/framework/styles/system/](/framework/styles/system/)** — the seven lengths every space on this site is made of, painted live, and the class you type to ask for each one. Three tokens (`--pad` `--gap` `--flow`) and four rungs under the gap (`--gap-70` `--gap-50` `--gap-35` `--gap-25`); a spacing value is one of them, never a multiplier and never a raw number. [`system/readme.md`](./system/readme.md)

Then: stop at the first rung that works: nothing → a utility class → an existing component's class → the module's own `.css`, layout only → `/styles.css`, skin.

```js
div.c("flex gap v-center pad", () => {
	div.c("h4 flex-1", "row");
	button.c("prim", "One");
	button("Two");
});
```
A module stylesheet, when a rung-4 rule is unavoidable: `View.stylesheet(import.meta, "x.css")`, every rule inside `@layer theme { … }`.

## Watch out
- Every rule lives inside a layer — an unlayered rule beats every layer at any specificity. [`doc/cascade.md`](./doc/cascade.md)
- Four layer names, `base, theme, site, util`; the order is declared once, in `framework.css`, which `app.js` loads first — a name outside the four lands past `util`, silently. [`doc/cascade.md`](./doc/cascade.md)
- Overriding a `framework.css` rule is a bug report about `framework.css` — de-escalate upstream, never escalate downstream. [`doc/ownership.md`](./doc/ownership.md)
- Base-theme selectors stay flat — one element, no descendant combinators — or a theme's `h2` can never win. [`doc/cascade.md`](./doc/cascade.md)
- Never invent a font-size: six levels, each also a class; margins are rhythm and belong to whatever arranges the content. [`doc/theme.md`](./doc/theme.md)
- `.flex > * { margin: 0 }` kills `margin-inline: auto` inside a flex row — reach for `.measure`. [`doc/decisions.md`](./doc/decisions.md)
- An opaque fill guesses which floor it will land on and guesses wrong somewhere: `.btn, button` and `.surface` name the same token, so 101 button/pill pairs on the site are invisible. Floors opaque, fills alpha. [`doc/stacking.md`](./doc/stacking.md)
- Spacing is one knob, never a constant: `--pad` / `--gap` / `--flow` hold their 1280 floor and reach about 2× at 3440; `.size-small` · `.size-regular` · `.size-large` scale all three by `--size` (0.75 / 1 / 1.5). A theme retunes a clamp, never a per-element value — `:where(*)` re-derives it on every box. The numbers, the ladder and the control rule (a control hugs, a row spans, inline text is not a control): [`/imagine/design/size/`](/imagine/design/size/)

## More
- Page: [/framework/styles/](/framework/styles/) — the ladder, the layers, the ratchet, the type scale, shown.
- [`doc/decisions.md`](./doc/decisions.md) record, who imports · [`doc/ownership.md`](./doc/ownership.md) ladder, class-vs-function · [`doc/cascade.md`](./doc/cascade.md) ratchet, `site`, `:where()`
- [`doc/layout-system.md`](./doc/layout-system.md) **the five layout words** — page · rail · wall · stage · solo
- [`doc/stacking.md`](./doc/stacking.md) **when a colour is alpha** — the rules, the bill, the fix list; live at [`stacks/`](./stacks/readme.md)
- [`doc/theme.md`](./doc/theme.md) tokens, scale, dark · [`doc/audits.md`](./doc/audits.md) evictions, measured · [`doc/scrolling.md`](./doc/scrolling.md) which region scrolls · [`doc/measure.md`](./doc/measure.md) `--measure` proposal, unchanged
- [`widths/`](./widths/) **cards and flowing text, one margin** — four arrangements measured; found and fixed the real bug (`.page-content-rows` had no cap outside a `.page` grid, so the AI board's card panel ran full width at 3440); `core/Page/Page.css` now caps it unconditionally. [`system/studies/color/`](./system/studies/color/) **adaptive backgrounds** — `bg-lighten`/`bg-darken` (the step picked per-ground), plus a `--color-text`/`--accent` naming proposal
- [`layers/`](./layers/) one page per layer · [`layouts/`](./layouts/readme.md) seventeen whole-page layouts · [`rules/`](./rules/readme.md) dos and don'ts · [`sections/`](./sections/readme.md) landing-page bands · [`elements/`](./elements/readme.md) every styled element
- Themes: [`layers/theme/`](./layers/theme/) the base theme · [`layers/theme/guide/`](./layers/theme/guide/readme.md) writing a theme · [`css-scopes.txt`](./css-scopes.txt) reserved class prefixes. The house theme (`layers/theme/lew42/`, Montserrat + its own hex) is gone (css-theme-phase-4, 2026-12-02) — `framework.css`'s old names now read [`lew42/l42.css`](../lew42/readme.md), the Figma-generated kit, loaded by `/app.js` with the `l42` class on `.app` where `theme-lew42` was.
- Files that matter: `/framework/framework.css` (the only `@layer` statement, tokens, utilities), `/styles.css` (this site's skin), `lew42/l42.css` (the kit, wired in `app.js`)

## Notes from your asks

- Rules, preferences and ideas you said about this module: [doc/notes-from-asks.md](doc/notes-from-asks.md)
