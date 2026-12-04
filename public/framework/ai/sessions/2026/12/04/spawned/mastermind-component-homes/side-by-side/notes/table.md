# table (old `ui/table` = `DataGrid.table`, new `L42Table`)

**Verdict: merge. Keep the old density and header; carry over `align:"end"` per column and node cells.** Not a pure twin: `ui/table` is a 5-line static `<table>` that lives in `ext/DataGrid`; `DataGrid.plain`/sortable grids are a separate thing with no L42 twin.

- **Seen:** `table-500-light-old.png` is compact with bold shaded headers, rows read as a table. `table-500-light-new.png` is airy: tiny grey headers, thin rules, 40px+ rows, so 4 rows fill what old does in 2. New needs a card around it to look right, old does not.
- **Features:** new has per-column `align:"end"` and any node as a cell (pill, avatar). Old has a `num` class (right-aligns numbers) and function cells. Both take plain strings.
- **Edge cases:** long text wraps in both. Empty row: old draws an empty bordered row, new an empty row with a rule. Wide table (7 cols at 500px): both clip the last column with no scroll wrapper (a gap in both; carry a horizontal-scroll wrapper over).
- **A11y:** both are a real `<table>` with `th` in `thead`; neither sets `scope` or a caption. Same.
- **Users:** old `ui.table` has about 6 callers (census); new `L42Table` has none outside `lew42/` and design-repo pages.
- **Caveat:** did not check the DataGrid sortable view, which is the heavier old component.
