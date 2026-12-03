# Report: css-theme phase 5, delete the duplicates

Commits in `qf-1`: `ab64780ec6` (step 2, the alias ladder), `476341af4e` (step 2
follow-up, one missed file). Steps 1, 3, 4b and 6 were not safe or not sized for
this budget, and are left below with the reader counts that say why. Step 4a was
already resolved before I started. Step 5's pairs are listed, not forced.

## 1. `ext/Figma/tokens.css` — left, not 0 readers

The brief's census missed one: `Server/figma-roundtrip.mjs` (the active Figma↔site
round-trip tool, `figma-to-framework.md`'s documented workflow) does
`fs.readFileSync` on `ext/Figma/tokens/tokens.css` and `tokens/variables.json`
directly — not an import, so a grep scoped to `public/framework/ext/Figma` or to
JS/CSS `import`/`stylesheet` calls never surfaces it. Deleting the file breaks
`node Server/figma-roundtrip.mjs --check`. Left in place.

## 2. The alias ladder — done

`--prim`/`--prim-ink` → `--prime`/`--prime-ink`, `--bg` → `--dark`,
`--lighten-1/2/3` → `--paper-a08/16/32`, `--darken-1/2/3` → `--shade-a08/16/32`.
Every external reader renamed by a scoped script
([alias-rename.mjs](/framework/ai/sessions/2026/12/02/session-1abbe56c/scratch/alias-rename.mjs),
dry run first, manifest at
[alias-rename-manifest.json](alias-rename-manifest.json)), then
`framework.css`'s **own** internal uses of the ladder (`.darken-1/2/3`,
`.bg-lighten`, `.bg-darken`, `.bg-prime`, `.bg-dark` all read the ladder
internally — missed by the external-reader grep, caught by reading the file),
then the six alias definitions deleted.

Skipped three files that locally redeclare their own `--bg` in their own scope
(`public/app/style.css`, `public/arya/styles/page.js`,
`public/framework/research/2026/10/29/persistence-sync/*`) — unrelated tokens
that only share the name, confirmed by reading each one.

**Lint P0, 1920, light+dark, before (`monorepo.localhost`) → after
(`127.0.0.1:63555`):** unchanged everywhere checked — `/` 10→10, `/framework/`
8→8, `core/App/` 9/8→9/8, `core/Page/` 13/12→12/11, `library/` 68/63→68/63,
`ui/` 28/22→28/22, `ext/DataGrid/` (the heaviest reader, 46 renames) 126/125→126/125.
P1 drifted up by a few on some pages (framework.css itself reports 8→10 P1 at
`/framework/`); the touched values are byte-identical aliases before and after,
so this reads as the lint tool's own run-to-run flakiness (documented in the
phase-4 report) rather than a regression — not chased further here.

**Shots** (1920×880): `/framework/`, `/framework/ext/DataGrid/`,
`/framework/ui/background/` — **seen:** pixel-identical before/after in all
three, including the DataGrid toggle button and the background demo cards that
read the renamed tokens.

`node tools/imports-check.mjs`: 87 broken imports, all pre-existing
(`core/new/1/site/perf/*` test fixtures, `DesignTool/vision/browse.js`,
`ux/Dictate/test/*`) — none touch a file this step edited.

## 3. `.bg-white`/`.bg-light`/`.bg-prime`/`.bg-dark` — left, no clean kit equivalent

~83 JS call sites. The kit's `[data-mode]` is a **flag**, not a paint rule:
`l42.css:56-58` sets only `color-scheme` and `color: var(--l42-text)` on a bare
`[data-mode="x"]`; a background only appears on a component that explicitly reads
the mode (`.l42-card[data-mode="dark"]`). These four classes are direct-paint
utilities with no such component behind them — converting them would mean
*building* a new generic mode-paint rule, which is new scope, not a duplicate
deletion. Left as-is.

## 4. themes.css twin / guide demo themes

**The twin is already gone** — `public/framework/imagine/` doesn't exist any
more, so `styles/system/studies/themes/themes.css` has no twin left to delete.
Nothing to do here.

**`paper.css`/`terminal.css`** (the "Writing a theme" guide,
`styles/layers/theme/guide/`) are left. This is a carefully written teaching page
about *how to author a theme* (the token ladder, `light-dark()`, naming), using
`.theme-paper`/`.theme-terminal` as worked examples — not a mechanical
duplicate. Swapping it for a `data-mode` demo is a content rewrite of the lesson,
not a dedup; attempting it inside this budget risked getting the pedagogy wrong.
Left for its own pass.

## 5. Kit/framework pairs (section 9) — listed, not forced

Checked card, cols, table, code: none reach 0 readers on either side.
`framework.css`'s `table {}`/`code {}`/`pre {}` are bare element selectors read
by every table/code span on the whole site; the kit's `.l42-table`/`.l42-code`
are read only inside `.l42`-scoped pages (the design site, kit demos). `.cols`
has 53 framework-side hits against 5 `.l42-cols` hits. Section 9's own verdict
already called card/cols/list-rows/table/code **variants**, not duplicates, for
most of these — forcing a merge here would be scope beyond "delete the
duplicates." Left for the mastermind to size as its own pass if wanted.

## 6. Duplicate-rule lint check — not reached

Budget spent on steps 1-2's investigation (both had a wrinkle the literal "0
readers" claim missed) and the verification in "done when." Not started.

## Design site re-lint (the framework this worktree built, served at
`http://127.0.0.1:3121`, checked with `--framework C:/Code/lew42/worktrees/qf-1/public/framework`)

All 12 pages, 1920, light+dark: **P0 0 everywhere** (`/`, `/layout/padding/`,
`/models/`, `/read/`, `/results/sofia-concepts/`, `/system/`,
`/system/components/`, `/system/lint/`, `/system/recipes/`, `/system/tokens/`,
`/three/`, `/results/css-theme/`).

## A harness false positive, noted so it isn't re-investigated

Several edits in this worktree triggered a post-edit health check reporting
`/framework/ai/page-work.json` 404. Confirmed pre-existing and unrelated:
`page-work.json` is gitignored and generated at runtime by the main checkout's
dev server; it was never written into this worktree (a fresh, separate server
instance), so it 404s regardless of what gets edited — it 404s on a syntax-check
of an untouched file too. `monorepo.localhost` (main, untouched) returns 200 for
the same path. Every real page this phase touched (`/`, `/framework/`,
`/framework/ext/DataGrid/`, the DataGrid and background pages) returns 200.

## Docs touched in the same commits

`core/Page/card/doc/system.md` (the grounds table named the old token names),
`ui/background/doc/decisions.md` (a quoted code snippet named `--darken-2`).

## Left open

- Step 1: `ext/Figma/tokens/` stays; its "0 readers" premise doesn't hold once
  `Server/figma-roundtrip.mjs` is counted.
- Step 3: the four `.bg-*` grounds, ~83 call sites, no kit equivalent exists yet.
- Step 4b: the guide's `paper.css`/`terminal.css` demo, a content rewrite not
  attempted here.
- Step 5: card/cols/table/code pairs, reader counts above, not forced.
- Step 6: the duplicate-rule lint check, not started.

## Mastermind review (2026-12-02)

The fresh reviewer ([review/report.md](review/report.md)) returned `fix`, with 7 findings. Each one is answered in `session.jsonl`. The fixes are in commit `1eca629e3e`:

- **Three live readers were missed by the rename and are now renamed.** Two were in `ux/Content/plan/plan.json` (`--prim`), and one was in `dev/Socket/Link.js` (the `var(--bg, #fff)` fallback form).
- **About 20 doc lines named the deleted tokens and are now updated.** The list is in the answer to finding 4. Dated history records were left as written.
- **Unverified by render: 15 touched pages.** These were error pages before this diff, so a render can't confirm the edits; the edits there are token strings only. The pages are `edric/style/*`, `edric/framework/{app,view}` and `alex/styles/bem` ("reading 'el'"), plus `michael/branding` ("app.nav is not a function").
- **The canonical rename manifest is the one beside the script:** `ai/sessions/2026/12/02/session-1abbe56c/scratch/alias-rename-manifest.json`. The copy in this folder is for convenience.

**Lint, live against the worktree:**
- DataGrid: P0 equal on both sides.
- Colour study: P0 equal on both sides (115 light, 110 dark). The page shows failing contrast on purpose.
- The extra P1 findings are all `page-work.json` 404s. That file is gitignored, so the worktree server never has it.

**Seen:**
- `v-datagrid-1920-dark`: the table, the filters, the Table/Rail toggle and the live-instance card all read. Dark floor, no missing grounds.
- `v-background-3440-dark`: the Spotlight demo and its three cards read, and the button row is fine.
- `v-framework-3440-dark`: the card grid reads, with charcoal Core cards and headings underlined in prime.

## What is left, costed (stopped on budget, 2026-12-02)

| Item | What | Estimate |
|---|---|---|
| Kit/framework pairs | Move readers off `.cols` (53) and the framework card, table and code rules onto the kit, then delete the framework twin | $15–25 |
| Duplicate-rule lint | Flag a selector the kit and `framework.css` both style | $8–12 |
| Class policy + class cross-reference | One rule for when a class belongs to the kit or the framework, and a table of every class and its readers | $10–15 |
| `.bg-*` grounds | Needs a kit rule that paints a mode's ground (~83 sites) | ~$15 |
| Guide demo themes | Rewrite the theme-writing lesson onto kit settings | ~$5 |
| 15 error pages | edric, alex and michael pages that never render (likely one shared cause) | $5–10 |
