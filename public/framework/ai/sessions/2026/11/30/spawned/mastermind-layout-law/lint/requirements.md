# l42-lint: a headless checker for the layout law

Budget: $15. Model: Sonnet. Load the `minion` skill first, then `code`.

## Why

Agents build web pages with padding on the wrong box, text riding a card's edge, the wrong background, raw numbers instead of tokens. Written rules alone have failed. The fix is the law plus a machine that checks it. The law is `docs/ui-kit/LAYOUT-LAW.md` in the design repo (`C:/Code/lew42/design`; being written beside you; the check ids below are its numbers). The owner's words: the brief of the parent session, [session.jsonl](../session.jsonl) line 1.

## Deliverable

A linter any repo can run against any URL: it loads the page headless, measures the DOM, and lists every violation of the machine-checkable laws, as JSON plus a full-page screenshot with each violation outlined in magenta and numbered.

Home (decided): monorepo `public/framework/lew42/lint/`. Work in a worktree (`take_worktree`), commit by exact path at each working step.

- `LintChecks.js`: the browser-side checker, one class, no imports, `new LintChecks(opts).run(root = document.body)` → `[{check, law, level: "P0"|"P1", selector, rect:{x,y,w,h}, msg, value}]`. It runs inside the page (injected with `page.addScriptTag({content})` or `page.evaluate`), so it must be plain browser JS.
- `L42Lint.mjs`: the node class. `await L42Lint.run(url, {widths:[500,1000,1920,3440], modes:["light","dark"], out: dir, framework: dir?})` → per width × mode: `{url, width, mode, count:{P0,P1}, findings, shot}`; writes `<out>/<slug>-<width>-<mode>.json` and `.png` (magenta 2px outlines + a small number tag per finding, drawn by an injected overlay before the shot, removed after). Dark mode = `?mode=dark` on the URL (what `C:/Code/lew42/design/tools/system-shots.mjs` does; read it, it is the closest existing code and already finds overflow). Use the monorepo's `Server/Browser.mjs` for the browser (headless; never drive the owner's tabs).
  - `framework: <dir>` option: serve every `/framework/*` request from that directory (`page.route`), so a worktree's component fix can be linted against design.localhost pages before merge (design.localhost serves the monorepo MAIN tree's framework through a junction).
- `lint.mjs`: the CLI. `node public/framework/lew42/lint/lint.mjs <url> [--widths 500,1920] [--modes light] [--out dir] [--framework dir] [--json]`. Prints one line per width×mode (`500 light  P0 3  P1 7  shot: …`) then the P0 findings; `--json` prints the result. Exit 1 when any P0.
- `L42Lint.test.mjs`: the core test (CLAUDE.md law 12, `public/framework/core/Test/readme.md`): a fixture page (a static HTML file beside it, `fixture.html`, loaded by file:// URL) holding one deliberate violation per check AND one clean twin of each; assert each check fires on the bad one and not the good one. Keep it fast (one browser, one width).
- `readme.md`: what it is, the command, the check table (below), output shape, how to add a check. Add one line for `lint/` to `public/framework/lew42/readme.md`.

## The checks (each tagged with its law; tune thresholds on real pages and say the numbers in the readme)

"Painted" = the element has a non-transparent background colour or image, or a visible border. Text = an element with a direct non-whitespace text node (or an `<input>`/`<textarea>`), measured with a Range on its text nodes, not the element box.

| check | law | level | rule |
|---|---|---|---|
| `text-edge` | 1 | P0 | A text run's box is closer than 8 px (scale with `--l42-s` if present: 0.5×) to an edge of its nearest painted ancestor. Exempt: the ancestor is a control (button, input, pill, tab) whose own padding is ≥ 4px; text inside an image overlay that has its own pad. |
| `bg-no-pad` | 1 | P0 | A painted box holds text (anywhere inside, not through another painted box) and has 0 padding on a side where that text is within 8 px. (Folds into text-edge where both fire; report once, as bg-no-pad.) |
| `pad-no-bg` | 2 | P1 | A box with padding ≥ 8px on any side, no paint, and its parent is painted with padding too: an invisible padded wrapper. |
| `double-pad` | 2 | P0 | A painted padded box whose only child (or first child spanning its width) is another painted padded box with the SAME background colour → visible doubled pad. A different-coloured card inside a padded section is fine. |
| `overflow` | 3 | P0 | A box's scrollWidth exceeds its clientWidth where overflow is visible (content spills out), or an element's rect passes its parent's right edge by > 1px, or the page scrolls horizontally. Exempt: an element whose own overflow-x is auto/scroll (a deliberate scroller, e.g. a data grid on mobile). |
| `clip` | 3 | P0 | Text or a button cut off: an element inside an `overflow:hidden` ancestor whose rect extends beyond it; text with `text-overflow: ellipsis` actually truncating counts P1. |
| `fixed-width-text` | 7 | P1 | A text element with a computed `width` set in px in its inline style or matched CSS (check `el.style.width` and that its width does not change when the parent is resized: simplest is compare width at two viewport widths). Keep it simple; if hard, an element whose width equals a fixed px while its parent is ≥ 2× wider. |
| `line-length` | 7 | P1 | A paragraph whose line is longer than ~75 characters (width / average char width of its font: measure with a canvas `measureText("x")` or ch). The law says cap at about 65. |
| `contrast` | 6 | P0 | Text colour vs its effective background (walk up to the first opaque background, compositing alpha) below 4.5:1 (3:1 for ≥ 24px or ≥ 18.66px bold). Skip text over an image. |
| `same-on-same` | 6 | P1 | A painted padded box whose background equals the effective background behind it (a white card on white, light gray on light gray) and has no border. |
| `raw-color` | 5 | P1 | Inside an `.l42` root: a colour (background, text, border) that matches no `--l42-*` colour token resolved in that scope. Read the token values from `getComputedStyle(scopeEl).getPropertyValue(name)` for every `--l42-` custom property found in the stylesheets. |
| `raw-space` | 5 | P1 | Inside an `.l42` root: a padding or gap that is not 0 and not a multiple of `--l42-s` / 4 (the scale's quarter step), within 0.5 px. |
| `fixed-height` | 4 | P1 | A box with an explicit px height (inline or CSS) that is not an `.l42-screen`, a board frame, an image/video/canvas/svg, a control, or an icon. |

Each finding carries the law number, so the report reads "Law 1: text 2px from the card's left edge".

## Done =

1. `node --check` every file; `node public/framework/lew42/lint/L42Lint.test.mjs` passes (paste its last line in your log).
2. Run the CLI on `http://design.localhost/system/components/` at 1000 light; LOOK at the shot (Read the png) and check 3 findings by eye: are they real? Tune false positives away; write in your task log how many were real out of how many.
3. Readme + the one line in `public/framework/lew42/readme.md`, same commit.
4. Merge your worktree (`MSYS_NO_PATHCONV=1 node Server/merge.mjs <worktree>`) once the test passes; this is new files only. Log the merge commit.
5. Report back (one screen): the files, the test line, the counts on components at 1000 light, the false-positive rate, and anything you could not make work.

## Never

Kill or restart any server; drive the owner's tabs; `git stash`; edit the L42 components themselves (another worker fixes those from your output); edit the design repo. Log findings as `log` lines in your task.jsonl, not a findings.md.
