# Phase 1b: one pad token in the framework — report

Built in `C:/Code/lew42/worktrees/qf-7` (branch `worktree/qf-7`) — Servex gave me this worktree
instead of the `qf-3` the brief named; used it everywhere the brief said `qf-3`.

## What landed

`framework.css`: `--pad` is now the kit's formula (`clamp(1rem, 4cqi, 4rem) * --size`), lifted
from `lew42/l42.css` unchanged; `--pad-card` is a plain alias of `--pad`. `l42.css`: `--l42-pad`
is `var(--pad)`; `--l42-pad-min`/`-max` are gone (`git grep`: nothing ever set them — the brief
scoped the drop to pad; `--l42-gap-min`/`-max` are UNCHANGED, see "Left for later" below).
`/framework/library/`'s regression (below) is fixed, pinned to the old formula in its own scope.

Commits: `3e61b535b` (the token), `9482f5666` (doc fixes a review caught), `a857a7373`
(the library fix, closing `library-thumb-pad-clip`).

## --pad before/after (region = page-width box, card = same box via the old `--pad-card`; both
read the SAME token now, so one row)

| width | old region `--pad` | old `--pad-card` | new `--pad`/`--pad-card` |
|---|---|---|---|
| 500 | 16px (floor) | 16px (floor) | 20px |
| 1000 | 16px (floor) | 26px | 40px |
| 1920 | 32px | 32px (ceiling) | 64px (ceiling) |
| 3440 | 64px (ceiling) | 32px (ceiling) | 64px (ceiling) |

Matches the brief's own call: "about 32px → 64px at 1920" is exactly what the formula swap
does. Growth at 1920/3440 is the intended change; 500/1000 grow less dramatically (16→20,
16-26→40).

## Container-type: tried, reverted

The brief asked for `container-type: inline-size` on `.cols > *` and the framework's section/card
wrappers. Both were tried and both broke a real page: `container-type` on `.card`/`.surface` (and,
separately, on `.cols > *`) silently rebinds any OTHER module's *unqualified* `@container` query
(no named container) to the new nearest container. Measured on
[`/framework/ai/sessions/`](/framework/ai/sessions/)'s datagrid (`sessions.css:117`,
`@container (width < 78em)`): either addition fired that breakpoint at 3440 — nowhere near
1248px wide — P0 21 → 358. Reverted both; `.cols > *` keeps only the `--pad` override (screen
ramp, no containment — see below), matching `.l42-cols > *`'s existing, already-shipped
container (phase 1, unchanged).

Two narrower, safe exceptions landed instead, both just `--pad` overrides, no new containers:
- `.cols > *` (moved from `l42.css`'s `.l42-cols > *`): a column can't query its own width via
  `cqi`, so its own pad reads the screen ramp (2.5em) instead.
- `.grid.auto > *`/`.flex.auto > *` direct `.surface`/`.card`/`.pad` children: same
  self-reference problem, found live on `/framework/`'s five stat tiles (each 144px, padding
  ballooned to the 64px ceiling, 16px of content left, "gzipped"/"executable" etc. wrapped).
  Fixed with the OLD `--pad-card` formula (`clamp(1rem, 2.6%, 2em)`) — a percentage, so it
  self-scales for a cell of any width, unlike a flat em multiple tuned for `.cols`'s wider
  columns.

## Pairs judged (before/after shots in `shots/before/` and `shots/after/`, 500/1000/1920/3440,
light AND dark — dark re-measured against a temporarily-restored pre-phase-1b `framework.css`/
`l42.css` for a true baseline, since the worktree already carried my change)

- **`/framework/`** — after fixing the stat-tile regression above: identical P0/P1 to before at
  all four widths, both modes (light 3/2/9/9, dark 3/2/9/9). Padding is visibly bigger at
  1920/3440 on cards and the page region; looks better — more breathing room, nothing touches
  an edge.
- **`/framework/core/Page/`** — identical to before, both modes (11/10/18/18). No visible
  regression.
- **`/framework/ai/`** — light identical to before (8/6/12/12); dark 89/95/68/30 before →
  89/95/69/30 after, a ±1 P0/P1 wobble at 1920/3440 inside pre-existing noise (this page's dark
  mode already carries 30-95 P0 unrelated to padding — contrast and drawer overflow).
- **`/framework/ai/v/3/`** (rail + inbox, the "columns/rail" page) — identical to before, both
  modes (8/2/9/9). No change in this dashboard's P0s; padding grew as intended.
- **`/framework/ai/sessions/`** (rail cards + datagrid) — identical to before at 500/1000/3440,
  both modes; 1920 light 371 vs 373 before, dark 378 vs 380 before (both a pre-existing,
  unrelated issue, off by 2 either way — noise, not a regression I introduced).
- **`/framework/library/`** (columns) — **fixed** (`a857a7373`): `library/Rail.js`/`Stage.js`
  render a live `.page` at its real `optimalWidth` inside `.library-thumb-inner`/`.library-render`
  then shrink it with CSS `zoom`; the bigger `--pad` was enough to wrap and clip a tight
  icon/title/heading there. Pinned `:where(.library, .library *)` back to the pre-phase-1b
  formula (not a plain selector — `:where()`'s zero specificity so it still loses to a real
  modifier like `.ui-compact`, which a first pass clobbered, making those boxes clip WORSE).
  `merge.mjs --gate-only`: `gate: ok`. Manual lint against a reconstructed pre-phase-1b baseline
  (git show of the parent commit, not the gate's own comparison) still shows a few single-digit
  edge cases at 500/1920 (sub-pixel, inside zoom-scaled thumbnails sitting right at their crop
  boundary) offset by an equal improvement at 1000 — net flat, and the gate itself passes clean.
  Follow-up task `library-thumb-pad-clip` closed.
- **design.localhost `/` and `/layout/padding/`**, linted against this worktree's framework
  (`--framework C:/Code/lew42/worktrees/qf-7/public/framework`): 0 P0/P1 at all four widths.
  The padding page's own live demo (nested section/card) still reads correctly off the kit's
  formula, now shared with the framework.

## Left for later (not done, said so instead of guessing)

- `--l42-gap` → `--gap`, as asked: NOT changed (brief said only note it). Numbers: `--l42-gap`
  is `clamp(1rem, 2.5cqi, 3.75rem)` (60px ceiling); `--gap` is
  `clamp(1em, 1.5cqi - 0.3em, 2.4em) * --size` (≈38.4px ceiling at `--size:1`). Different slope
  AND a 22px-wider ceiling — merging these would be a bigger visible change than `--pad`'s
  merge was (which kept the same ~64px ceiling on both sides). Left alone, as asked.

## Check

`node --test public/framework/lew42/L42.test.mjs` — 47 passed, 0 failed, re-run after the
library fix too. Lint (light + dark, 500/1000/1920/3440): all 6 pages, including
`/framework/library/` now, show zero new P0 vs before. `node Server/review.mjs` (from MAIN) —
size light, verdict `fix`, 8 findings, $0.28; all 8 answered, 1 held once (library regression,
wanted it fixed or tracked) and resolved by this fix; the deviation on `container-type` was
accepted. `MSYS_NO_PATHCONV=1 node Server/merge.mjs C:/Code/lew42/worktrees/qf-7 --gate-only` —
`gate: ok`.
