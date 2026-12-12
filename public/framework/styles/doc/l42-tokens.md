# The `--l42-*` tokens: what is left, why, and where they should live

An audit (2026-12-12, research only, no code changed here). Short answer: **34 `--l42-*` tokens still
exist**, all defined in one file, [`lew42/l42.css`](../../lew42/l42.css). Two of them, `--l42-pad` and (2026-12-12) `--l42-gap`,
are now aliases of framework tokens. The rest stayed because, on 2026-12-01, Figma was made the source
of truth for the kit's colours, and the framework was bridged to read the kit's names instead of the
other way round. **Recommendation:** make Lew42 a theme layer that sets the framework's own token names
(`--prime`, `--ink`, `--pad`, `--gap`…), keep `--l42-*` only as temporary aliases, and then retire them
([below](#4-recommendation-a-lew42-theme-layer-in-the-frameworks-own-names)).

**TokenSync's write is off** (the owner, 2026-12-12): the design repo's `tools/tokens-gen.mjs --apply` now
refuses and exits 2 (design `e3d8fed`). It was always run by hand: no hook, Servex job, npm script,
watcher or scheduled task calls it. `tokens-diff.mjs`, the `/system/tokens/` page and `tools/status.mjs`
only read, and still work. `l42.css` itself is unchanged.

## 1. What exists today

| | Count | Where |
|---|---|---|
| `--l42-*` tokens defined | **34** | all in `lew42/l42.css` (558 lines); nowhere else in either repo |
| …of those, written by TokenSync (between `tokens:begin`/`tokens:end`) | 16 | 7 flat (`prime dark error ok warn tint squeeze`) + 9 light/dark colours (`text muted section-fill card-fill lighten darken panel-border on-color link`) |
| …hand-written, outside the generated block | 18 | the scale: `s pad gap size-0-5 … size-4 h1 h2 h3 h4 small text-gap`, plus `on-prime`, `placeholder` |
| Defined but never read | 4 | `--l42-ok`, `--l42-warn`, `--l42-tint`, `--l42-lighten` (they come from Figma; nothing uses them) |
| Read but never defined | 20 | per-component knobs set inline by the `L42*` classes, each read with a fallback (`--l42-z`, `--l42-ratio`, `--l42-n`, `--l42-av`, `--l42-floor`, `--l42-shell-side`, `--l42-s-min/-max`…). They are local variables, not design tokens. |
| `var(--l42-*)` uses, monorepo code (css/js/mjs/html) | **309** | `l42.css` 290 · the rest of `lew42/` (L42 classes, lint) 11 · outside the kit **8** (`framework.css` 7, `core/Page/Page.css` 1) |
| `var(--l42-*)` uses, design repo code | **466** in 21 files | `parts/Artboard.js` 56, `parts/Generation.js` 52, `owls/owls.css` 31, `browse/browse.css` 26, `models/models.css` 25, `three/character.html` 23, `tools/index2-page.mjs` 21, `layout/padding/padding.js` 14… |

The busiest tokens (monorepo): `size-0-5` 25, `s` 23, `prime` 21, `size-1-5` 20, `size-1` 19, `text` 18,
`panel-border` 18, `muted` 18, `size-0-75` 15, `pad` 14, `gap` 13, `card-fill` 13, `darken` 11.

**The main consumers:**
- **The kit itself.** `l42.css`'s component rules (`.l42-card`, `.l42-stack`, `.l42-table`…) and the `L42*` view classes in `lew42/`.
- **The whole monorepo site, through the colour bridge.** `/app.js` puts the `l42` class on `.app`, and `framework.css`'s `--prime`, `--dark`, `--ink`, `--subtle`, `--surface`, `--line` and `--wash` read `--l42-prime`, `--l42-dark`, `--l42-text`, `--l42-muted`, `--l42-card-fill`, `--l42-panel-border` and `--l42-darken` (`framework.css:248-273`), each with its old literal as the fallback.
- **The design site.** 466 direct uses. [LAYOUT-LAW](../../../../../design/docs/ui-kit/LAYOUT-LAW.md) law 6 names `--l42-pad`, `--l42-gap`, `--l42-text-gap` and `--l42-size-*` as *the* space tokens.

## 2. History: what was planned, what was done, what was left

| Date | What | Result |
|---|---|---|
| 2026-12-01, css-theme phase 1 (`538fce0913`) | Colours become one `light-dark()` block. Figma's three Scale modes are removed, and the scale becomes one container-unit block. | Done. `--l42-s` follows the screen with the **same formula** as the framework's body font-size (`framework.css:393`). |
| 2026-12-01, token sync ([mastermind-token-sync](/framework/ai/sessions/2026/12/01/spawned/mastermind-token-sync/)) | Figma variables become the source of truth: design repo `TokenSync` plus `tokens-diff` and `tokens-gen` write the colour block of `l42.css`. | Done. This **fixed the `--l42-*` names in place**: they are the mapping target. |
| 2026-12-01, phase 1b (`3e61b535b3`) | "One pad token": `--l42-pad`'s formula is lifted into `framework.css` as `--pad`. | Done. `--l42-pad: var(--pad)` is now an alias. `--l42-pad-min`/`-max` were deleted. **The gap was left out on purpose:** the brief covered pad only ([sizing.md](sizing.md)). |
| 2026-12-02, phase 4, the bridge (`9095f052d2`) | The framework's old colour names read the kit. The `theme-lew42` theme is deleted. | Done, **in the direction framework → kit**, so the kit's names became load-bearing for the whole site. `--gap`/`--flow` were *not* switched to `--l42-gap`: the formulas differ and no measurement pass had been done ([decisions.md](decisions.md), phase 4). |
| 2026-12-02, phase 5 | Delete the duplicates. | Only the framework's own alias ladder went (`--prim`, `--bg`, `--lighten-1..3`…). Nothing `--l42-*` was removed. |
| 2026-12-04, [component-homes](/framework/ai/sessions/2026/12/04/spawned/mastermind-component-homes/report.md) | Plan: "no Lew42 or l42 names in the framework". Fold `l42.css` into `framework.css` under framework names, drop the size ladder (small steps become `em`, 3 and 4 become pad/gap), and make Figma optional. About $10–15. | **Proposed, never commissioned.** No commit since does any of it. |
| 2026-12-08, design repo [token audit](../../../../../design/docs/process/token-audit-2026-12-08.md) | Cramped cards on the design site: hand-rolled parts pad with `--l42-size-1` (a text unit) instead of `--l42-pad`. | Built more design-site code *on* `--l42-*`. |
| 2026-12-12 | TokenSync's write turned off (the owner). | Done (design `e3d8fed`). |
| 2026-12-12, [gap-pad-unify](/framework/ai/sessions/2026/12/12/spawned/mastermind-gap-pad-unify/) | Migration step 2, one gap. | Done: `--l42-gap: var(--gap)`, the framework's formula ([sizing.md](sizing.md#the-one-gap)). |

**Why they still exist.** TokenSync did not regenerate deleted tokens. It only ever wrote the 16 colour
names, and it last ran on 2026-12-01. The `--l42-*` tokens survived for five reasons:
1. The condense work was split into phases, and only pad was in scope.
2. Making Figma the source of truth pinned the kit's names, so the bridge was built to read them rather than replace them.
3. `--gap` and `--l42-gap` were left apart until someone measured them (done 2026-12-12: `--l42-gap` is now an alias of `--gap`).
4. The fold that would remove them (component-homes) was planned and costed but never started.
5. Meanwhile, the design repo grew to 466 direct uses, and its LAYOUT-LAW tells new code to use them.

## 3. Overlaps and conflicts with the framework tokens

| Kit token | Framework token | Relationship | Conflict? |
|---|---|---|---|
| `--l42-pad` | `--pad` `calc(clamp(1rem, 4cqi, 4rem) * var(--size))` | alias (`var(--pad)`) | None, except the `.l42-cols > *` exception, which sets `--pad` itself (`l42.css:100`, mirrored by `framework.css`'s `.cols > *`). |
| `--l42-gap` | `--gap` `calc(clamp(1em, 1.5cqi - 0.3em, 2.4em) * var(--size))` | alias (`var(--gap)`), since 2026-12-12 | None now. Before, the kit had its own `clamp(1rem, 2.5cqi, 3.75rem)`: 40px against 19px in a 1600px container. The framework's formula won ([sizing.md, The one gap](sizing.md#the-one-gap)). A cols column still overrides `--l42-gap` to `size-2` (32px at 1920). |
| `--l42-s` | body `font-size` (`framework.css:393`) | **same formula, written twice** | No difference in value, but two copies can drift. |
| `--l42-size-0-5 … -4` (lengths: `--l42-s` × N) | `--size` (a unitless multiplier: 0.75 / 1 / 1.5) | **same word, different meaning** | Yes, in naming: `--size` scales pad/gap/flow, while `--l42-size-1` is a length. The kit also borrows `size-0-5`/`size-0-75` as radius, because Figma has no radius variable. |
| `--l42-text-gap` | `--gap-25…70` / `--flow` | similar jobs | Different scale (`--l42-s` vs `--gap`). |
| `--l42-h1…h4`, `--l42-small` | the framework's six font-size levels ([theme.md](theme.md)) | two type ramps | Yes: the kit's h1/h2 shrink with `cqi`, the framework's levels don't. |
| `--l42-prime`, `-dark`, `-text`, `-muted`, `-card-fill`, `-panel-border`, `-darken` | `--prime`, `--dark`, `--ink`, `--subtle`, `--surface`, `--line`, `--wash` | the framework **reads** the kit (bridge) | The direction is backwards: the base layer depends on a design-system class (`.l42`) being an ancestor. The literal fallbacks differ from the kit's values (`--prime` falls back to `#FF6157`, while the kit has `#ff7950`), so a box outside `.l42` gets a different orange. |
| `--l42-on-prime`, `--l42-link` | `--prime-ink` (`color-mix` of prime with 30% black) | three answers to "orange text" | Yes: `--l42-link` is `#de3400`, and `--prime-ink` computes to a different darker orange. |
| (none) | `ext/Figma/tokens/tokens.css` (v2 `fig-*`) | a third, older token set | Kept alive by `Server/figma-roundtrip.mjs` (phase 5 report §1). |

## 4. Recommendation: a Lew42 theme layer in the framework's own names

**Options, ranked:**

1. **A Lew42 theme that sets the framework's tokens (recommended).** The framework owns the names (`--prime`,
   `--ink`, `--surface`, `--pad`, `--gap`, the type levels) and neutral defaults in `framework.css`. Lew42 is
   one stylesheet in `@layer theme` that only assigns values, for example `.l42 { --prime: #ff7950; --ink: light-dark(...) }`.
   This is what the framework's own [theme guide](../layers/theme/guide/readme.md) already says a theme is:
   "a class that sets tokens, nothing else". It also matches the rule "what belongs in the framework: only
   what every project can use".
   *Wins:* one vocabulary; the base layer no longer depends on `.l42`; a second look stays possible; Figma can still feed it.
   *Costs:* the TokenSync mapping table changes (Figma `text` → `--ink`), and 466 + 309 uses need renaming behind aliases.
2. **Fold everything into `framework.css`** (the component-homes plan). Lew42's values *become* the framework's
   defaults, and there is no theme seam.
   *Wins:* the fewest files.
   *Costs:* every project that uses the framework gets Lew42's orange and Montserrat whether it wants them or not, and a Figma sync would write into the framework core itself.
   Better than option 1 only if Lew42 is, and always will be, the only look.
3. **Keep things as they are.** Zero cost now, but two vocabularies stay, the bridge stays backwards, and
   the type ramp and the size ladder keep two answers each.

**What TokenSync becomes:** a **diff-only check** (it already is, now that the write is off). If Figma stays a
source, its writer targets the theme file in framework names. If not (component-homes: "Figma optional"),
the CSS is the source, and the diff only reports drift for whoever edits Figma.

**Migration path** (each step a small, revertible merge, with lint P0 0 on `/framework/`, `/system/` and the design site):

| Step | Change | Rough cost |
|---|---|---|
| 0 | TokenSync write off. | done |
| 1 | **Flip the colour bridge.** Move the 16 colour values into a theme block in framework names, inside `lew42/` (keep `l42.css` or rename it to `lew42/theme.css`). Give `framework.css` plain neutral defaults again. Leave `--l42-text: var(--ink)`-style aliases so nothing breaks. Delete the 4 unread tokens. | $3–5 |
| 2 | **One gap.** Done 2026-12-12: the framework's formula won, `--l42-gap: var(--gap)`, the same as pad. Measured at 400/1920/3440 on 8 pages, lint unchanged ([sizing.md](sizing.md#the-one-gap)). | done |
| 3 | **One type ramp.** `--l42-s` → the body size (`1rem` at the root, or a named `--text`). Map `--l42-h1…small` onto the framework's six levels, keeping the `cqi` shrink if the measurement agrees. | $3–5 |
| 4 | **Retire the size ladder** (component-homes): `em` steps inside controls, pad/gap for spacing, and a real `--radius` token. | $10–15 |
| 5 | **Rename call sites** with a dry-run script and a manifest (`tools/move.mjs`-style): monorepo first (309), then the design repo (466), then update LAYOUT-LAW law 6. | $3–5 |
| 6 | Delete the aliases once `git grep 'var(--l42-'` is empty in both repos. Point TokenSync's mapping (or retire it) at the theme file. | $1–2 |

**Order note:** steps 1 and 5 together already remove the backwards dependency. Steps 2–4 are the condense
work the owner thought had happened, and each needs its own measurement, because the formulas differ.

Sources: this note's task log, [session.jsonl](/framework/ai/sessions/2026/12/12/spawned/mastermind-l42-tokens-audit/session.jsonl). Counts come from `git grep` (2026-12-12, monorepo `3596fef367`, design `e3d8fed`).
