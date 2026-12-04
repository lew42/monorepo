# Where components live: one structure to finish December with

Nothing was moved or deleted. Full per-module table: [components-table.md](components-table.md).

## The answer

- **Why it is confusing:** the same component exists up to three times. `ui/` has a CSS-only badge, `ux/` has a behavior class, and `lew42/` has the new v3 `L42Pill`. Meanwhile `ext/` is a mixed drawer: about 20 modules any page can use, 6 that only exist for AI agents, 7 developer tools, and a few dead ones.
- **`lew42/` is the future, and the monorepo already runs half of it.** Its stylesheet `l42.css` is loaded on every page ([app.js](/app.js)), and the old tokens (`--ink`, `--surface`, `--prime`...) already read `--l42-*`. What nothing in the monorepo uses yet is its 29 `L42*.js` Views. Only the design repo does: 33 `page.jsonl` pages draw about 27,000 nodes through `L42Part`. Its own test passes (47 of 47), and its 4 demo pages load clean.
- **Real overlap:** 17 of the 31 `ui/` components have an L42 twin (card, badge, avatar, field, table, stats, panel, item, row, text...; 3 of them only partly). 6 have no twin anywhere (alert, crumbs, dialog, tooltip, progress, kbd), so they are the real gaps in `lew42/`; the rest are behavior that belongs with a `ux/` or `ext/` module.
- **What is dead:** 6 `ui/ux/ext` folders hold only records, no code (`ui/ai`, `ui/tasks`, `ux/ai`, `ux/tasks`, `ext/ai`, `ext/tasks`), and 2 more are pointers (`ext/AITask`, `ext/Omnibox`). `ux/Form` is the biggest orphan: 29 files and 4 tests, and nothing imports it. `ext/panel2`, `ext/sprawl`, `ui/scale` and `ui/datagrid` have no real users.
- **What is broken:** of 95 demo pages opened, 3 render blank (`ux/Wizard`, `ext/Shots`, `ext/AITask`), and `ext/markdown` logs one 404. The other 91 load. Nothing else is known to be broken, but "loads" is not "works".

## The one structure

```
public/framework/
  core/    the engine (View, Page, Item): unchanged
  lew42/   THE design system: l42.css (tokens), the L42 Views, lint. The only place a component's look lives.
  ux/      workflows: classes that remember state (Auth, Wizard, Course, Form, Tree, Filter...), built from lew42 parts
  ext/     opt-in tools any page may import (markdown, demo, Doc, JSONL, Saver, Draggable, Panel...)
  dev/     developer tooling (DesignTool, Shots, Figma, Inspect, CSSDoc, Classify, ErrorLog): already exists for DevBar
  ai/      everything that only runs or feeds an AI (Ask, Refine, Research, Collab, Session, Dictate, Inbox, Content...)
  archive/ ui/ and the dead ext modules, kept in the tree (git is the undo), out of every readme index
```

- **`ui/` goes away.** It was the template tier; `lew42/` is the same job done again with tokens, modes and a lint. The 17 twins are archived once their callers move. The 6 no-twin components are ported into `lew42/` (small: 60 to 140 lines each). The CSS that `ux/Tree`, `ux/Menu`, `ux/Pagination` and `ux/Tags` rely on folds into those four modules.
- **`lew42/` stays one flat folder, same name.** It is already the owner's name for the system, and renaming 30 files for a nicer word costs more than it saves. If a newcomer finds `lew42/` odd, a one-line readme title ("the design system") fixes that.
- **`ux/` keeps only what has state.** `ux/Form`, `Auth`, `Wizard`, `Course`, `Tree`, `Filter`, `Browse`, `Popover`, `Hotkeys` and the small `Menu`, `Pagination`, `Tags` stay. The AI-flavored ones (`Dictate`, `Inbox`, `Content`, `Card`, `Rename`, `Revise`, `Understand`) go to `ai/`, as [module-homes.md](/framework/ai/doc/module-homes.md) already proposed.
- **The first rule a newcomer reads:** "Need a look? `lew42/`. Need something that remembers (a form, a wizard)? `ux/`. Need an add-on (markdown, drag, demos)? `ext/`. Everything else is not for you."

## Tokens: the web as the source of truth

Today `l42.css`'s colour block is generated from Figma by the design repo's `tools/tokens-gen.mjs`, and [lew42/readme.md](/framework/lew42/readme.md) says the Figma variables are the source. That conflicts with the direction you gave, so I would flip it:

- **Do:** treat the block between `tokens:begin` and `tokens:end` as hand-owned. Edit `l42.css`, the live site shows it at once, and the `/system/tokens/` and `/system/parity/` pages are the check. Change the readme and the file header to say so. This is a text change, no code.
- **Figma stays optional:** a later `tokens-to-figma` script (about the same size as `tokens-gen.mjs`, run in reverse) pushes the web tokens into the Figma variables when someone wants Figma in step. If nobody does, nothing breaks.
- **Alternative:** keep Figma as source and web as consumer (today). It wins only if a designer who never touches code is changing colours weekly. For a framework a newcomer should be able to use without Figma, it loses.

## Plan to the end of December (each step a small revertible merge)

1. **Decide and document (this week).** Adopt the structure above in `lew42/readme.md` and the three tier readmes. Flip the token line. No code moves yet. About 1 hour.
2. **Easy moves with `tools/move.mjs`.** The AI group to `ai/`, the dev tools to `dev/`, the 6 record-only folders to `ai/`, the 2 pointers deleted, `archive/` for `panel2`, `sprawl`, `scale`, `editor`. Fix the 3 blank pages. About half a day, mostly checking importers first.
3. **Fill the gaps in `lew42/`.** Port alert, crumbs, dialog, tooltip, progress and kbd as `L42*` Views; give each one a case in `L42.test.mjs`. About a day.
4. **Move the monorepo's own pages onto L42** (the library, the framework index, the `ui.table` and `ui.item` callers), then archive the 17 `ui/` twins. This is the only step that touches many files; do it in one merge per tier. 1 to 2 days.
5. **One page for a newcomer:** `/framework/start/`, one screen built from `lew42/` parts, with the four-line rule above and a live link to each tier. Link `ux/Form` from it so it is no longer an orphan. Lint it with `lint.mjs` (P0 = 0).

If December gets short, steps 1, 2 and 5 alone remove the confusion; 3 and 4 are the real consolidation.

## How sure I am

- **Solid:** the counts of users (a script reading real imports), the page-loads results (a headless crawl), the L42 test result (47 passed), the token-generation fact (read from `l42.css` itself).
- **Judgment, not proven:** the overlap pairs come from each module's readme and the first lines of its code, not a side-by-side check of behavior. "17 twins" is therefore a good estimate. `ux/Content` going to `ai/` assumes its 17 code users are AI pages; check them first. `ext/Chat` and `ext/drawer` are left in `ext/` for the same reason.
- **Not checked:** other site apps (`public/join`, `public/app`) for L42 or `ui/` use; whether the design repo's `starter/` can run without `ui/`; the visual quality of the demo pages (only that they load).

## Files

- [components-table.md](components-table.md): all 129 modules with users, page status, overlap, action and proposed home.
- Scratch scripts (census, crawl) are outside the repo; the method is described at the top of the table.
