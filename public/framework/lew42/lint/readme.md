# lint — l42-lint: a headless checker for the layout law

Loads a page headless, measures the real DOM, and lists every machine-checkable violation of the
[layout law](../../../../../design/docs/ui-kit/LAYOUT-LAW.md) (design repo
`docs/ui-kit/LAYOUT-LAW.md`), as JSON plus a full-page screenshot with each violation outlined in
magenta and numbered. Any repo can run it against any URL.

## Use

```
node public/framework/lew42/lint/lint.mjs <url> [--widths 500,1920] [--modes light] [--out dir] [--framework dir] [--json]
```

- Prints one line per width × mode (`1000 light  P0 3  P1 7  shot: …`), then the P0 findings.
- Exit code 1 when any width/mode has a P0 finding; 0 when clean.
- `--out dir` (default `public/framework/ai/local/lint-out/`): where the `.json` report and `.png` shot for each width × mode are written.
- `--framework dir`: serve every `/framework/*` request from this directory instead of the live one — lint a worktree's component fix against a page before merging it (`design.localhost` serves the monorepo MAIN tree's framework through a junction).
- `--modes`: a `dark` run both adds `?mode=dark` (the kit's `data-mode` pages) and tells the browser to prefer dark (a site whose mode follows the OS, like the monorepo's "auto"). Before 2026-12-02 only the param was set, so monorepo "dark" runs were light.
- `--json`: print the full result array instead of the one-line summaries.

## The landing gate

Every landing that changes web files runs this checker on the pages it touched, at the base and at the head, and refuses only a P0 the change added: `Server/LintGate.mjs`, called by `merge.mjs` and `close_task` ([how it works](../../../../Servex/doc/landing.md#lint-gate-a-landing-may-not-add-a-layout-law-p0-2026-12-01)). `L42Lint.run(url, {overrides})` is the seam it uses: `{"/path": {body, type} | null}` serves those files at one version (null = 404).

## CssDupCheck

A static duplicate-rule and raw-value check (2026-12-02), a second, much cheaper gate: it reads **.css source text**, never a rendered page, so it costs nothing per merge. Two P1 checks (css-theme plan, "Catching a duplicate before it lands"; `data-scale` and `darken-depth`, the plan's other two items, are P0 checks already in `LintChecks.js` above):

- **Duplicate / near-duplicate rules.** A rule a branch adds whose declarations exactly equal, or differ by only one (one added, one removed, or one changed value), a rule already somewhere else in the repo's CSS. "Added" means the rule's full declaration set wasn't already in that file at the merge base **that many times** — a MULTISET count, not "have I seen this at all", so a rule copy-pasted onto a second one already in the same file still counts as added (editing one declaration in an old rule still doesn't flag the other nine that didn't change). A near-duplicate only counts when both rules have at least 3 declarations (`CssDupCheck.NEAR_DUP_MIN`) — a 1–2-declaration rule (`.n { gap: var(--s2) }`) near-matches dozens of unrelated rules by coincidence, which would bury the real finding; an exact duplicate still counts at any size, since there's no coincidence in sharing every declaration.
- **Raw colour / raw px size.** A hex, `rgb()`/`hsl()`/… function, named colour, or a `px` number (not `0`) written directly into a declaration under `public/framework/**`, instead of a `var(--…)` token. Exempt: `framework.css` itself and the token files (`lew42/l42.css`, `ext/Figma/tokens/tokens.css`, the two `styles/layers/theme/guide/*.css` demo files) — they're where a token's own raw value legitimately lives — and any `--custom-property` declaration (a local token, not a use of one).

```
node public/framework/lew42/lint/CssDupCheck.mjs --census [--top N] [--json]       # the whole repo: every rule vs. every other
node public/framework/lew42/lint/CssDupCheck.mjs --diff <base> [head] [--repo dir] [--json]   # what a branch added, vs. the whole repo
```

`--census` never refuses anything (it's a report: counts plus the top N pairs by declaration count). `--diff` is what `Server/merge.mjs` runs automatically on a branch's changed `.css` files, right beside the lint gate: both checks print as P1 and never block the merge (fails open, same as the lint gate). `CssDupCheck.parse(cssText, file)` is the seam — a brace-walking regex scan (`Server/OwnCSS.mjs`'s style, no postcss, no new dependency) that recurses through `@layer`/`@media`/`@supports`/`@container` and skips `@font-face`/`@page`/`@keyframes` bodies whole (not component rules). Test: `CssDupCheck.test.mjs`.

## Files

- [`LintChecks.js`](LintChecks.js) — the browser-side checker, one class, no imports (it is injected into the page with `page.addScriptTag`, so it must stay plain browser JS). `new LintChecks(opts).run(root = document.body)` returns `[{check, law, level, selector, rect:{x,y,w,h}, msg, value}]`.
- [`L42Lint.mjs`](L42Lint.mjs) — the node class. `await L42Lint.run(url, {widths, modes, out, framework})` loads the url at each width × mode (headless, `Server/Browser.mjs`), runs `LintChecks`, draws the magenta outlines, and writes `<out>/<slug>-<width>-<mode>.json` / `.png`.
- [`lint.mjs`](lint.mjs) — the CLI described above.
- [`fixture.html`](fixture.html) + [`L42Lint.test.mjs`](L42Lint.test.mjs) — the core test: one deliberate violation and one clean twin per check, loaded by `file://`; asserts each check fires on the bad element and stays silent on the good one. `node public/framework/lew42/lint/L42Lint.test.mjs`.
- [`CssDupCheck.mjs`](CssDupCheck.mjs) + [`CssDupCheck.test.mjs`](CssDupCheck.test.mjs) — the static duplicate-rule and raw-value check described above; no browser, reads `.css` source text.

## The checks

Each finding's `law` is its number in the [layout law](../../../../../design/docs/ui-kit/LAYOUT-LAW.md); a report reads "Law 2: text 2px from the card's left edge". "Painted" = a non-transparent background colour/image or a visible border. A "text" element is one with a direct, non-whitespace text node, measured with a Range on the text itself, not the element's box.

| check | law | level | what it flags |
|---|---|---|---|
| `text-edge` | 1 | P0 | text sits within 8px (half `--l42-s` where set) of a painted ancestor's visible edge, where that side is padded enough that it isn't `bg-no-pad` instead. A control, an inline `code`/`kbd` chip or an image overlay needs only 4px (passes outright with ≥4px padding on every side). Exempt: text centred in its ancestor (an avatar's initials, a badge's number). Text an `overflow: hidden` box cuts off (an ellipsis title) is measured where it is cut, not at its hidden end |
| `bg-no-pad` | 1 | P0 | a painted box holding text has (near) zero padding on the side the text is close to — folds into `text-edge` where both would fire. Exempt: a side a scroller has scrolled text past (a sideways row, or `.app`'s bottom when `.pages` is taller than the 16000px shot) |
| `pad-no-bg` | 2 | P1 | an unpainted box has its own padding inside a painted, padded parent (an invisible wrapper); native controls and field wrappers are exempt — their own padding is normal |
| `double-pad` | 2 | P0 | a painted, padded box's first child (spanning its parent's content width, whether or not it has siblings) is another painted, padded box with the same background — doubled padding |
| `overflow` | 3 | P0 | the page scrolls sideways, an element's own content spills past its box (not a text field, which scrolls its own value), or it sticks out past its parent's right edge. A spill counts only when an in-flow descendant passes the edge: an absolutely positioned one (`ext/grip`'s resize strip, which reaches out on purpose) does not |
| `clip` | 3 | P0/P1 | text or a control cut off by an `overflow: hidden` or `overflow: clip` ancestor on any side, the top and left too (P0), or an ellipsis actually truncating (P1) |
| `word-break` | 3 | P0 | a word or a number split across two lines because its column is narrower than it ("publis / h", "$48,2 / 00"). Natural words and numbers only: code, a url, a path or a handle may break anywhere, and a hyphen is a real hyphenation |
| `console` | — | P0/P1 | the page's own console, collected by `L42Lint.mjs`, not `LintChecks`: an uncaught error is P0; a console error or warning is P1 (a part refused by its list, such as the reserved id `settings`, draws nothing and only warns) |
| `fixed-width-text` | 7 | P1 | a text element with a fixed inline px width, or one much narrower than a much wider parent with nothing to explain it. Exempt: a box that is exactly its one line of text plus its own padding (it got its width from the text), a small square holding one centred line (an avatar's initials), and a table cell (its width is its column's share) |
| `line-length` | 7 | P1 | a text line wider than 66 `ch` (canvas-measured with the width of "0", the unit `max-width: 65ch` is written in), over the law's 65ch cap. A line its box clips (nowrap + `overflow:hidden`, an ellipsis) counts only as wide as the box shows |
| `contrast` | 6 | P0 | text vs. its effective (alpha-composited) background below 4.5:1 (3:1 for ≥24px or ≥18.66px bold); skipped over an image and inside `[data-logo]` (a logo mark: WCAG 1.4.3 sets no minimum for logotypes; `L42NavBar` marks its brand icon) |
| `same-on-same` | 6 | P1 | a painted, padded, borderless box whose background matches the background behind it |
| `raw-color` | 5 | P1 | inside a `.l42` scope: a background/text/border colour that matches no `--l42-*` colour token, resolved at the nearest `[data-mode]` or `[data-prime]` box (a Light section in a Dark scope reads Light tokens). A blend layer (`mix-blend-mode`, `L42Image`'s tint) is skipped: its colour is image data |
| `raw-space` | 5 | P1 | inside a `.l42` scope: a padding or gap that is not a multiple of a quarter of that element's OWN nearest `--l42-s` (nested cards can sit at a different scale) |
| `fixed-height` | 4 | P1 | an explicit px height, except on an image/video/canvas/svg, a control, an `.l42-screen`, or a board frame |
| `fold` | 9 | P0 | at 1920×880 and 3440×1240 only (the real, un-grown viewport a reader sees before scrolling — the same two sizes `design/tools/viewshots.mjs` shoots): the first heading or the biggest image ends past the fold, or less than half the first screen is painted (a coarse 24×14 grid sample, `document.elementFromPoint`) |
| `pinned` | — | P0 | at the same un-grown viewport: scroll the page's real scroller (found by behaviour — an `overflow:auto`/`scroll` element, or the document) 600px; anything over 40px tall that sits at the exact same spot afterward is hiding whatever just scrolled under it, unless marked `data-pinned` |
| `voids` | — | P1 | a grid, a flex `column`-wrap, or a CSS multi-column block whose "columns" (direct children sharing a rendered left edge) end more than 25% apart, or — for an explicit CSS grid only — a cell no child's box overlaps. An empty cell counts only when a LATER cell (in row-major reading order) is filled — a trailing gap on a partial last row (a list that just ran out of items) is normal, not a void |

`fold` and `pinned` run once per page (not per the four checks above), only when the width is 1920 or 3440, through `run_fold()`/`run_pinned()` — separate entry points on `LintChecks`, since both need the viewport as it actually loaded, before `grow_to_content()` resizes it to fit the whole page. `voids` runs inside the normal `run()`, at every width, since it isn't viewport-size-dependent.

**`-top`/`-scrolled` shots:** at 1920 and 3440, `--out` also gets `<slug>-<width>-<mode>-top.png` (the page as loaded, before growing) and `<slug>-<width>-<mode>-scrolled.png` (after scrolling 600px), beside the usual full-page `<slug>-<width>-<mode>.png`. This absorbs `design/tools/viewshots.mjs` and the "Take **viewport** shots..." sentence in `design/docs/process/pages.md` (Layout Law 1) — lint now takes those same shots itself, at the same two sizes, as part of one run.

## Tuned on real pages (2026-11-30)

Run on `http://design.localhost/system/components/` at 1000×light, the full page (this app's outer box is one window tall with an inner scroller, so the viewport is grown to the real content height first — `grow_to_content()` — or a `fullPage` shot and the checks both silently stop at the first screenful): 11 P0, 1 P1 (12 total: 2 `text-edge`, 1 `pad-no-bg`, 9 `contrast`; `raw-color` and `raw-space` both find 0, which is the expected answer on a page where every colour and space already is a token). Hand-checked at random:
- an icon button's icon sitting 7px from its edge (padding under 4px) — real, matches the law's own exemption wording (a control is exempt only once its padding reaches 4px)
- a primary button's white label on its orange fill at 2.59:1 — real, below the 4.5:1 floor
- an `<input>`'s own padding flagged as an invisible wrapper — false positive, fixed by exempting native controls from `pad-no-bg`
- an avatar's centred initials flagged as text riding the edge of its round background — false positive, fixed by exempting text whose box is centred in its painted ancestor (`is_centered`)

Then on all nine `/system/` pages × 500/1000/1920/3440 × light/dark (2026-11-30; [the page](http://design.localhost/system/lint/), built from `design/public/system/lint/{before,after}/summary.json`): P0 1022 → 146 and P1 4324 → 1492 (contrast 648 → 8, raw-space 3008 → 48) on the eight pages both runs share; on 2026-12-01 all nine pages went P0 176 → 0 and raw-color 680 → 0. Most of the drop was the checker measuring wrong, not the components: see the zoom and scope rules below. The real component fixes were `--l42-on-prime` (text on an orange fill) and `--l42-link` (orange text on a page), both in `l42.css`.

**`fold`/`pinned`/`voids` on three real pages (2026-12-04), at 1920/3440:** all three pass fold and pinned clean (P0 0).

| page | P0 | P1 | `voids` |
|---|---|---|---|
| `http://design.localhost/three/character.html` | 0 | 1 | 0 |
| `http://design.localhost/models/` | 0 | 4 | 0 |
| `http://design.localhost/` | 0 | 0 | 0 |

The `/models/` P1s are unrelated pre-existing checks (3 `raw-color`, 1 `fixed-height`), not fold/pinned/voids. `voids` caught one real false positive while tuning: `/models/`'s country nav (a CSS grid) and its "Images" panel both have a partial last row (a list that just ran out of items), which `empty_grid_cells()` originally flagged as 8 "empty cell" P1s — fixed by only counting an empty cell that has a LATER filled cell in row-major order (a trailing gap on the last row is normal, not a void; see the table above).

## What it does not flag, and why

- **Zoomed previews.** A board preview (`.l42-board-body`, CSS `zoom: var(--l42-z)`, about 0.24 at 500 wide) draws a real 20px pad as 5px on screen. Every gap is divided by `effective_zoom(el)` (the product of the ancestors' `zoom`), so the check judges the CSS, not the shrunken picture. Chromium's zoomed text metrics are not linear, so `text-edge` and `bg-no-pad` also allow one screen pixel (`1/zoom` CSS px) of slack when the zoom is under 1, and none at zoom 1 (2026-12-01: 10 `text-edge` P0 on two selected Index 3 list rows, 12–14px from their edges at full size, read 6 and 8 at zoom 0.26).
- **Figma-twin frames.** Anything inside `.l42-board`, `.l42-board-body`, `.l42-board-frame` or `.l42-screen-frame` is a specimen at the design's own fixed size, so `clip` (ellipsis P1), `same-on-same` and `fixed-height` skip it (`LintChecks.FRAME`; fixture pairs `good-ellipsis-frame`, `good-fixed-frame`, `good-same-board`).
- **Board scaffolding.** `.l42-board-body`/`-frame` are fixed frames by design: exempt from `clip` and `fixed-height` (match the class itself; `.closest('.l42-board')` never matches them).
- **Framework content.** `th`, `td` and `code` take their padding from `framework.css` (`--pad-cell`, a fixed em value), not the L42 scale: exempt from `raw-space`.
- **Edges nobody can see.** A painted box whose fill matches what is behind it (a `flush` section on its section, no border) shows no edge, so text is measured against the next visible one. An inline box is measured on its sides only (its top and bottom are the font's own content area), and a side a horizontal scroller has scrolled out of view is not an edge (2026-12-01: these, with the control floor on the measured gap, a text field's own scroll and logo marks, were about 120 of the 176 /system/ P0; the rest were real and fixed in the components: a sidebar heading 7px from its top, Dark tokens on a prime card, wrapped code chips, a Desktop card in a 260px column).
- **The dev bar** (`.dev-bar`) is local-dev tooling on every page: skipped entirely.
- **Content inside a nearer scroll box.** `clip` finds, per axis, the NEAREST ancestor whose overflow on that axis isn't `visible` — never a farther one, even if that farther one is `overflow:hidden`. A `pre` that scrolls its own code (`overflow-x: auto`) sits between the text and a `overflow:hidden` card two levels up; the `pre` already explains the overflow (scroll to see it), so the card beyond it is irrelevant. Same fix for a fixed-height panel (`overflow:hidden`) whose own scrollable list (`overflow:auto`) runs past the panel's height: the list owns it, not the panel. (2026-12-01: this was 806 false `clip` P0 on one page's icon rows and most of the `strong`/`code`/`p`/`div.sidebar` false positives inside `.pages`/`.demo wide` reported in the monorepo audit — `clip`/`span.material-icons.icon` went from 253 to 0 on that page, 218→0 on `core/Sidebar/`, 348→0 on `catalog/`.)

- **A box that hugs its text** (`fixed-width-text`). A box whose width is its single line of text plus its own padding and border (a shrink-to-fit span in a flex row, a link, an icon's ligature glyph, a board preview that zooms them) has no width of its own to be fixed; a wrapped paragraph never hugs. (2026-12-01: 460 P1 on the nine /system/ pages, every sampled one a hugging box.)
- **A clipped line** (`line-length`). A truncated span's text is as wide as its full string, but only the box's width is ever shown. The real finding is the ellipsis itself, which `clip` reports (P1).
- **Code** (`line-length`). Text in a monospace font or inside `pre`/`code` is copied, not read, so the 65ch cap is for prose only (2026-12-01: 426 of the cookbook index's 546 `line-length` P1 were the one-line code of each recipe).
- **A page stand-in** (`same-on-same`). Anything inside a `.l42-screen-frame` is the page a preview shows, painted on the frame's fill by design, so it is not compared with it (2026-12-01: 52 P1 on the cookbook index).

## Add a check

Add a method to `LintChecks`, call it from `run()`, and push findings with `this.add(check, law, level, el, msg, value)`. Add its row to the table above; when the fix repeats, add a Do/Don't row for it to the layout law's own table ([LAYOUT-LAW.md](../../../../../design/docs/ui-kit/LAYOUT-LAW.md), "Fix the component, not the page"). Add one bad/good pair to `fixture.html` and a pair to `L42Lint.test.mjs`'s `pairs` array — a check with no fixture pair is a check nobody is proving still works.

If the check needs the real viewport before `grow_to_content()` resizes it (`fold`, `pinned`), it can't live in `run()` — give it its own `run_x()` entry point (`prepare(root)` then the check, return `this.out`) and call it from `L42Lint.mjs` before `grow_to_content`, like `run_fold`/`run_pinned` above. Test it with its own `page.evaluate(() => new LintChecks().run_x(...))` call, not through the shared `findings` array.

## Watch out

- `LintChecks.js` is injected as a plain `<script>`, not a module: no `import`, no top-level `await`.
- `--framework dir` only rewrites `/framework/*` requests; a page that imports from elsewhere in a worktree still hits the live site.
- The checks are heuristics tuned on the nine `/system/` pages — expect more false positives on pages with unusual markup; tune thresholds in `LintChecks.js` rather than suppressing a whole check.
