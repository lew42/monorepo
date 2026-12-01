# Figma: the selected Bottom Tab passes contrast

Budget: $5. Load the `minion` skill, then the repo's `figma` skill, then `figma:figma-use` (mandatory before any `use_figma`). Your parent is `mastermind-system-polish`; log in your task's `session.jsonl`.

**The owner's goal (Dec 1):** a design system that "works and works well, always", with Figma and web as twins.

## The problem

In Lew42 v3 (file key `JYGQX0WaBO4HcGMZTkL2rx`), page **Kit additions · Dec 1** (`304:2`), the **Bottom Tab** component set `304:91`, variant Selected=True: the small label is the prime orange (`#ff7950`) on white, about 2.6:1. Layout law 6 needs 4.5:1 for small text. The prime icon fails too (3:1 is the floor for an icon).

The web twin already fixed this with a token: `--l42-link` (monorepo `public/framework/lew42/l42.css:61-76`): **`#de3400` in Light (4.57:1 on white), `#ff8863` in Dark (4.52:1 on the dark section fill)**. The web colours the selected tab's icon AND label with it.

## The fix (make Figma the twin of that)

1. In the file's colour variable collection that has the Light/Dark modes (the one the kit binds to, named "Color Mode" in the earlier report), add a variable **`link`** (match the naming style of the collection's existing variables, e.g. if they are `prime`, `text`, `muted`, call it `link`; if grouped, put it beside `prime`) with Light `#de3400`, Dark `#ff8863`, and a description: "Prime as text or icon on a page background: passes 4.5:1. Web twin: --l42-link." If a variable with that role already exists, reuse it.
2. In Bottom Tab `304:91`, variant Selected=True: bind the label's text fill and the icon's fill to `link`. Change nothing else (the size, the font, the unselected variant all stay).
3. Check the demo instance of Tab Bar · Bottom on the same page still shows the selected tab in the new colour (instances inherit; only fix one that has a local override of the old colour).
4. One `get_screenshot` of the Bottom Tab set and one of the Tab Bar · Bottom demo, in Light and in Dark if the page has a Dark demo. Save them as PNG in `shots/` beside this brief and look at them.

## Rules

- **At most 10 Figma MCP calls in total, batched** (one `use_figma` can read and write many nodes). `create_session` counts.
- **Never switch the current page** (no `figma.setCurrentPageAsync`, no `figma.currentPage = …`): reach nodes with `figma.getNodeByIdAsync`.
- Change nothing outside the Bottom Tab set and the one new variable.
- Write the result to your task log: the new variable's id, the nodes you rebound, the measured contrast (compute it from the hex values), the shots, and the number of Figma calls used.
- Don't touch `public/framework/lew42/improvements.jsonl`; the parent closes that improvement.
- Never drive the owner's browser tabs. Don't write the owner's name anywhere.
