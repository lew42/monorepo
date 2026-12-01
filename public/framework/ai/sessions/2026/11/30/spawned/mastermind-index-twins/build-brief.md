# Brief: web twins of Figma Index and Index 2

Budget: $25. Load the `minion` skill first, then the `page` and `css` skills. Card: `public/framework/ai/sessions/2026/11/30/cards/figma-index-and-index-2-on-the-web-plus/`. Parent: mastermind-index-twins (log in your own task, it reads it).

## The ask (the owner, Dec 1)

"Once I see a page in Figma and then in the browser and they're identical, it's like, oh okay, this works." Build two web pages that are identical to two Figma pages, section by section:

- **/system/index-1/** = Figma **Index** (page `0:1`, root `56:2121`): three 1920 sections side by side: 500 Preview `31:887`, 1000 Preview `41:500`, 1920 Preview `41:766`.
- **/system/index-2/** = Figma **Index 2** (page `82:1914`, root `82:1915`): four columns of 1920 sections. Column 1: Layout `82:1916`. Column 2: Color `82:2349`, Lists `82:3029`, Double Wide `86:4591`. Column 3: Text `82:2534`, Media `82:3789`. Column 4: Inputs `82:2676`, Panels `184:2309`, 1920 Layouts `82:3918`.

Same sections, same order, same titles. Each section is one frame on the L42 Board (`is: "board"`, zoomed to fit, never reflowed) with Open in Figma to its node (the board does that from `figma`). Use `col` so the board's columns match Figma's.

## What you have (no Figma calls: you have no Figma budget; everything is cached)

- Figma shots, true size: `C:/Code/lew42/design/public/system/figma/<node>.png` (e.g. `31-887.png`). LOOK at each before building it.
- Figma layer trees with exact pad, gap, fill variable, Scale/Color modes and text styles: `<node>.tree.txt` beside them; the format is in that folder's `readme.md`. These numbers are the spec: a section is `pad=80 gap=60` on `darken`, a 500 card `pad=42 gap=28`, a 1000 card `pad=64 gap=32`, and so on.
- The model to copy: Index 3's twin, `C:/Code/lew42/design/tools/index3-page.mjs` → `public/system/page.jsonl` (read its first-line comment for how to rebuild). Write `tools/index1-page.mjs` and `tools/index2-page.mjs` the same way; each page is a folder `public/system/index-1/` with a `page.js` like `public/system/page.js` and its `page.jsonl`.
- Images: `public/system/img/` has the photos Index 3 uses. Where Figma shows a photo, use the closest one there. The 1920 Layouts section shows static pictures of screens: crop them from `82-3918.png` (Python + PIL is installed) into `public/system/img/layouts/`.
- The components: monorepo `public/framework/lew42/` (its `readme.md` first: the props, Scale and Color modes, the Watch out list). The design repo's `public/framework` is a link to the monorepo's main tree, so a component edit is live on design.localhost at once.

## Rules

1. **Build only from L42 components.** When a twin needs something the components lack (a swatch row, a type specimen, a table row, a carousel, a stat band, a tree row), add it to the component, never as page-only CSS: build it as a prop or a child of the right component, then make it the component's default if it is what Figma's master does. A new component only when no existing one is that thing (one class per file, named for the file, listed in the readme's table). Each component change keeps `node public/framework/lew42/L42.test.mjs` passing and adds an assert for the new prop.
2. **Don't break Index 3.** `/system/` and `/system/components/` use the same components. After every component change, shoot `/system/` at 1920 and compare with `C:/Code/lew42/design/public/system/shots/index-1920-light.png`; anything that moved is a bug you fix.
3. **Figma may be wrong; don't copy a mistake.** If a section breaks a rule on the Rules page (`design/docs/ui-kit/rules.md`, and `/system/rules/`), build the correct version and write the difference as a `log` line starting `FIGMA NEEDS A LOOK:` (node, what, which rule). Two I already saw: the 1920 Preview `41:766` has its content at x=85, 1750 wide (the pad says 80, so 1760), with a purple outline; and in 1920 Layouts the "3.1 · Music" shot has no picture. Never edit Figma.
4. Never kill or restart the dev server, never drive the owner's tabs, never `git stash`. Commit by exact path: framework files in the monorepo on `compliance/dev` (`git add <paths>`, never `-A`: other agents work in that tree), design-repo files in `C:/Code/lew42/design` (`git pull --ff-only` before, `git push` after). Update `public/framework/lew42/readme.md` in the same commit as any component change.

## Order

1. Index 1 first (3 sections, small): build, shoot 1440, 1920, 3440, light and dark (`node tools/system-shots.mjs` style; add `index-1` and `index-2` to its `PAGES` with those widths), look at every shot, commit, log a line. Tell the parent by ending your turn with one line.
2. Then Index 2, one column at a time, committing after each column.
3. A twin check is being built in parallel (`/system/twins/`, `tools/twin-check.mjs`, by another minion). When it exists, run it on your sections and fix the web side until each section's score is small; log each section's score.
4. A layout linter may appear at `monorepo public/framework/lew42/lint/` (mastermind-layout-law). If it exists, run it on your pages and fix what it flags.

## Done means

Both pages open at design.localhost/system/index-1/ and /system/index-2/, every section beside its Figma shot looks the same (same boxes, same padding and gaps, same type, same fills), shots at 1440/1920/3440 light and dark committed, `figma-map.json` status for the two pages set to `live` (or `partial` with a note of what is left), component readme current, and a `log` line per section with its twin score.
