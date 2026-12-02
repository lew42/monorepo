# l42.css × framework.css / Page.css, class by class

`lew42/l42.css` is 545 lines. Row-by-row judgment: [xref.json](xref.json) (24 rows — the file's own `── section ──` comments are the grouping, so each row is a few related `.l42-*` rules, not one rule each).

## Totals

545 lines total. Of those:

- **1 line is `dup`** — `l42.css:1`'s `@layer base, theme, site, util;` repeats `framework.css:11` verbatim.
- **157 lines are `token`** (`14-143` the Figma-generated scale/mode blocks, `144-170` the hand-written tokens + base font/color) — these carry no verdict here, just a count; they're judged in the css-theme proposal itself.
- **184 lines are `new`** — no equivalent idea anywhere in `framework.css` or `Page.css`: the panel/disclosure list (20), switch+checkbox (24), nav bar (14), tab bar (8), sidebar (4), app shell (14), the board viewer (23), the cutout-figure stage system (64, the single biggest block in the file), and list markers/tree depth (13).
- **175 lines are `variant`** — the same shape as an existing framework class, plus or minus a few declarations: text levels, stack, cols, section, card, list/item, the control reset, button, field, image/avatar/stat, pill, code, table.
- The remaining **28 lines** are blank separators and comment-only lines between groups (not CSS, not counted toward any verdict) — 545 − (1+157+184+175) = 28.

**So: 1 dup + 157 token + 184 new + 175 variant + 28 non-rule = 545.** The headline number is that `new` (184) and `variant` (175) are close to tied — the kit is not mostly duplicate CSS; just over a third of it (184/545 ≈ 34%) solves something framework.css and Page.css simply don't have a rule for at all (Figma-specific components: panels, switches, nav/tab bars, the app shell, the cutout stage, the board viewer).

## The 10 biggest savings

Ranked by `save_lines` (the l42 lines that could go if the direction below were taken):

| lines | selector | save | direction |
|---|---|---|---|
| 217-245 | `.l42-card` | 10 | framework.css would need a borderless/shadowless `.card` variant for l42 to extend — the base fill+pad+gap shape is the same, the border/radius/shadow is what makes them differ |
| 536-545 | `.l42-table` | 8 | closest thing to a straight dup — delete l42's version, read framework's `table`/`th`/`td` rule with the `--l42-*` tokens swapped in at the 4 call sites |
| 301-322 | `.l42-button` | 6 | the primary/secondary pair could read framework's `--fill-a08`/`--prime` tokens directly; the ghost/icon-only/trail/full modifiers are kit-only and would have to move INTO framework.css to be shared, not out of l42.css |
| 199-211 | `.l42-cols` | 6 | same fit/stack goal as framework's `.cols`, opposite mechanism (grid auto-fill vs flex-ratio) — move l42's minmax formula into framework.css as a grid variant, or accept they're genuinely two mechanisms |
| 268-285 | `.l42-list`/`.l42-item` | 5 | Page.css's `.page-row` is the smaller base (icon+text+value in a flex row); extend it with l42's hover/selected/swatch instead of keeping two row primitives |
| 324-336 | `.l42-field` | 4 | framework styles the `<input>` directly; l42 wraps it for icon slots — a structural difference, not just a token rename, so this is the lower end of "save" |
| 407-424 | `.l42-image`/avatar/stat | 4 | the image box's aspect-ratio/overflow pair could read Page.css's `.stage` instead of restating it; avatar and stat have nothing to read from |
| 188-197 | `.l42-stack` | 4 | the base rule is `.flex.v.gap` in framework terms already — if l42 elements wore those two classes instead, the 4-declaration base rule goes |
| 172-186 | `.l42-t` type levels | 3 | low — the scale is tied to Figma's Scale-mode tokens, which framework's h1-h6 em numbers have no path to read; only the shared 65ch-wrap idea is worth anything |
| 520-522 | `.l42-t.l42-code` | 3 | near-dup of framework's `pre`/`code` wash-fill rule — delete and read framework's instead |

Total estimated savings across all `variant`/`dup` rows: **~55 of 545 lines (≈10%)** — a real but modest number, because most of the variant rows differ by a real structural reason (icons in a field, a wrapped image box, a different column mechanism), not by accident.

## The @layer census

Counted with `git grep -c` over `public/**/*.css` (358 files tracked; never an unscoped `find`):

- **`@layer base { … }` rule blocks: 6 files.** `@layer theme { … }`: 235 files (277 blocks — several files open `theme` more than once). `@layer site { … }`: 119 files (129 blocks) — **yes, `site` is actively used**, not a name nobody fills. `@layer util { … }`: 30 files (33 blocks).
- **120 files repeat the exact statement `@layer base, theme, site, util;`** (l42.css is one of them) — same list, same order, every time. No file's repeat moves anything: `@layer` with an already-known name is a no-op per spec, and `app.js` loads `framework.css` first in `<head>` regardless of what any later file re-declares, so l42.css:1's repeat changes nothing about the load order.
- **Two files declare layer names outside `base, theme, site, util`:** `public/castin/main.css` and `public/framework/ai/sessions/sessions.css` use `components`, `theme_cm`, `utils_cm` — both are standalone pages with their own local layer scheme, not part of the framework/Page/l42 chain.
- **8 files have no `@layer` at all** (`public/app/style.css`, a voice-session variant page, `core/Session/SessionMenu.css`, `ext/Panel/toolbar.css`, a research sandbox, `ux/Dictate/workspace/Workspace.css`, `join/join.css`, `join/stats/stats.css`). Their rules sit in the implicit unlayered bucket, which the Cascade spec puts ABOVE every named layer regardless of load order — worth flagging since that means these 8 files' rules can silently out-rank `theme`/`site`/`util` content loaded after them, which is the opposite of what an unlayered file author usually expects.

## Anything surprising

- **The @layer repeat is dead weight, confirmed harmless.** l42.css:1 restating the exact same list framework.css:11 already declared changes nothing (verified against the spec rule and `app.js`'s load order) — it's one line of `dup`, not a bug, just a line that could go.
- **The kit's biggest block by far (64 lines, the cutout-figure stage) has zero relationship to anything in framework.css or Page.css.** The owner's question was "why does the kit carry hundreds of lines when the framework may already provide the same thing" — for this one block, and for the switch/panel/nav-bar/tab-bar/shell/board blocks beside it (another ~120 lines), the honest answer is "framework.css and Page.css were never asked to solve this; there is nothing to be duplicating."
- **The control-grammar reset (`.l42-ctl`, 13 lines) isn't an accidental duplicate — it's declared, in its own comment, as deliberately UNDOING framework's control grammar**, because no Figma master in the kit has hover/pressed/disabled/focus variants to match framework's box model against. Folding it in would re-import the exact thing it exists to remove.
- **The one near-exact duplicate in the component section is the table and code rules** (18 combined lines) — both read as "the same rule, retyped with `--l42-*` tokens instead of the framework ones." Those are the safest two rows to act on first if the proposal wants a quick, low-risk cut.

Script used for the mechanical split (rule boundaries, declaration counts, class census) lived in the session scratchpad only, not the repo, per the brief.
