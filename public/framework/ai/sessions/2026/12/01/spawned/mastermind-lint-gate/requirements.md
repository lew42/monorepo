# Lint gate: no landing may add a layout-law P0

The owner's goal (2026-12-01): "we never again have any layout issue." The [layout law](../../../../../../../../../design/docs/ui-kit/LAYOUT-LAW.md) and the [l42-lint checker](/framework/lew42/lint/) exist; rules alone have failed before, so the checker becomes part of how agents land web work.

1. **A landing gate.** When an agent lands (merges, or closes a task) work that changed web pages (page.js, page.jsonl, CSS or View code under `public/` in the monorepo, design or a new starter repo), run l42-lint on the affected pages at 1000 and 1920, plus 500 for pages under `/system/`.
   - Block only on NEW P0s compared with the base (a regression check: legacy monorepo pages must not block unrelated work).
   - Report P0 and P1 in the close record.
   - Hook into Servex's landing check and `close_task` (Servex/doc/task-loop.md, landing).
   - Fast: only the changed pages; skip when no web file changed.
2. **Agent rules:** one line in the monorepo `agents.md` and in the design and starter READMEs: "Before reporting web work, run l42-lint on the pages you changed; P0 must be 0", with the exact command.
3. **Starter:** lew42/starter gets `npm run lint`, running l42-lint against its own `<name>.localhost`. Pushed.
4. **Tests:** a P0 regression blocks, a legacy P0 does not, no web change means no run. Restart Servex if needed and confirm it came back.

Monorepo `compliance/dev` cannot be pushed right now (GitHub push protection): commit locally, never rewrite history. design and starter push normally.
