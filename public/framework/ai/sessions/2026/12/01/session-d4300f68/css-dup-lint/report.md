# CssDupCheck: a static duplicate-rule and raw-value check

A new class, [`CssDupCheck`](/framework/lew42/lint/CssDupCheck.mjs), beside `l42-lint`. It reads `.css` source text directly (a brace-walking regex scan, `Server/OwnCSS.mjs`'s own style — no postcss, no new dependency), never a rendered page, so it costs nothing per merge. Two checks, both P1 for now, exactly as the css-theme plan asked:

- **Duplicate / near-duplicate rules** — a rule a branch adds whose declarations exactly equal, or differ by only one, a rule already somewhere else in the repo's CSS.
- **Raw colour / raw px size** — a hex/`rgb()`/named colour or a `px` size written directly into a component rule under `public/framework/**`, instead of a `var(--…)` token. `framework.css` and the token files are exempt, and so is any local `--custom-property` declaration.

`data-scale` (P0) was already built in phase 1 (`LintChecks.js`) — not duplicated here.

Docs: [`lint/readme.md`](/framework/lew42/lint/readme.md), "CssDupCheck". Wired into `Server/merge.mjs` right beside the existing lint gate (report-only, fails open, never blocks — see "Gate wiring" below).

**Its own CLI, not a `lint.mjs` flag:** `lint.mjs`'s whole shape is one URL × widths × modes, headless-browser args; this check takes git refs and a file list instead, nothing in that argument grammar fits it, and jamming a second, unrelated argument model into one file would make both harder to read.

## Counts (re-run after the review's fixes below)

**Full-repo census** (`node public/framework/lew42/lint/CssDupCheck.mjs --census --top 10`, ~2.3s):

- 10,114 rules parsed across 331 `.css` files.
- **78,413** duplicate/near-duplicate pairs (was 369,973 before finding 2's fix — a near-duplicate now only counts when both rules have ≥3 declarations, since a 1–2-declaration rule matches dozens of unrelated ones by coincidence; an exact duplicate still counts at any size). The table below is sorted by declaration count regardless, so a 20+-declaration match is never a coincidence.
- **1,776** raw colour/px findings in component rules (almost all `1px solid var(--line)`-style hairline borders — real per the letter of the plan, and exactly the "P1 now, P0 once the old pages are bridged" case the plan names). **Before this is ever raised to P0: decide whether a `1px` border is exempt outright, or gets its own `--hairline`-style token — otherwise the P0 the owner's plan asks for is almost entirely this one noisy case, not a real find.**

**One real branch diff**, as a sanity check that the merge-gate path works (`node public/framework/lew42/lint/CssDupCheck.mjs --diff 2c9521fe2d^ ba5354f9ef`, the css-theme-phase-4 fix commits): 2 changed `.css` files, 0 dup findings, 0 raw findings — correct, because the only literals that commit touches sit inside `--custom-property` declarations (token definitions with a literal fallback, e.g. `--dark-bg: var(--dark, #17161a);`), which are exempt by design, not missed.

**Reading `head` off disk instead of `git show` (finding 4):** the same `--diff` command above, timed before/after `merge.mjs`'s new `onDisk: true` path (the merge worktree already has `head` checked out, so `CssDupCheck.diff()` reads the repo's ~330 other `.css` files straight off disk instead of one `git show head:f` each): **7,982ms → 179ms**, a ~45× speedup. The CLI itself still defaults to `git show` (it can be pointed at a `head` the working tree doesn't actually hold); only `merge.mjs`'s own call passes `onDisk: true`.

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

Added to `Server/merge.mjs`, right beside the existing lint-gate block: on a branch whose `changed` files include a `.css` file, it dynamically imports `CssDupCheck` **inside** the `try` (so a syntax error in that module can never take `merge.mjs` down with it), runs `CssDupCheck.diff(dir, mergeBase, head, cssChanged, { onDisk: true })`, times it, and prints any P1 findings with `console.warn` — the same try/catch-and-warn "fails open" pattern as the lint gate; it can never refuse a merge today (both checks are P1). Not run end-to-end through a real `merge.mjs` invocation (that would mean actually merging a branch, which this role never does); verified with `node --check Server/merge.mjs` and by exercising `CssDupCheck.diff()` directly against a real commit range (above, and the timing run).

## Core test

`public/framework/lew42/lint/CssDupCheck.test.mjs` — 20 checks against tiny in-memory CSS strings (no git, no browser), ~50ms: an exact duplicate (declaration order swapped, counts at any size), a differs-by-one below the 3-declaration floor (not reported) and at the floor (reported), a two-declaration-different non-match, a rule nested three deep through `@layer` + `@media`, a `@keyframes` block confirmed skipped, a raw hex/named-colour/px rule, a `--custom-property` declaration confirmed exempt even though it holds a raw px value, a clean token-only rule, the disk-read branch (`read()` with `ref=null`), and the review's same-file copy-paste probe (`added_rules()` with a stubbed `read()`: base has one rule, head has it twice plus one brand-new rule → exactly the pasted-again one and the brand-new one count as added, never the unchanged one). `node public/framework/lew42/lint/CssDupCheck.test.mjs` → `PASS (20 checks)`.

## Review fixes (2026-12-02)

A fresh review (`review.md`) found 3 real bugs and 7 polish notes; all 10 are fixed, see `session.jsonl` for the point-by-point replies:
1. `added_rules()` now counts signatures as a multiset (occurrences, not "seen at all") — a rule copy-pasted onto a second one already in the same file is caught; probed in the core test above.
2. Near-duplicates floored at 3 declarations (pairs dropped 369,973 → 78,413; see Counts).
3–10. `Servex/doc/landing.md` now links this check; `merge.mjs` reads `head` off disk (45× faster, timed above) and imports `CssDupCheck` dynamically inside its own try; the CLI's `--diff` computes its own merge-base; the readme's "described below" → "above"; the `SKIP` comment no longer claims it exempts the theme files (that's `TOKEN_FILES`); the stray `files.jsonl` line is reverted; this section and the hairline note above answer 8 and 9.

## Everything committed

Worktree `qf-2` (`C:\Code\lew42\worktrees\qf-2`), branch `worktree/qf-2`, commit `254a98068` (first landing) plus a second commit for the review fixes above. Files: `public/framework/lew42/lint/CssDupCheck.mjs`, `CssDupCheck.test.mjs`, `readme.md`, `files.jsonl`, `Server/merge.mjs`, `Servex/doc/landing.md`. Never merged — this report names the branch for the parent (`mastermind-css-theme`) to land.

## One caveat, filed and left open

Writing this task's files tripped the health-check hook on an unrelated pre-existing 404: `/framework/ai/page-work.json` (derived by `Server/page-ai-cost.mjs` from `public/framework/ai/tasks.json`, which `Servex/asks/tasks.js` writes as a background job — neither file exists yet in this freshly-provisioned worktree, and neither is something `CssDupCheck.mjs` touches or depends on). `/framework/` itself still answers 200. Logged in this task's `task.jsonl`; left for Servex's own background job rather than hand-run from here.
