Budget: $20.

# Scale page: finish the rebuild (Lew42 v3, Figma)

Load the `minion` skill first, then the `figma:figma-use` skill before your first `use_figma` call. Parent: `mastermind-finish-cutouts-scale`. Card: `/framework/ai/2026/11/30/finish-the-cutouts-and-scale-pages-in-fi/`.

## Where things are
- Figma file Lew42 v3 `JYGQX0WaBO4HcGMZTkL2rx`, Scale page `1:6`. A cloud agent rebuilt it part-way and was killed.
- Design repo `C:\Code\lew42\design` (already pulled). Read first: `handoff/2026-11-30/README.md`, `handoff/2026-11-30/briefs/figma-rules-BRIEF.md`, `handoff/2026-11-30/briefs/TRAPS.md` (Scale-mode traps: type scales with the mode, FILL-height buttons keep old heights after a step-down, Button master `2:130` is fixed 56 high and HUG is safe on its instances).
- `handoff/2026-11-30/scale/`: the build scripts (`head.js`, `s1.js`, `A.js`…`D.js`, `*_body.js`) and screenshots `s1.png`…`s7.png` (the progression; s7 is where it stopped). The "before" shots: `ui-buttons-228-1082.png` and `archive-scale-old-228-1085.png` (node ids `228:1082`, `228:1085` suggest the old content already sits on another page).

## The owner's asks for this page
1. Show everything about scale, **mobile-first**, at the three Scale modes: Mobile 500 / Default 1000 / Desktop 1920 (the mode on a container changes padding, gap and type).
2. **No colour permutations** (no Light/Dark or colour variants repeated per size).
3. **The top card's background must not match the page's** background.
4. **The Button set moves to the UI page** (the page formerly named Inputs; rename it "UI" if it is still "Inputs"). Move, don't copy; instances elsewhere must keep working.
5. **A buried master "Card"** on this page: find who uses it (`getInstancesAsync()`, and remember it also counts instances nested inside other components' instances) before touching it. If used elsewhere, leave it where it is or move it only to a page where its instances still resolve, and say what you found.

## Steps
1. Screenshot the current page root first and compare it with `s7.png`. Write down in one list what s7 shows that is missing or broken now, and what the asks above still need.
2. Finish it, reusing the handoff scripts where they fit.
3. Screenshot the result (whole page, then each mode's section at 0.5–1.0 scale with crops on action rows) and look at every image: overflow, voids, clipped text, buttons sticking out.

## Figma rules (all of them hold)
- Use the direct `mcp__figma__*` tools (load with ToolSearch: create_session, use_figma, get_screenshot, get_metadata). Do not claim the file in Servex: other agents (icons-photo3d, sofia-props, scenes-fix, and the Cutouts agent on `235:504`) write other pages right now. Touch only the Scale page, the UI/Inputs page (for the Button move) and the Archive page.
- **Never switch pages** (`setCurrentPageAsync` drags the owner's view): `const p = await figma.getNodeByIdAsync("1:6"); await p.loadAsync();`.
- One auto-layout root per page, no Sections. Bind tokens (`section-fill`, `card-fill`, `panel-border`, `pad`, `gap`, `text-gap`, `size/*`) and the file's text styles (h1…small). No forced Color Mode on screens or cards.
- Figma allows about 10 calls a minute and 200 a day for the whole account, shared with the other agents: batch into few large scripts; aim under 40 Figma calls.
- Screenshots: `get_screenshot`, curl the URL to a file in your session folder, Read it.
- Non-destructive: old things go to the Archive page, never deleted. A script that throws is rolled back.

## Report back (to your parent, one screen, `report.md` in your session folder)
Node ids made, moved or archived; the screenshots you checked (paths); the s7-vs-now list and what you fixed; who uses the Card master; anything left open. Log progress as `log` lines in your own `session.jsonl`. If you add a trap worth keeping, append one line to `handoff/2026-11-30/briefs/TRAPS.md` and commit it in the design repo by exact path (never `git add .`, never push, never stash). Never kill or restart a dev server; never drive the owner's browser tabs.
