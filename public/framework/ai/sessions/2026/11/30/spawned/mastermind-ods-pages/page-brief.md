# Brief: build ONE page of the Other Design Systems Figma file

Budget: $8 and **at most 22 Figma calls** (every `use_figma`, `get_screenshot`, `search_design_system`, `get_metadata` counts). The whole team shares about 200 Figma calls a day and 10 a minute; four pages and the overview must fit.

Load the `minion` skill first, then the `figma:figma-use` and `figma:figma-generate-design` skills (mandatory before `use_figma`; pass `skillNames: "figma-use,figma-generate-design"`).

## Read first (in this order, nothing else)
1. `C:\Code\lew42\design\handoff\2026-11-30\briefs\ods-SPEC.md`: THE spec (library keys, sections, sizes, step counting, report format). Its Figma session id is stale: use the one below.
2. `C:\Code\lew42\design\handoff\2026-11-30\briefs\TRAPS.md`: skim; the overflow, FILL/HUG and stale-layout traps matter here.

## Fixed facts
- File key `mbrmBzWyCVdvxwKj9OHkNo`. Figma `sessionId` `96a9eecf-aef0-43d3-aadb-e8a726922c19` on every Figma call.
- Pages already exist (made by the mastermind). Yours is named in your prompt. Ids: Simple Design System `5:2`, Material 3 `5:3`, Apple iOS `5:4`, Lew42 v3 `5:5`. Touch ONLY your page. Page 1 (`0:1`) is the mastermind's.
- Figma tools: use the `mcp__figma__*` tools directly. If you only have Servex's `figma` tool, call it with `force: true`, on your own page only (Servex's guard locks the whole file when any page is claimed).

## Rules (the owner's, non-negotiable)
- **Never switch pages.** No `figma.setCurrentPageAsync`, never assign `figma.currentPage`. Build off-page: `const page = await figma.getNodeByIdAsync("<your id>"); await page.loadAsync();` then append to it.
- **One auto-layout root per page, named `root`. No Sections.** Root = horizontal row of 1920-wide columns (gap 80, pad 80), each column a vertical stack of 1920-wide sections (gap 80). Aim about 6000 × 3000 (2:1), columns balanced.
- **Library instances only, never detached.** A plain frame you make yourself counts as a step and is listed in findings. No `createImageAsync`: the system's image placeholder, else a grey rectangle.
- **Build a whole section per `use_figma` call** (code under 50k chars). A rate-limit error: wait a minute, then continue.
- **Screenshot every section and look at each image** (`get_screenshot`, `maxDimension` 1600–2048 for a section; curl the URL to your scratchpad and Read it). Fix clipping, overflow, collapsed frames, text off the edge, buttons sticking out of their container. The owner has caught overflowing buttons before. Compare child bounds to the parent's content box (bounds minus padding), in code, before you shoot.
- Don't delete anything you did not make. Never print or commit keys or tokens.
- Lew42 v3 only: its library was last published Nov 19, so only that version imports. Note every gap that causes (a component, variable or style missing from the published version).

## Deliverables
1. Your page built as the SPEC says: Kit, Mobile ×3, Mid, Desktop ×2, Findings.
2. Report at `C:\Code\lew42\design\docs\research\other-design-systems\<slug>.md` (slug: `simple-design-system`, `material-3`, `apple-ios`, `lew42-v3`), in the SPEC's report format, **plus one summary table row** at the top with these columns, so the mastermind can stack the four side by side:
   `| System | Kit size | Panel (0 pad, 0 gap)? | Empty container stays open? | Steps M1/M2/M3 | Steps T1 | Steps D1/D2 | Total steps | Hand-made frames | Mobile→Desktop by | Light/Dark | Figma calls used |`
   Do not commit; the mastermind commits the design repo.
3. Log as you go in your own `task.jsonl` (`log` lines): page done per section, calls used.
4. Final reply (one screen): page id, root id, root size and ratio, section ids, total steps, calls used, anything you could not fix.

Never: kill or restart the dev server, drive the owner's browser tabs, `git stash`, switch Figma pages.
