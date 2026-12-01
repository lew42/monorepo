# Figma vs web: a feature audit

One row per master checked against its web twin (file `JYGQX0WaBO4HcGMZTkL2rx`). Read with the Figma MCP, read-only, on 2026-11-30 — `get_metadata` for structure, `get_design_context` for text styles, colours and effects. Not every variant of every master was opened (the budget was $7 for this whole batch, Figma reads included); rows not independently opened this pass say so and carry the owner's words or the existing `lew42/readme.md` as their source instead of a fresh Figma read.

| Figma master | Feature | Web twin | Fixed? |
|---|---|---|---|
| Button `2:130` (Primary, `195:168`) | Label, trail icon (`chevron_right`) | `L42Button` `label`, `trail` | ✅ had it |
| Button · Primary | Effect "Shadow/On prime" on the label: `0 1px 1px #00000033`, `0 0 5px #0000002e` | missing | ✅ **fixed** — `l42.css` `.l42-button.l42-ctl[data-role="primary"]` now carries the `text-shadow` |
| Button | Secondary (default), Danger, Ghost roles; icon-only; full-width | `L42Button` `role`, `data-icon-only`, `data-full` | ✅ had it (not reopened in Figma this pass; matches `docs/ui-kit/lew42-v3.md` in the design repo) |
| Button, trail icon | Label left / icon right once the button is wider than its content | centred always | ✅ **fixed** — `[data-trail][data-full]` and `.l42-buttons > .l42-button[data-trail]` now `justify-content: space-between` |
| Icon Button `68:75` | Icon-only button, active = darken fill | `L42Button` with no `label` (`data-icon-only`) | ✅ had it |
| Panel Header `141:315` | Title (Bold, **caps**, `size/h4` ≈ 0.875×, full-opacity text) + up to 2 Icon Button actions, bottom border, min-height `size/4` | `L42Panel` title used the same "label" style as every other row | ✅ **fixed** — `.l42-panel-head > .l42-t` now sets `font-size: var(--l42-h4)`, `letter-spacing: 0.07em`, `text-transform: uppercase` (padding and min-height already matched) |
| Panel Header | Actions default to "add" + "more_horiz" in the master | `more_horiz` opened nothing | ✅ **fixed** — dropped from both `page.jsonl` instances in the design repo; the comment in `L42Panel.js` now says "menu", never "more_horiz" |
| Panel Section Header `68:40` | Caret (swaps `expand_more` / `chevron_right`), title (Bold, `size/1`, not caps), optional checkbox, optional action | caret (css-rotated, no icon swap), title, optional action; **no checkbox** | ✅ **fixed** — `L42PanelSection` takes a `check` prop now (a checkbox between the title and the action); the caret still rotates in CSS rather than swapping icons (same visual result, left as is) |
| Panel · Properties `182:864` | Header + 3 sections (Frame: paired W/H fields; Auto layout: a 3-icon-button direction row + 2 toggles; Effects: collapsed, "+") | matches section-for-section in the Components page's "Panel" demo | ✅ had it, except the Auto layout section's 3-icon-button "direction" row, which the demo never built | ⬜ open — a demo-only gap (the `Icon Button` component itself exists and is used elsewhere); low value, not built this pass |
| Field `68:16` | Input, textarea, select-look, password, date; leading/trailing icon | `L42Field`: `rows` (textarea), `type`, `icon`, `trail` — the class comment already says "as Figma's Field does" | ✅ had it (not reopened in Figma this pass) |
| Toggle `85:22` | On/off switch | `L42Toggle` / `.l42-switch` | ✅ had it |
| Row `68:54` | Icon or avatar, label, sub, value, chevron, toggle | `L42Item` | ✅ had it |
| Card `186:564` | Pad + gap, optional image (edge-to-edge or `side`), kicker/title/text, buttons | `L42Card` | ✅ had it |
| Checkbox `195:218`, Radio `195:227` | Checkbox and radio states | `L42Check` with `radio: true` | ✅ had it |
| Tab `195:202` | A tab, active state | `tabbar`'s `tabs` | ✅ had it |
| Pill `195:181` | A small rounded label/status chip | **no web component** | ⬜ open — the index rebuild (`mastermind-web-design-system`) is adding `L42Pill.js` right now; not duplicated here |
| Image `195:239` | Placeholder box, grayscale photo by ratio | `L42Image` | ✅ **fixed this batch too** — the placeholder was barely visible (`--l42-darken`, a 5% tint); now `--l42-placeholder` (light `#e3e3e3`, dark `#ffffff1f`), a proposed token with no Figma match yet |
| Image Card `195:265` | A Card with a bleeding image | `L42Card` with `image` | ✅ had it |

## Not opened this pass (open, with why)

- **Board, Code block** (Figma page `195:154` lists no such specimens; they came up in the parent's coordination message for the index rebuild, not this audit's master list) — out of this audit's scope; the index rebuild owns them.
- **Exact Field variant styling** (input vs. textarea vs. date border/background per state) — not reopened in Figma this pass; trusted from the existing `L42Field.js` comment and `docs/ui-kit/lew42-v3.md*, both written when the dump was read on 2026-11-30. Worth a dedicated pass if a specific Field looks off in a shot.
- **Panel · Properties "direction" row** (3 Icon Buttons for layout direction) — the component exists, the demo doesn't build this specific row; low value, left for whoever next touches the Panel demo.

*docs/ui-kit/lew42-v3.md lives in the design repo, not here.
