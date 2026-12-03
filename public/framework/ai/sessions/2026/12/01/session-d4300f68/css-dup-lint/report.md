# CssDupCheck: a static duplicate-rule and raw-value check

A new class, [`CssDupCheck`](/framework/lew42/lint/CssDupCheck.mjs), beside `l42-lint`. It reads `.css` source text directly (a brace-walking regex scan, `Server/OwnCSS.mjs`'s own style — no postcss, no new dependency), never a rendered page, so it costs nothing per merge. Two checks, both P1 for now, exactly as the css-theme plan asked:

- **Duplicate / near-duplicate rules** — a rule a branch adds whose declarations exactly equal, or differ by only one, a rule already somewhere else in the repo's CSS.
- **Raw colour / raw px size** — a hex/`rgb()`/named colour or a `px` size written directly into a component rule under `public/framework/**`, instead of a `var(--…)` token. `framework.css` and the token files are exempt, and so is any local `--custom-property` declaration.

`data-scale` (P0) was already built in phase 1 (`LintChecks.js`) — not duplicated here.

Docs: [`lint/readme.md`](/framework/lew42/lint/readme.md), "CssDupCheck". Wired into `Server/merge.mjs` right beside the existing lint gate (report-only, fails open, never blocks — see "Gate wiring" below).

## Counts

**Full-repo census** (`node public/framework/lew42/lint/CssDupCheck.mjs --census --top 10`, ~3s):

- 10,114 rules parsed across 331 `.css` files.
- **369,973** duplicate/near-duplicate pairs. Most of this is small (1–2 declaration) rules like `display: flex;` matching each other by coincidence — not a useful finding on its own, which is why the table below is sorted by declaration count (a 20+-declaration match is never a coincidence).
- **1,776** raw colour/px findings in component rules (almost all `1px solid var(--line)`-style hairline borders — real per the letter of the plan, and exactly the "P1 now, P0 once the old pages are bridged" case the plan names).

**One real branch diff**, as a sanity check that the merge-gate path works (`node public/framework/lew42/lint/CssDupCheck.mjs --diff 2c9521fe2d^ ba5354f9ef`, the css-theme-phase-4 fix commits): 2 changed `.css` files, 0 dup findings, 0 raw findings — correct, because the only literals that commit touches sit inside `--custom-property` declarations (token definitions with a literal fallback, e.g. `--dark-bg: var(--dark, #17161a);`), which are exempt by design, not missed.

## Top 10 duplicate/near-duplicate pairs (full repo, by declaration count)

| a | b | declarations | kind |
|---|---|---|---|
| `research/2026/10/29/persistence-sync/persistence-sync/app/app.css:12` (`:root:not([data-theme="light"])`) | `...app.css:20` (`:root[data-theme="dark"]`) | 26 | duplicate |
| `styles/system/studies/themes/themes.css:27` (`.theme-press`) | `imagine/design/themes/themes.css:27` (`.theme-press`) | 22 | duplicate |
| `styles/system/studies/themes/themes.css:59` (`.theme-phosphor`) | `imagine/design/themes/themes.css:59` | 22 | duplicate |
| `styles/system/studies/themes/themes.css:90` (`.theme-bloom`) | `imagine/design/themes/themes.css:90` | 22 | duplicate |
| `styles/system/studies/themes/themes.css:122` (`.theme-oled`) | `imagine/design/themes/themes.css:122` | 22 | duplicate |
| `styles/system/studies/themes/themes.css:153` (`.theme-riso`) | `imagine/design/themes/themes.css:153` | 22 | duplicate |
| `imagine/blogx/blogx.css:369` (`.blogx-toggle`) | `layouts/labs/blogx/blogx.css:369` | 14 | duplicate |
| `imagine/screens/screens.css:193` (`.screens-peek`) | `layouts/labs/screens/screens.css:196` | 14 | duplicate |
| `imagine/blogx/blogx.css:33` (`.page.blogx`) | `layouts/labs/blogx/blogx.css:33` | 13 | duplicate |
| `ext/Panel/flow.css:17` (`.panel-flow-bar button.panel-flow-btn`) | `ext/drawer/drawer.css:79` (`.drawer .drawer-x`) | 12 | near-duplicate (1 declaration) |

(All paths above are relative to `public/framework/`, except `imagine/` and `layouts/` which sit under `public/`.)

## Spot-checked (3 of the 10, by opening the files)

1. **`styles/system/studies/themes/themes.css` vs `public/imagine/design/themes/themes.css`** — diffed lines 27–58 of both: byte-identical. A design-study file was copied whole into `/imagine/` for a demo; real duplicate.
2. **`public/imagine/blogx/blogx.css:369` vs `public/layouts/labs/blogx/blogx.css:369`** (`.blogx-toggle`) — the only difference is a trailing comment (`/* the control's own em, never a page ramp - 2026-09-06 nav-fat */`); comments are stripped before comparing, correctly, since the declarations themselves are identical. Real duplicate, same copied-file situation as #1.
3. **`ext/Panel/flow.css:17` vs `ext/drawer/drawer.css:79`** — two unrelated components (a panel's flow bar, a drawer's close button) that both hand-built the same "1.7em square icon button" rule; `drawer.css`'s only extra declaration is `flex: 0 0 auto;`. This is the genuinely useful finding the plan asked for: two different authors reaching the same shape by hand instead of sharing one class.

## Gate wiring

Added to `Server/merge.mjs`, right beside the existing lint-gate block (~15 lines, well under the "keep the CLI" fallback the brief allowed): on a branch whose `changed` files include a `.css` file, it runs `CssDupCheck.diff(dir, mergeBase, head, cssChanged)` and prints any P1 findings with `console.warn`, wrapped in the same try/catch-and-warn "fails open" pattern as the lint gate — it can never refuse a merge today (both checks are P1). Not run end-to-end through a real `merge.mjs` invocation (that would mean actually merging a branch, which this role never does); verified with `node --check Server/merge.mjs` and by exercising `CssDupCheck.diff()` directly against a real commit range above.

## Core test

`public/framework/lew42/lint/CssDupCheck.test.mjs` — 16 checks against tiny in-memory CSS strings (no git, no browser), ~50ms: an exact duplicate (declaration order swapped), a differs-by-one, a two-declaration-different non-match, a rule nested three deep through `@layer` + `@media`, a `@keyframes` block confirmed skipped, a raw hex/named-colour/px rule, a `--custom-property` declaration confirmed exempt even though it holds a raw px value, a clean token-only rule, and the disk-read branch (`read()` with `ref=null`). `node public/framework/lew42/lint/CssDupCheck.test.mjs` → `PASS (16 checks)`.

## Everything committed

Worktree `qf-2` (`C:\Code\lew42\worktrees\qf-2`), branch `worktree/qf-2`. Files: `public/framework/lew42/lint/CssDupCheck.mjs`, `CssDupCheck.test.mjs`, `readme.md` (documents the check + the one command), `Server/merge.mjs` (gate wiring). Never merged — this report names the branch for the parent (`mastermind-css-theme`) to land.

## One caveat, filed and left open

Writing this task's files tripped the health-check hook on an unrelated pre-existing 404: `/framework/ai/page-work.json` (derived by `Server/page-ai-cost.mjs` from `public/framework/ai/tasks.json`, which `Servex/asks/tasks.js` writes as a background job — neither file exists yet in this freshly-provisioned worktree, and neither is something `CssDupCheck.mjs` touches or depends on). `/framework/` itself still answers 200. Logged in this task's `task.jsonl`; left for Servex's own background job rather than hand-run from here.
