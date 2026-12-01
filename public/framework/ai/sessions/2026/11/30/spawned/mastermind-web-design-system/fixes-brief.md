# Fixes batch: the owner's first read of /system/ (Dec 1)

Budget: $4. For: mastermind-web-ds-layouts. Your fence: `monorepo public/framework/lew42/*`, design repo `public/styles.css`, and the design pages `public/system/components/`, `rules/`, `tokens/`, `layouts/` (their page.jsonl, written with `node .claude/hooks/append.mjs`, never by hand). NOT `public/system/page.jsonl` (the index: the parent is rebuilding it now).

The owner's words were relayed by voice; their essence:

1. **Panel type hierarchy** must match Figma Panels (page 182:2, master `Panel · Properties` 182:864, file JYGQX0WaBO4HcGMZTkL2rx): panel title > section header > field label, each a clear step. Read 182:864 with `get_metadata` + one `get_screenshot` (read-only; never switch Figma pages), copy the sizes and weights into `L42Panel` / `L42PanelSection` / `L42Field` CSS.
2. **No dead buttons.** Drop every `more_horiz` (⋯). A generic menu is a hamburger (`menu`). Keep `+` only where it obviously adds something. A button that does nothing should do something or not be there (the components and layouts pages use `more_horiz` in panel `actions` and in the buttons row).
3. **Reading measure:** text runs 60–80 characters wide; cap prose at about 65ch everywhere (`.l42-t` body text and section/card text in l42.css; page prose in design `public/styles.css`). At 3440 wide the body ran full width.
4. **Placeholder token:** add `--l42-placeholder` (light and dark) so `L42Image` with no src is clearly visible in both modes (today it nearly vanishes). Note it in `lew42/readme.md` as a proposed Figma variable.
5. **Files button** (the design site's top-left "Files" button) sits at an odd distance from the page H1; align it with the H1's left edge and rhythm (design `public/styles.css`).
6. **Open button:** label at the left, chevron at the right (space-between) when a button has a `trail` icon and is `full` or in a card's actions; make it a rule in `L42Button`.
7. **Shots at 1440 and 3440 too:** add both widths to design `tools/system-shots.mjs`, run it, look at every shot (light and dark), fix clipping/overflow.

Update `lew42/readme.md` for whatever changes. Commit by exact path in each repo (monorepo: `public/framework/lew42/...`; design: the files you touched). Never kill or restart the dev server, never drive the owner's tabs, never `git stash`, never push. When done: one log line in your session.jsonl and end your turn (that reports to the parent).

## Addendum (voice-app, Dec 1, overrides scope)

The owner refocused: the index only for now; the goal is a MINIMAL set of components that always work together with zero broken layouts (wrong tokens, centred text with the chevron jammed next to it, panels laid out badly). Fewer parts, all solid, all features present. So:

8. **Primary button text shadow:** Figma's Primary mode applies the effect style `Shadow/On prime` to the label (find its exact value with `get_variable_defs` / `get_design_context` on Button 2:130 in Primary mode). The web Save button (card with image placeholder, Cancel/Save) lacks it. Add it to `.l42-ctl[data-role=primary]` (or however L42Button marks primary).
9. **Feature audit, Figma vs web:** for each master (Button 2:130, Field 68:16, Toggle 85:22, Row 68:54, Card 186:564, Panel Header 141:315, Panel Section Header 68:40, Panel · Properties 182:864, plus Checkbox, Radio, Tab, Pill, Icon Button, Image, Image Card on page 195:154), list every variant, property and effect in Figma and whether the web twin has it. Write the table as `public/framework/lew42/doc/figma-audit.md` (one row per feature: Figma, web, fixed?). Fix every missing one you can within budget; the rest stay as rows marked open with why.
10. Drop 7 (shots at 1440/3440 for all pages) to the components page only; the parent shoots the index.

Budget is now $7.
