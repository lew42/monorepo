# CSS/theme step 5b: one of each kit/framework pair

**Two of the five pairs merged to one survivor (table, list rows); card and cols stay two —
different mechanisms, the mastermind kept both, see the decision line; code stays two for a
different reason (not a true duplicate at all). Net line delta on the touched CSS/JS, computed
from `git diff --numstat compliance/dev...HEAD`: `Page.css` +13/-2, `L42Item.js` +2/-0, `l42.css`
+11/-11 — a **net +13 lines added**, not a cut. The plan's line-count estimate (−12 table/code,
−21 card/cols/rows) assumed all five pairs would merge; only two did, and merging list rows added
a comment block and a shared-hover rule to `Page.css` that outweighs what `l42.css` lost.**

## The table

| pair | survivor | lines cut | readers moved | commit |
|---|---|---|---|---|
| table | framework's `table`/`th`/`td` (`.l42-table` keeps only its real differences) | 3 declarations (`border-collapse`, `color`, `text-align`) | 0 — same elements, cascade now reaches framework's rule for the dropped properties | `56c7e76990` |
| code | **kept both** — not a true duplicate (see below) | 0 | — | — |
| card | **kept both** — different mechanisms, the mastermind kept both (see below and the decision line) | 0 | — | — |
| cols | **kept both** — different mechanisms, the mastermind kept both (see below and the decision line) | 0 | — | — |
| list rows | Page.css's `.page-row` (`.l42-item` keeps only its kit size-scale gap/padding) | ~6 declarations cut from `l42.css`, ~13 added to `Page.css` (net add, see header) | `L42Item` (every kit list/tree row) now also reads `.page-row`; Frame.js's page-tree nav rows gain the kit's hover/selected/padding treatment for free | `b9f578f3f9` |

## Census (step 2 of the brief; logged in full to `session.jsonl`)

- **table**: 2 JS files reference `l42-table`/`L42Table` in the monorepo; design repo's `/system/recipes/` and `/system/status/` use `{is:"table"}`.
- **code**: 1 JS reference (`LintChecks.js`'s defensive `closest()` list); the design repo's `/system/recipes/`, `/system/cutouts/`, `/system/`, `/system/index-2/` use `{is:"code"}` text blocks.
- **card**: `L42Card` has 4 JS readers; framework's `.card` has **154** JS reader files in the monorepo alone — by far the widest surface of any class touched this task.
- **cols**: `L42Cols` has 3 JS readers; framework's `.cols` has 38 JS reader files.
- **list rows**: `L42Item`/`L42List` have 3 JS readers; framework's `.page-row` has exactly **one** real consumer, `core/Page/Frame.js:88` (the page-tree nav rows every framework doc page shows in its sidebar) — `ai2-page-row` in `ai/rail/rail.js` is an unrelated, differently-namespaced class that only shares the substring.

## Table — why it merges cleanly

`l42.css`'s `.l42-table th, .l42-table td` rule restated three properties that framework.css's own
`table`/`th`/`td` rule (lower specificity, same `theme` layer) already supplies with the *identical*
value once phase 4's bridge is in place:

- `border-collapse: collapse` on `.l42-table` — framework's bare `table` selector sets the same value; cascade reaches it per-property once the kit stops restating it.
- `color: var(--l42-text)` on th/td — `--ink` (framework.css) already reads `var(--l42-text, …)`, and it's inherited from the ancestor card/page anyway.
- `text-align: start` on th/td — framework's `th { text-align: left; }` already covers the header; a plain `<td>`'s own UA default is already left-aligned in this LTR site.

`vertical-align: middle` was **left in deliberately** — I could not find a spec-confirmed UA default
for `<td>` worth the risk of a silent regression on every table sitewide for one token's worth of
savings. The `border: 0; border-bottom: …` pair and the padding stay: they're the real differences
("bottom rules only, no header fill") the plan asked to keep.

Verified: `L42.test.mjs`'s own table assertion (`table: a heading per column, a row per row, align
end, a node in a cell`) still passes; lint P0 identical to live on the design site's
`/system/recipes/dashboard/` (a table-heavy page) and `/system/status/`.

## List rows — why it merges cleanly

Page.css's `.page-row` was one declaration (`display: flex; align-items: center; gap: …;
text-decoration: none;`) with **no** padding, color, hover, selected or focus treatment of its own —
nothing for `.l42-item`'s richer look to conflict with. So the kit's row body (padding, the
hover/selected fill, active/focus) moved onto `.page-row` itself, reading `--wash` (framework.css's
own documented "code, th, hover fill" token, which already bridges to `--l42-darken` inside `.l42`)
and `--prime` (which already bridges to `--l42-prime`) — zero kit-specific colour values needed on
the shared rule. `L42Item.classify()` now adds `"page-row"` alongside its own `"l42-item"`, so every
kit list/tree row reads the shared body; `.l42-item` stays only as the hook for the kit-only parts
(`.l42-item-text`, `.l42-item-value`, the swatch, the caret, `--l42-depth`) that the one framework
consumer (a plain icon+label nav link) never needed.

**One visible, deliberate change**: Frame.js's page-tree nav rows (the sidebar every framework doc
page shows) now get a hover highlight and row padding they never had before — the kit's look winning
on the shared consumer, per the brief ("a change in look is fine where the plan wanted it").

## Card — kept both, written why

Framework's `.card` is **not the same mechanism** as `.l42-card`:

- Framework: a block box whose children get spacing from **margin-collapse** rhythm — `:where(.card) > * + * { margin-block-start: var(--gap); }` — not flex.
- Kit: `display: flex; flex-direction: column; gap: var(--l42-gap);`, plus a `[data-side]` variant that flips to `flex-direction: row; flex-wrap: wrap;` for an image-beside-body layout — a shape margin-collapse cannot produce at all.

Merging would mean either rewriting framework's `.card` to flex (blast radius: **154** JS reader
files sitewide, including every card component across the whole framework and every project that
imports it) or rewriting the kit's card to margin-collapse (loses the `[data-side]` row layout
outright). The mastermind reviewed this reasoning and ruled on it directly (`session.jsonl`,
`decision` line, 2026-12-02T18:28:26, `mastermind-css-theme`): "accept the pairs result as is …
card is margin-collapse rhythm against kit flex with [data-side] (154 readers) … different
mechanisms, not copies, so merging them would change layouts across the site," with the
alternative on record ("rewrite framework `.card` as flex — touches 154 reader files; wins only
if the kit card becomes the site card in phase 6"). Kept both by that decision.

## Cols — kept both, written why

Framework's `.cols` is a 2-track **flex ratio** row (`.cols.half`, `.cols.main-aside`, a fixed
68/32 split) — it answers "how should two known tracks share a row." The kit's `.l42-cols` is a
**CSS grid auto-fill** row with a floor width (`repeat(auto-fill, minmax(…))`) plus a `data-masonry`
mode — it answers "how many same-size cards fit this width, wrapping to a new row." These are
opposite mechanisms solving different questions, not two code paths for one job. `.cols` has 38 JS
reader files; forcing either direction would change real layouts sitewide (the `.half`/`main-aside`
ratio behaviour, or the kit's auto-fill/masonry behaviour) for no shared mechanism underneath. The
same mastermind decision line covers this pair alongside card — kept both by that ruling.

## Code — kept both, and it was never really a duplicate

The xref read `.l42-t.l42-code` as "the kit restating framework's `pre`/`code` rule with kit
colours," but that's not what's on screen: `L42Text.tag_for()` only returns `h1`–`h4` or `p` — an
`{is:"text", as:"code"}` node renders as `<p class="l42-t l42-code">`, **never** a `<code>` or
`<pre>` element. Framework's `code { … }` / `pre { … }` rules target those tags specifically and
never match a `<p>`, so there is no cascade path for the kit's rule to fall back to, no matter which
declarations get deleted — the apparent overlap (`background: var(--l42-darken)` happening to equal
`pre`'s own `background: var(--code-bg, var(--wash))` once `--wash` bridges to `--l42-darken`) is a
coincidence of value, not of selector. Making it a real duplicate would mean changing
`L42Text.tag_for()` to emit `<pre>` for `as: "code"` — a tag change with its own UA-default risk
(margin, `white-space`) across a component used across `/system/recipes/`, `/system/cutouts/`,
`/system/` and `/system/index-2/` — out of scope for this budget. Kept both; moving on.

## Verification

- `node public/framework/lew42/L42.test.mjs http://127.0.0.1:56366` — **47 passed, 0 failed** (worktree server), including the table and item assertions.
- `node public/framework/lew42/lint/lint.mjs` P0 counts, worktree vs. live, identical on every page shot:
  - `seen:` [`/framework/` sidebar, 1000px light](shots/after-framework-sidebar-1000-light.png) vs. [before, live](shots/before-framework-sidebar-1000-light.png) — P0 2/2 identical. P1 differs (2 vs. 0): two console 404s for `page-work.json` (`core/Page/ai/PageWork.js`'s dashboard data file) — unrelated to any file this task touched (confirmed: that class isn't in the l42.css/Page.css/L42Item.js changeset), and not a layout finding; looks like a generated-file gap specific to this worktree's freshly booted server, not something the lew42/page-row merge caused.
  - `seen:` [`/framework/` at 1920, light+dark](shots/after-components-1920-light.png) — P0 8/8 against live, unchanged.
  - `seen:` [design `/system/recipes/dashboard/`, 1920 light](shots/after-recipes-dashboard-1920-light.png) vs. [before, live](shots/before-recipes-dashboard-1920-light.png) — P0 0/0 (`--framework` override).
  - `seen:` [design `/system/recipes/dashboard/`, 1920 dark](shots/after-recipes-dashboard-1920-dark.png) — P0 0.
  - `seen:` [design `/system/components/`, 1920 light](shots/after-components-1920-light.png) — the "List and item" section (Settings/People/Checklist) renders correctly: icon/label/value alignment, padding, swatches all intact. P0 0/0 against live.
  - `seen:` [`.page-row`'s own real consumer, `/framework/core/Page/` sidebar, 400px](shots/after-sidebar-core-page-400.png) vs. [before, live](shots/before-sidebar-core-page-400.png) — the narrow rail (`.page-rail` is 11–18em) does not wrap or cramp; P0 2 vs. 3 (improved, not worse).
  - `seen:` [same page, 1920px](shots/after-sidebar-core-page-1920.png) vs. [before, live](shots/before-sidebar-core-page-1920.png) — P0 12 vs. 13 (same ballpark, not worse; unrelated pre-existing findings make up the bulk of both).
  - `seen:` [design `/system/status/`, 3440 light](shots/after-status-3440.png) vs. [before, live](shots/before-status-3440.png) — P0 0/0, a table-bearing page.
  - `seen:` [design `/system/components/`, 3440 light](shots/after-components-3440-2.png) vs. [before, live](shots/before-components-3440-2.png) — P0 0/0, P1 1/1 (same pre-existing finding).
- `--pad-cell` replaced with a literal (`0.25em 0.75em`) on `.page-row`, decoupling it from `table`'s own cell-padding token (review finding 3).

## Left open

- The css-theme phase-5 proposal's own tracking page (design repo), and the xref report's "Code"
  row — both should note that the `code` pair was never a true duplicate (element mismatch, not a
  value one). That's the mastermind's cross-task view, not this task's file (mastermind's review
  answer, finding 6: "agreed … corrected when the proposal row is updated after the merge").
- `public/framework/core/Page/readme.md` (the `Frame.js` row) and `public/framework/lew42/readme.md`
  (the Rows row) now each carry one line: `.page-row` is the shared body, `L42Item` reads it too,
  `.l42-item` keeps only its own size-scale gap/padding (review finding 2, fixed).

## Branch

`worktree/qf-9` (this worktree), two commits: `56c7e76990` (table), `b9f578f3f9` (list rows). Not
merged — that's the mastermind's step.
