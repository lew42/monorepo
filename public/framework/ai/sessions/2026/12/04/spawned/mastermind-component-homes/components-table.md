# Component table: every module in ui/, ux/, ext/ and lew42/

Short answer first: [report.md](report.md). This is the full table behind it.

How the columns were made (a script, not memory): `Real users` counts files that import the module or name its `/framework/<tier>/<name>` path, in the monorepo (`public/`, `Server/`, `Servex/`), the design repo and the starter repo. It leaves out catalogs, audits, the library listing, tests, session logs and the module's own folder, so a module only listed in an index counts as "none (docs only)". `Page` means the module's own demo page was opened in a headless browser at 1200px on 2026-12-04: `loads` is a page with content and no console error from the module; it says the demo renders, not that every behavior works. Overlaps and Actions are my reading of each module's readme and first lines of code, not a line-by-line review. The `Proposed home` words are explained in the report: `lew42` (the one design system), `ux`, `ext`, `ai`, `dev`, `archive`.

Counts: 34 ui entries (31 components, 3 record-only folders), 23 ux, 43 ext, 29 lew42 files.

## ui/

| Module | What it is | LOC | Tests | Real users | Page | Overlaps | Action | Proposed home |
|---|---|---|---|---|---|---|---|---|
| ui/accordion | one-open-at-a-time panels, no JS | 91 | 0 | 1 framework pages, 3 site | loads | L42PanelSection (partial) | Port the 3 paging-demo users, then archive | lew42 |
| ui/ai | record folder, no code | 0 | 0 | none (docs only) | no page | - | Move records to ai/, delete the empty folder | ai |
| ui/alert | callout with a coloured edge | 83 | 0 | 1 framework pages | loads | none | Port to lew42 as L42Alert | lew42 |
| ui/avatar | initials or photo circle, stacked ring | 87 | 0 | 3 code, 1 framework pages | loads | L42Avatar | Archive | lew42 |
| ui/background | colour, pattern, tiled icons, glow behind content | 537 | 0 | 1 design | loads | L42Image (partial) | Park in ext/ (1 design user) | ext |
| ui/badge | small pill label | 82 | 0 | 3 framework pages | loads | L42Pill | Archive | lew42 |
| ui/card | .card page (four grounds, nesting) | 211 | 0 | 1 code, 5 framework pages, 1 site | loads | L42Card | Keep the .card CSS until pages move; archive the demo | lew42 |
| ui/controls | buttons, selects, fields, tabs as one box | 257 | 0 | 1 code, 1 framework pages, 2 site | loads | L42Button, L42Buttons, L42Field, L42Toggle, L42TabBar | Archive | lew42 |
| ui/crumbs | breadcrumb trail | 81 | 0 | 1 code, 1 framework pages, 1 site | loads | none | Port to lew42 as L42Crumbs | lew42 |
| ui/datagrid | markup for a data-grid table | 48 | 0 | none (docs only) | loads | ext/DataGrid, L42Table | Fold into ext/DataGrid | ext/DataGrid |
| ui/decision | a question, option cards, chosen one marked | 147 | 0 | 1 code | loads | none | Move to ai/ (task pages' Decisions tab is the only user) | ai |
| ui/dialog | modal on native dialog | 102 | 0 | 3 framework pages | loads | none | Port to lew42 as L42Dialog | lew42 |
| ui/doc | record folder, no code | 0 | 0 | 1 code, 2 framework pages, 1 site | no page | - | Leave (records) | - |
| ui/field | label, input, hint | 65 | 0 | 3 framework pages | loads | L42Field | Archive | lew42 |
| ui/icon | frame, button and rail around icon() | 224 | 0 | 1 code, 1 framework pages, 1 page.jsonl | loads | L42Button (icon only), L42View.icon() | Archive; keep icon() itself in core | lew42 |
| ui/item | icon and name row (ui.item) | 256 | 0 | 6 code, 3 framework pages, 1 page.jsonl | loads | L42Item | Move the 6 callers to L42Item, then archive | lew42 |
| ui/kbd | keyboard-key chips (ui.keys) | 92 | 0 | 1 framework pages | loads | none | Port to lew42 as L42Kbd | lew42 |
| ui/menu | dropdown menu markup | 128 | 0 | 1 code, 4 framework pages | loads | ux/Menu, ux/Popover, ext/Dropdown | Fold into ux/Menu | ux/Menu |
| ui/pagination | page-number buttons (markup) | 76 | 0 | 1 framework pages | loads | ux/Pagination | Fold into ux/Pagination | ux/Pagination |
| ui/panel | titled box, header and close | 81 | 0 | 2 framework pages | loads | L42Panel, L42PanelSection | Archive | lew42 |
| ui/progress | progress and meter bars | 71 | 0 | 1 code, 1 framework pages | loads | none | Port to lew42 as L42Progress | lew42 |
| ui/row | one list row with a hover ground | 32 | 0 | 2 site, 1 page.jsonl | loads | L42Item | Archive | lew42 |
| ui/scale | scale demo | 64 | 0 | none (docs only) | loads | L42Scope scale | Archive (no users) | archive |
| ui/section | section block | 135 | 0 | 2 framework pages | loads | L42Section | Archive | lew42 |
| ui/stats | label-and-number tiles | 63 | 0 | 1 code, 2 framework pages | loads | L42Stat | Archive | lew42 |
| ui/table | head and body from arrays (ui.table) | 63 | 0 | 3 framework pages, 2 site | loads | L42Table | Move the 5 callers to L42Table, then archive | lew42 |
| ui/tags | chips with a remove mark and an input | 75 | 0 | 1 framework pages | loads | L42Pill, ux/Tags | Fold into ux/Tags | ux/Tags |
| ui/tasks | record folder, no code | 0 | 0 | none (docs only) | no page | - | Move records to ai/, delete the empty folder | ai |
| ui/text | h1-h4, paragraph, list, link, flow rhythm | 82 | 0 | none (docs only) | loads | L42Text | Archive after pages move to L42Text | lew42 |
| ui/timeline | static dated list (ui.timeline) | 116 | 0 | 1 code, 2 framework pages | loads | ext/Timeline (name only) | Fold into ext/Timeline | ext/Timeline |
| ui/toolbar | row of buttons and a search box | 118 | 0 | 1 code, 2 framework pages, 1 page.jsonl | loads | L42Buttons, L42Field | Archive | lew42 |
| ui/tooltip | CSS hover bubble | 137 | 0 | 3 framework pages | loads | none | Port to lew42 as L42Tooltip | lew42 |
| ui/tree | indented-rows CSS for ux/Tree | 201 | 0 | 1 code, 1 framework pages, 1 page.jsonl | loads | L42Item depth and caret | Fold the CSS into ux/Tree | ux/Tree |
| ui/words | config words ui-contrast, ui-compact | 243 | 0 | 8 framework pages, 1 site, 1 page.jsonl | loads | L42Scope mode and scale | Archive once pages use l42 mode and scale | lew42 |

## ux/

| Module | What it is | LOC | Tests | Real users | Page | Overlaps | Action | Proposed home |
|---|---|---|---|---|---|---|---|---|
| ux/ai | record folder | 0 | 0 | none (docs only) | no page | - | Move records to ai/ | ai |
| ux/Auth | login, signup, reset, social row | 635 | 2 | 3 site | loads, 1 404 | none | Keep | ux |
| ux/Browse | resizable list with the clicked row beside it | 339 | 0 | 3 code | loads | none | Keep (Inbox.Rail extends it) | ux |
| ux/Card | an AI card's own page | 1638 | 0 | 1 framework pages, 1 page.jsonl | loads | - | Move with the AI pages | ai |
| ux/Content | cards that read and append a .jsonl log | 2823 | 1 | 17 code, 13 framework pages, 2 site, 1 page.jsonl | loads | L42Card (look only) | Move to ai/ (task-page cards); check users first | ai |
| ux/Course | chapters, side rail, next-up card | 281 | 0 | 1 design | loads | none | Keep as the example workflow | ux |
| ux/Dictate | mic button with live transcript (10.7k LOC) | 10666 | 4 | 22 code, 5 framework pages, 32 site, 1 design, 1 page.jsonl | loads | - | Move to ai/ (voice group) | ai |
| ux/doc | tier docs | 0 | 0 | 1 code, 1 site | no page | - | Leave | - |
| ux/Filter | segment row and search over regions | 475 | 0 | 1 code, 2 site | loads | L42TabBar (look) | Keep | ux |
| ux/Form | 20 answer types from a list (29 files, 4 tests) | 1408 | 4 | none (docs only) | loads | L42Field, L42Check, L42Toggle (single controls) | Keep; ORPHAN, no page uses it: link it from a real page | ux |
| ux/Hotkeys | list of every hotkey | 365 | 0 | 2 code | loads | - | Keep | ux |
| ux/Inbox | rail of page previews beside the page | 817 | 0 | 2 code | loads | - | Move to ai/ (the AI page's inbox) | ai |
| ux/Menu | menu that closes on pick or outside click | 154 | 0 | 1 framework pages, 1 site | loads | ui/menu, ext/Dropdown | Keep; merge ui/menu and ext/Dropdown into it | ux |
| ux/Objects | inspect live objects | 280 | 0 | none (docs only) | loads | ext/Inspect | Merge into ext/Inspect (dev tool) | dev |
| ux/Pagination | page buttons that drive content | 138 | 0 | 1 framework pages, 1 site | loads | ui/pagination | Keep | ux |
| ux/Popover | one popup in the top layer | 413 | 0 | 5 code, 2 framework pages | loads | ui/tooltip, ui/menu | Keep (5 code users) | ux |
| ux/Rename | tap a title, pick from 5 suggestions | 270 | 0 | 1 code | loads | - | Move to ai/ (suggestions are AI) | ai |
| ux/Revise | text in, revised text out | 292 | 0 | 2 code, 2 framework pages | loads | - | Move to ai/ (voice group) | ai |
| ux/Tags | chip row, add and remove | 159 | 0 | 1 framework pages, 1 site | loads | ui/tags, L42Pill | Keep | ux |
| ux/tasks | record folder | 0 | 0 | none (docs only) | no page | - | Move records to ai/ | ai |
| ux/Tree | nested rows: open, drag, drill (1076 LOC) | 1076 | 0 | 5 code, 6 framework pages, 5 site, 1 design, 1 page.jsonl | loads | L42List and L42Item depth/caret (look only) | Keep (most-used ux) | ux |
| ux/Understand | a tick or ? after each sentence | 318 | 0 | 2 code | loads | - | Move to ai/ (voice group) | ai |
| ux/Wizard | multi-step engine | 336 | 0 | 3 framework pages, 1 site | page EMPTY | none | Keep; its page renders EMPTY, fix it | ux |

## ext/

| Module | What it is | LOC | Tests | Real users | Page | Overlaps | Action | Proposed home |
|---|---|---|---|---|---|---|---|---|
| ext/ai | record folder | 0 | 0 | none (docs only) | no page | - | Move records to ai/ | ai |
| ext/AITask | pointer to ai/AITask | 13 | 0 | none (docs only) | page EMPTY | - | Delete the pointer | archive |
| ext/Ask | browser to a Claude session | 1864 | 0 | 10 code, 1 framework pages, 17 site | loads | - | Move to ai/ | ai |
| ext/catalog | catalog() rail and browse() wall | 610 | 0 | 1 code, 1 framework pages, 2 site | loads | - | Keep | ext |
| ext/Chat | chat log that follows new messages (5k LOC, 14 tests) | 4983 | 14 | 13 code, 2 framework pages, 9 site, 1 page.jsonl | loads | - | Keep in ext/ if non-AI pages chat; else ai/ | ext |
| ext/Classify | outlines layout classes | 183 | 0 | 1 site, 1 page.jsonl | loads | l42-lint | Move to dev/ | dev |
| ext/Collab | mastermind vote object | 668 | 0 | 2 code | loads | - | Move to ai/ | ai |
| ext/CSSDoc | every CSS rule on an element (no page) | 234 | 0 | 1 code, 1 framework pages | no page | - | Move to dev/ | dev |
| ext/DataGrid | records as table or card rail | 1005 | 0 | 3 code, 1 framework pages, 1 design, 1 page.jsonl | loads | L42Table, ui/datagrid | Keep | ext |
| ext/demo | code and live run from one source | 2564 | 0 | 9 code, 36 framework pages, 4 site, 1 design | loads | - | Keep (36 demo pages) | ext |
| ext/depth | 3D scroll layers | 414 | 0 | 1 site | loads | - | Keep (opt-in effect) | ext |
| ext/DesignTool | measures a layout numerically (6.6k LOC) | 6596 | 0 | 10 code, 11 framework pages, 5 site, 1 page.jsonl | loads | l42-lint | Move to dev/; decide its fate with lint | dev |
| ext/Doc | a module as a page: Overview, API, Docs, Files | 1209 | 0 | 3 code, 10 framework pages, 2 site | loads | - | Keep | ext |
| ext/Draggable | grab-and-move, Sortable | 372 | 0 | 7 code, 3 framework pages, 1 site | loads | - | Keep | ext |
| ext/drawer | right rail that pushes the page (4.2k LOC) | 4163 | 0 | 22 code, 4 framework pages, 5 site, 1 design, 2 page.jsonl | loads | L42Shell, L42Sidebar | Keep for now; revisit once L42Shell is on a real page | ext |
| ext/Dropdown | pick one from a list, top layer | 260 | 0 | 4 code, 1 framework pages, 1 site | loads | ux/Menu, ui/menu | Merge into ux/Menu | ux |
| ext/editor | block-builder prototype | 473 | 0 | 1 code, 2 framework pages, 1 design | loads | - | Archive unless the page CMS uses it | archive |
| ext/ErrorLog | UI errors, one line per session | 95 | 0 | 2 code, 2 site | loads | - | Move to dev/ | dev |
| ext/Figma | tracked Figma files as JSONL and shots (571 files) | 3002 | 0 | 3 code, 2 site | loads | lew42 token source | Move to dev/; becomes the optional companion | dev |
| ext/files | tree of files on disk with a viewer | 820 | 0 | 5 code, 12 framework pages, 1 site | loads | - | Keep | ext |
| ext/filesystem | FsFile, Dir, links | 489 | 0 | 17 code, 8 site, 1 design | loads | - | Keep | ext |
| ext/grip | resize edge for rails | 388 | 0 | 9 code, 3 framework pages, 1 site | loads | - | Keep | ext |
| ext/highlight | syntax highlighting (vendored hljs) | 554 | 0 | 8 code, 9 framework pages, 3 site | loads | - | Keep | ext |
| ext/Inspect | inspect an Item; replay page.jsonl | 224 | 1 | 2 site | loads | ux/Objects | Move to dev/ | dev |
| ext/JSONL | append-only .jsonl replayed into state | 619 | 1 | 24 code, 3 framework pages, 15 site | loads | - | Keep | ext |
| ext/layout | toolbar and right drawer | 667 | 0 | 5 code, 5 framework pages, 4 site | loads | L42Shell, ext/drawer | Merge into drawer or archive | ext |
| ext/markdown | md() and md.file() (vendored marked) | 432 | 0 | 26 code, 29 framework pages, 4 site, 2 design | loads, 1 404 | - | Keep; its page logs one 404 | ext |
| ext/Mention | #Page and @owner chips | 677 | 0 | 4 code, 1 site | loads | - | Keep | ext |
| ext/Omnibox | pointer to core | 68 | 0 | none (docs only) | loads | - | Delete the pointer | archive |
| ext/Panel | wireframing chrome: divide, drag, fill (6k LOC) | 5966 | 0 | 3 code, 8 framework pages, 3 site, 1 design, 1 page.jsonl | loads | L42Panel (name only) | Keep; few users, review | ext |
| ext/panel2 | header/main/footer chrome, drawer sidebar | 384 | 0 | none (docs only) | loads | L42Shell | Archive (no users) | archive |
| ext/Query | query rows from sources (dev server) | 276 | 0 | 5 site | loads | - | Keep | ext |
| ext/Refine | raw prompt to clean prompt | 3797 | 3 | 4 code, 1 framework pages, 30 site, 3 page.jsonl | loads | - | Move to ai/ | ai |
| ext/Research | research.jsonl with credence | 1705 | 0 | 2 code, 1 framework pages, 14 site | loads | - | Move to ai/ | ai |
| ext/Saver | save, load, delete over one queue | 252 | 0 | 8 code, 3 framework pages, 3 site, 1 page.jsonl | loads | - | Keep | ext |
| ext/Session | voice session (the star press) | 428 | 0 | 10 code, 1 framework pages | loads | - | Move to ai/ | ai |
| ext/Shots | screenshots at widths and diffs | 1262 | 1 | 2 code, 4 site | page EMPTY | l42-lint | Move to dev/; its page renders EMPTY, fix | dev |
| ext/sprawl | wall of balanced columns | 187 | 0 | 1 framework pages | loads | L42Cols masonry | Archive (L42Cols does it) | archive |
| ext/System | generic ordered container with check() | 289 | 0 | 2 code, 1 site | loads | - | Keep | ext |
| ext/tabs | bar of links and the panel for children | 636 | 0 | 6 code, 6 framework pages, 8 site, 1 page.jsonl | loads | L42TabBar | Keep (Doc depends on it); restyle with L42TabBar | ext |
| ext/tasks | record folder | 0 | 0 | none (docs only) | no page | - | Move records to ai/ | ai |
| ext/Timeline | zoomable dated axis | 394 | 0 | 2 code | loads | ui/timeline | Keep | ext |
| ext/toc | page headings as a right nav | 294 | 0 | 1 code, 2 framework pages, 2 site | loads | - | Keep | ext |

## lew42/ (Views; the design repo draws them from page.jsonl)

| View | What it is | Uses in design page.jsonl nodes | Older twin it overlaps | Action |
|---|---|---|---|---|
| L42 | barrel: imports every View | - | - | Keep |
| L42View | base class of every View | - | - | Keep |
| L42Part | page.jsonl entry: draws a node tree | - | - | Keep |
| L42Scope | token root: mode and scale | - | ui/words | Keep |
| L42Avatar | {is: "avatar"} | 276 | ui/avatar | Keep |
| L42Board | {is: "board"} | 59 | - | Keep |
| L42Button | {is: "button"} | 817 | ui/controls | Keep |
| L42Buttons | {is: "buttons"} | 944 | ui/controls, ui/toolbar | Keep |
| L42Card | {is: "card"} | 3162 | ui/card | Keep |
| L42Check | {is: "check"} | 227 | ui/controls | Keep |
| L42Cols | {is: "cols"} | 1513 | ext/sprawl | Keep |
| L42Field | {is: "field"} | 902 | ui/field, ux/Form | Keep |
| L42Image | {is: "image"} | 2055 | ui/background (partial) | Keep |
| L42Item | {is: "item"} | 778 | ui/item, ui/row, ui/tree | Keep |
| L42List | {is: "list"} | 1541 | ui/item | Keep |
| L42NavBar | {is: "navbar"} | 50 | - | Keep |
| L42Panel | {is: "panel"} | 90 | ui/panel | Keep |
| L42PanelSection | {is: "panel-section"} | 1001 | ui/accordion | Keep |
| L42Pill | {is: "pill"} | 1086 | ui/badge, ui/tags | Keep |
| L42Screen | {is: "screen"} | 91 | - | Keep |
| L42Section | {is: "section"} | 1435 | ui/section | Keep |
| L42Shell | {is: "shell"} | 59 | ext/layout, ext/panel2, ext/drawer | Keep |
| L42Sidebar | {is: "sidebar"} | 109 | core/Sidebar | Keep |
| L42Stack | {is: "stack"} | 5584 | framework.css flow rhythm | Keep |
| L42Stat | {is: "stat"} | 315 | ui/stats | Keep |
| L42TabBar | {is: "tabbar"} | 75 | ext/tabs | Keep |
| L42Table | {is: "table"} | 5 | ui/table, ext/DataGrid | Keep |
| L42Text | {is: "text"} | 5583 | ui/text | Keep |
| L42Toggle | {is: "toggle"} | 54 | ui/controls | Keep |