# Inventory B: the new lew42 kit and the design repo (read-only, 2026-12-01)

Counts: `tokens.json` has **113 custom-property declarations (36 unique names)**, all in `l42.css`. Design `styles.css` declares none; it only reads `--wash/--ink/--subtle` (OLD theme) and `--l42-*` (kit). `tokens.json` also holds the `@layer` names per file. Script: `tok.mjs` in the scratchpad (regex over both files, tracks the selector stack).
Paths: `K` = `public/framework/lew42/`, `D` = `C:/Code/lew42/design/`.

## Sources

| File | Bytes | Layer(s) | Token families (prefix) | Class families | Importers | Verdict |
|---|---|---|---|---|---|---|
| `K l42.css` | 42,017 (541 lines) | `@layer base, theme, site, util;` then everything in `theme` | `--l42-` only: colours (prime, dark, error, ok, warn, tint, squeeze), Scale (`size-*`, `s`, `pad`, `gap`, `col-min`, `text-gap`, `h1-h4`, `small`), Colour Mode (`text, muted, section-fill, card-fill, lighten, darken, panel-border, on-color, link`), hand-written (`on-prime`, `placeholder`, `h4`). One stray old token: `--ctl-lift` (l42.css:289) | 49 `.l42-*` component classes | `K L42View.js:3` is the only loader (`View.stylesheet(import.meta,"l42.css")`). No JS outside `K` imports the kit in the monorepo (`git grep -l "lew42/L42"` minus sessions: docs only). Design repo: every `public/system/**/page.jsonl` loads it via `/framework/lew42/L42Part.js` | LIVE (design site only) |
| `K L42*.js` (30 files) | 40,018 | n/a | inline vars set at build: `--l42-n/floor` (L42Cols.js:9-10), `--l42-ratio` (Card:24, Image:20), `--l42-squeeze` (Section:30), `--l42-pad/gap` (View:40-41), `--l42-av`, `--l42-z/frame-w/board-gap` (Board:31), `--l42-depth`, `--l42-shell-side`, `--l42-crop/focus/mask` | `L42View.classify()` adds only `l42-<name>` | `L42.js` imports all; `L42Part.js` is the page.jsonl entry | LIVE |
| `D public/styles.css` | 4,349 | `@layer base, theme, site, util;` then two `site` blocks (a third repeats the first two's duty) | none defined; reads `--wash --ink --subtle --l42-panel-border --l42-gap` | `.site-bar .breadcrumb .site-nav .nav-card .models .glb-view .tk-*`, overrides of `.page-content-list`, `.app.theme-lew42` | `D public/app.js:20` | LIVE |
| `D public/app.js` | 4,281 | n/a | n/a | loads `/framework/framework.css` first (app.js:18), then `/styles.css`; imports OLD `lew42(this)` theme (app.js:5,27); sets `div.c("app theme-lew42")` | every page | LIVE; this is what ties the design site to the OLD stack |
| `D public/framework` | junction to monorepo framework | n/a | n/a | the design site runs OLD framework.css + Page.css + old theme AND the kit | `D server.js` | OVERLAP |

OVERLAP inside `D styles.css`: `.page:has(.l42) > .page-content-list { grid-column: wide }`, `.page-content-rows:has(.l42) { max-width:none; gap:2rem }` and `.page-content-list { background:none; padding:0 }` are each declared twice (first `site` block and the `/system/` block).

## Colour modes

| Question | Answer (file:line) |
|---|---|
| Figma collections | `Lew42 v3 - Color Mode` = **Light, Dark** only. Plus `Colors` (one mode: prime, light, dark, error, ok, warn, master, tint) and `Constants` (squeeze). Source: `public/framework/ext/Figma/doc/start-here-v3.md`, "Collections". **No third colour mode.** |
| Mechanism | Attribute, not class, not `light-dark()`: `.l42, .l42 [data-mode="light"]` `K l42.css:121`; `.l42[data-mode="dark"], .l42 [data-mode="dark"]` `:132`; `color-scheme` per mode `:161-168`. Set by `L42View.js:33` (`if (mode) this.attr("data-mode", mode)`). |
| Default | Light, because plain `.l42` matches the light selector (`:121`). |
| Child escape | Every `[data-mode]` descendant re-declares the whole colour set, so a dark box in a light scope (or the reverse) flips locally. `cover` cards set dark (`L42Card.js:22`). Rule: "Don't force Color Mode on cards; flip the parent" (`D docs/ui-kit/rules.md:59`). |
| Prime card | `.l42-card[data-prime]` pins the Light values so text stays readable in dark mode (`l42.css` ~219-221). |
| Page-level dark | `?mode=dark` on the URL (`L42Part.js:6`); design `styles.css` last rule: `.app:has(.l42[data-mode="dark"]) { color-scheme: dark; background: #2e2a25 }`. |
| OLD theme, for contrast | `light-dark()` plus `color-scheme: light dark` (`styles/layers/theme/lew42/lew42.css:11-39`: `--ink --subtle --line --wash --tint --prime-ink`). Two different mechanisms on the same site. |

## Scale modes

| Question | Answer |
|---|---|
| Figma collection | `Lew42 v3 - Scale`: **500 Mobile, 1000 Default, 1920 Desktop** (width, column-min-width, size/0-5..size/4, pad, gap, text-gap). |
| Web | `data-scale="mobile\|default\|desktop\|auto"`: Default `l42.css:27`, Mobile `:45`, Desktop `:63`, `auto` = Default plus two `@media` blocks (`:82`, `:102`; under 760 mobile, 1500+ desktop). One base `--l42-s`: 14 / 16 / 20 px; everything else is a multiple. |
| Applying | `scale` prop on any node sets `data-scale` (`L42View.js:30-32`). `scale:"fit"` sets it in JS from the box's own width (<700 mobile, <1500 default; `L42View.js:55-63`); `L42Cols` fits each child. `.l42, .l42 [data-scale]` set `font-size: var(--l42-s)` (`:146-149`). |
| Rule | "No new Scale modes" (`D docs/ui-kit/rules.md:8`); set it on the column from its width, not the page (`rules.md:41`). |

## Surfaces

| Token | Light | Dark | Used by |
|---|---|---|---|
| `--l42-section-fill` | `#f5f5f5` (l42.css:124) | `var(--l42-dark)` = `#433e37` (:135) | `.l42-section` (:195); card `[data-section]` |
| `--l42-card-fill` | `#ffffff` | `var(--l42-darken)` = `#00000033` | `.l42-card`, `.l42-panel` |
| `--l42-darken` | `#0000000d` | `#00000033` | `[data-darken]` on section/card (a nested card, one step darker), field fill, hovers |
| `--l42-lighten` | `#ffffff` | `#ffffff0d` | hovers, overlays |
| `--l42-tint` | `#0000000d` | same | image tint |
| `--l42-prime` / `--l42-on-prime` | `#ff7950` / `#2b180a` | same (mode-invariant) | `[data-prime]` CTA card |
| `--l42-placeholder` | `#e3e3e3` | `#ffffff1f` | empty image |

- **Nesting:** page and scope paint nothing (`L42Scope.js`). Section = base (`:195`), card = foreground; a card in a card uses `data-darken` (`D rules.md:48`). A card with its OWN dark mode on a light page uses solid `--l42-dark` (`l42.css:234`) because alpha `card-fill` needs a dark backdrop.
- **Design site default nesting** (`D styles.css`, first `site` block): the page is the grey floor via the OLD `--wash` (`.app.theme-lew42 { background: var(--wash) }`), cards sit straight on it, no second grey band.
- **Lint** (`K lint/LintChecks.js`): `double-pad` P0 (:311-329; painted padded box whose child is another painted padded box, same background); `bg-no-pad` P0 (:243-290; text at the edge of a painted box with no padding); `pad-no-bg` P1 (:295-307; unpainted padded wrapper in a painted padded parent); `same-on-same` P1 (:510-526; padded box whose background equals what is behind it, no border); `contrast` P0 (:488-506; 4.5:1, skips `[data-logo]`); `raw-color` (:531+; a colour that is not a resolved `--l42-*` value).

## Page root

| Where | Padding / background today |
|---|---|
| OLD `core/Page/Page.css:170-179` | `.page { --gutter-x: clamp(1em,4%,5em); --pad-y: clamp(1.5em,4%,3em) }`, the gutter is padding (`:103-135`); `.page.full` zeroes both (`:1271`) |
| OLD `Page.css:854` | `.page-content-list { --pad-well: clamp(1em,3%,3em); padding: var(--pad-well); background: var(--wash) }` |
| Design `styles.css` | `.app.theme-lew42 { background: var(--wash) }`; `.page-content-list { background:none; padding:0 }`; `.page:has(.l42) > .page-content-list { grid-column: wide }`; `.page-content-rows:has(.l42) { max-width:none; gap:2rem }` |
| `.site-bar` | `padding: 1rem 1.5rem 0` (own rem value, no token) |
| Sections | `.l42-section { padding: var(--l42-pad) }` (`l42.css:195`); `[data-flush]` zeroes it; `squeeze` caps content at `--l42-squeeze` (1600px). Card pad is `var(--l42-pad)` (:199). Net: **two padding systems meet at the page edge**: rem/clamp gutters from OLD Page.css outside, `--l42-pad` from the kit inside. |

## Does the kit depend on framework.css or the old theme?

**Partly at runtime, never by import.**

| Dependency | Evidence |
|---|---|
| Kit CSS reads no old token | `grep -no "var(--[a-z0-9-]*" l42.css \| grep -v "l42-"` returns nothing. The only old token touched is `--ctl-lift: transparent`, which l42.css:289 sets to override framework.css. |
| Kit fights framework.css controls | `l42.css:185` (framework.css `--line` is a fixed light grey; `th, td` patched) and `:286` ("one reset beats the framework's control grammar"); the doubled `.l42-ctl` class exists to beat framework.css `@layer theme` rules (readme "Watch out"). |
| Kit JS | `L42View` extends the framework `View` (`View.stylesheet`, `View.register`); `L42Part` is a Page part. No L42 file imports framework.css or the old theme (`grep -n "framework.css\|theme-lew42\|lew42.js" L42*.js` finds only comments). |
| Design repo | `app.js:18` loads framework.css and `lew42(this)` on every page; `styles.css` reads `--wash/--ink/--subtle`. |
| Usable alone? | Tokens yes. Layout no: it relies on the Page shell grid and on the design `styles.css` `:has(.l42)` overrides to get full width. |

## Isle of Skye

Not a standalone page or demo. It is a frame inside a board:
- Name in `K L42Shell.js:9` ("Index 3 Isle of Skye 400") and `public/framework/ext/Figma/doc/start-here-v3.md:19` (Index 3 = the brand guide, a fixed 1920x1080 frame that clips a card at the fold).
- Built as a frame of the `index3` board in `D public/system/page.jsonl` (live at design.localhost/system/); also named in `D public/system/index-1/page.jsonl`, `index-2/page.jsonl`, `recipes/app-shell/page.jsonl`, and `D handoff/2026-11-30/briefs/figma-rules-BRIEF.md`. Nothing under `design/figma` or `design/docs`.
