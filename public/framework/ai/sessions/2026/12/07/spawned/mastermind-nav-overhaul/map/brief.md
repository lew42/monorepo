# Brief: census of page/layout modes and resizable column systems

Budget: $4. Load the `minion` skill first. The owner's request, in its own words, is in the card at `public/framework/ai/sessions/2026/12/08/cards/page-and-nav-map-app-mode-resizable-colu/`.

Your job is to find facts; you don't design anything. Two repos are involved: `C:\Code\lew42\design` (design.localhost) and `C:\Code\lew42\monorepo` (its site and `public/framework/`). Search with Grep/Glob scoped to those two repos only, never `find /`. Skip `node_modules`, `.git`, `public/framework/ai/sessions/**` (they are logs) and `assets/`.

## Deliverable

One file: `census.md` in this folder, at most about 2 screens long. Write no other files, and don't edit any code.

### Part A: page and layout modes

List every way a page decides its frame: centred band vs full width, site nav bar vs none, a shell or app layout, Miller or column explorers, sidebars, drawers, the full-width toggle, and page-level fields read from `page.jsonl` (e.g. `width`). For each one, give:

- **name**: what it's called in the code or readme;
- **where**: `path:line`;
- **what it does**, in one line;
- **live or stale**: live means a page uses it today, so name one URL that uses it. Prove it by finding the import or usage; don't guess. If nothing uses it, say "stale (no users found by grep for X)";
- **overlaps**: anything else in the list that does the same job.

Start points:

- design: `public/app.js` (`page_width`, `site_bar`, `NAV`), `public/styles.css`, `public/parts/` (ColumnExplorer.js, Artboard.js, Generation.js), `docs/process/pages.md`, `docs/ui-kit/`;
- monorepo: `public/framework/core/Shell/`, `core/Layout/`, `core/Sidebar/`, `core/App/`, `ext/drawer/`, `/layouts/` (find its folder), `public/framework/lew42/`, any "miller" or "columns" code, and the nav experiments (grep "nav" in folder names under `public/framework/lew42` and `design/public`).

### Part B: resizable and draggable column systems

Grep both repos (case-insensitive) for: `resiz`, `drag`, `splitter`, `split`, `miller`, `columns`, `gutter`, `grip`. For each distinct system (not each hit), give:

- its path;
- what it does;
- who uses it (one or two `path:line`s);
- whether it's reusable: a standalone import with a documented API, or welded to one page.

Then rank the top 3 candidates for "a three-column app layout with draggable left and right columns, widths remembered" and say why in one line each. `core/Shell/Shell.js` + `ext/grip` is the expected answer; confirm it or beat it with evidence.

Two numbers must agree: the count of systems in your Part B list, and the count you state at the top of Part B.

## Rules

Never kill or restart the dev server, never drive the owner's browser tabs, never `git stash`, and never write the owner's name. Log progress as `log` lines in your task.jsonl. When done, end your turn with one line naming the census file.
