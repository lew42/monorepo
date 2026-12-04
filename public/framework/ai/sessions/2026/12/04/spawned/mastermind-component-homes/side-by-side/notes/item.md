# row + item (old `ui/row`, `ui/item` vs new `L42Item` in `L42List`)

**Verdict: merge. Keep the old native `<details>` tree and the plain `ui-row`; carry over from L42Item the `value`, `sub`, `swatch`, `avatar`, `toggle`/`check` slots and the ellipsis.** `row` and `item` collapse into one component, and the old `row` is only 4 lines of CSS.

- **Seen:** `item-500-light-old.png` and `item-500-light-new.png` look about equal once the new side gets Page.css: same row height, hover ground, caret and icons. Old long text wraps in a `ui-row` but ellipsises in `ui.item`; new always ellipsises (no wrap unless the list has `wrap`). Dark (`item-500-dark-*`) is fine on both.
- **Broken in new:** `L42Item` has no layout of its own. Its row (`display:flex`) comes from core `Page.css` (`.page-row`), so outside a Page app it renders as a stacked column (icon above label above value; shown by the first shot I took, `harness` without Page.css). The harness now loads Page.css for this pair only. A link row also draws the default orange underline when `.page-row` is absent.
- **Features:** new has value, sub-label, swatch, avatar, switch, checkbox, chevron, selected, flush and `data-state` specimens. Old has a real expand/collapse tree with no script (`<details>`), nested to any depth, an end menu button with `aria-label`. New's tree is only indentation and a caret icon (`depth`, `caret`): the caller must wire open/close itself.
- **Edge cases:** empty label renders an empty row on both. Long text: see above.
- **A11y:** old `ui.item` is a real `<a>`, `<summary>` or `<button aria-label="more">`; keyboard open/close is free from `<details>`. New is an `<a>` or a plain `<div>` (no role, not focusable unless a link); `toggle` sets `role="switch"`.
- **Users:** old: `ui-row` 10 files, `ui.item(` 11 files. New: `L42Item` 2 files outside `lew42/`, but 480 `list` and 51 `item` nodes in the design repo's page.jsonl.
- **Caveat:** did not test deep-nested or 1000-row lists.
