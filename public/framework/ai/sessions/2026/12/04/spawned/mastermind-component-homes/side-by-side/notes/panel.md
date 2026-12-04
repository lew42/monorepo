# panel (ui/panel vs L42Panel)

**Verdict: not a pair. Keep both, under different names.** The old `ui-panel` is a framed dialog (head, body, foot with right-aligned actions, optional raised shadow). The new panel is a Figma-style properties panel: flush rows split by lines, collapsible sections with a caret, optional per-section checkbox and header icon buttons. The report's "17 twins" was wrong here.

- **Seen:** [500 light old](shots/panel-500-light-old.png) vs [new](shots/panel-500-light-new.png): old is a clean confirm dialog with a clear primary action; new is an inspector with expand/collapse and no foot or actions row.
- **Features:** old: `reverse` action row, `raised`, hairlines. New: collapsible sections, checkbox in the header, icon actions.
- **Edge cases:** long body wraps on both. The new panel with no header and no sections is a bare box.
- **A11y:** new uses `details/summary` (keyboard and screen reader support for free) and a real checkbox: better than the old, which has no collapse at all. Old header close is an icon-only button with no `aria-label` in the demo.
- **Users:** old: `ui-panel` appears in the ui/dialog demo, ux/Content plan and AITask shots, no other code. New: design repo page.jsonl only.
- **Carry over:** the new collapsible `details` section is the one to adopt as the framework's accordion (see accordion).
