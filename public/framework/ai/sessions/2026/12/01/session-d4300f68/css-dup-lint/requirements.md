# l42-lint: a static duplicate-rule check

Budget: $10. Model: Sonnet, effort high. Parent: mastermind-css-theme. Card: `css-and-theme-one-simple-system`.

Load the `minion` skill first, then the `code` and `css` skills.

## The ask

The owner approved this in the CSS/theme plan (section 10, "Catching a duplicate before it lands", in `C:/Code/lew42/design/public/results/css-theme/page.jsonl`):

> A static check in l42-lint, run by the same merge gate.
> - It normalises every rule's declarations and flags a new rule whose declarations equal an existing class's, or differ by only one (P1: "use `.x` instead").
> - It flags a raw colour or a raw px size in a component rule (P1 now, P0 once the old pages are bridged).
> - It flags any `data-scale` (P0 from phase 1).
> - It is a script, so it costs nothing per merge, unlike asking an agent to look.

l42-lint lives in `public/framework/lew42/lint/` (`L42Lint.mjs`, `LintChecks.js`, `lint.mjs`, `readme.md`, `L42Lint.test.mjs`). Read its readme first. Check whether the `data-scale` P0 already exists (phase 1 may have added it); don't build it twice.

## Shape

- **Static, over files, not a page.** It reads CSS files (and `<style>` text if cheap), not a rendered page. A good home is a new class `CssDupCheck` in `public/framework/lew42/lint/CssDupCheck.mjs`, with a CLI flag on `lint.mjs` (say `--css <files or a git diff range>`), or its own small CLI beside it. Your call; say which and why in the report.
- **"New" means in the diff.** The merge gate cares about rules a branch adds. So the check takes a list of changed CSS files (or a `git diff` range) and compares their added rules against every other rule in the repo's CSS. A full-repo run (every rule against every other) is a second mode for a census; report its counts, but it must not fail a merge.
- **Normalise:** lowercase property names, sort declarations, collapse whitespace, ignore comments. "Equal" means the same set of declarations. "Differs by one" means one declaration added, removed or changed.
- **Raw values:** a hex, `rgb()`, `hsl()` or named colour, or a `px` size, in a rule under a component folder (`public/framework/**` except `framework.css` itself and the token files). Tokens (`var(--…)`) are fine. P1 for now.
- **Wire it into the gate.** Find where `Server/merge.mjs` runs lint (its lint gate, see `Servex/doc/landing.md`, "Lint gate"). Add the static check on the branch's changed CSS files: P1 findings print and do not block; a P0 blocks, the same as the page lint. If wiring it into `merge.mjs` is more than a few lines, keep the CLI, document the one command, and log the wiring as a follow-up in this folder's `session.jsonl`.
- **A core test:** extend `L42Lint.test.mjs`, or add `CssDupCheck.test.mjs`, with tiny CSS strings: an exact duplicate, a differs-by-one, a raw colour, a clean rule. Under 1 s.

## Done when

- The check runs on a branch diff and on the whole repo. Write both counts in `report.md`, plus the top 10 duplicate pairs from the full run, as a table: file:line · file:line · declarations.
- Spot-check 3 of those pairs by opening the files, and say they are real.
- The core test passes.
- The lint readme says what the check does and the one command to run it, in the same commit.
- Everything is committed by exact path in your own worktree (`take_worktree`). Never merge; tell your parent the branch name.

## Never

Never kill or restart the dev server, never drive the owner's tabs, never stash (diff instead), never push, never hand-write JSONL (use the log tool), and never write the owner's name in a file.
