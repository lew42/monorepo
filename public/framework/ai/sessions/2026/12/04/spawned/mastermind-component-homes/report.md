# Old `ui/` against new L42: a real side-by-side check

**Review page (scan this first): [side-by-side/review.html](/framework/ai/sessions/2026/12/04/spawned/mastermind-component-homes/side-by-side/review.html).** Every pair is drawn from the same content at 500 and 1920 pixels, light and dark, old left, new right, with the verdict, features, edge cases, accessibility and users under each. Nothing was moved, deleted or renamed.

## The answer

Your doubt is right. Of 18 pairs, the new L42 version wins outright in **2**, the old `ui/` one wins or is the only one that exists in **6**, **8** are a merge in which the old piece is the base and the new one adds options, and **2** are not a pair at all. The first report's "17 twins" was too many: `section` and `panel` are different components, `ui/table` is really `DataGrid.table`, and tags, accordion, tree, words and background have no L42 twin.

| pair | verdict | what to carry over |
|---|---|---|
| [badge](side-by-side/notes/badge.md) | **keep old** | nothing; the new pill has an `icon` option, which the old one already does by nesting `icon()` |
| [tags](side-by-side/notes/tags.md) | **keep old** | L42 has no tag input; the old chip's remove mark needs to be a real button |
| [accordion](side-by-side/notes/accordion.md) | **keep old** | the calmer hairline and chevron look of the new section header, as CSS |
| [words](side-by-side/notes/words.md) | **keep old** | nothing: new has no density, contrast or scale word |
| [tree](side-by-side/notes/tree.md) | **keep old** | new draws only indent and caret; the old tree has open/close, keyboard and drag |
| [background](side-by-side/notes/background.md) | **keep old** | nothing: new only paints real photos, old draws ten generated patterns |
| [card](side-by-side/notes/card.md) | **merge** | base is old `.card`; add image/kicker/title/text/buttons slots, `side`, `cover`, `prime`, `darken` |
| [stats](side-by-side/notes/stats.md) | **merge** | base is the old tile; add `icon`, `sub`, `flip` |
| [item](side-by-side/notes/item.md) | **merge** | base is old `ui.item` + `ui-row` (native `<details>` tree); add `value`, `sub`, `swatch`, `avatar`, toggle/check slots |
| [table](side-by-side/notes/table.md) | **merge** | base is old (dense, bold header); add `align:"end"` and node cells |
| [text](side-by-side/notes/text.md) | **merge** | base is old (`.flow` rhythm); add `md:true` and the label/small/muted variants |
| [icon](side-by-side/notes/icon.md) | **merge** | base is old rail/toggle; add the one-call `{icon}` form |
| [avatar](side-by-side/notes/avatar.md) | **merge** | base is old (stacked ring, accent/wash fills); add auto-initials from `name` |
| [controls](side-by-side/notes/controls.md) | **merge** | base is the plain native elements; add the switch and the bottom tab strip |
| [field](side-by-side/notes/field.md) | **keep new** | add an invalid/error state (neither has one) |
| [toolbar](side-by-side/notes/toolbar.md) | **keep new** | wraps at 500px where the old row crowds |
| [panel](side-by-side/notes/panel.md) | not a pair | keep both under different names (dialog frame vs properties panel); use the new collapsible sections as the accordion's look |
| [section](side-by-side/notes/section.md) | not a pair | keep both; the old one is a class-name debugging aid and belongs in `dev/` |

## Faults found in the new side

- **`L42Item` has no layout of its own.** Its row only works because core `Page.css` is loaded (`.page-row`); on any other page it stacks icon, label and value in a column ([item](side-by-side/notes/item.md)).
- **`L42Pill` cannot be removed** and has no `trail`; `L42Card` is invisible outside a section ([card](side-by-side/notes/card.md)).
- **`lew42/` is not what the monorepo runs.** Only the design repo uses the `L42*` Views (480 `list` and 51 `item` nodes in its `page.jsonl`); the monorepo uses the old pieces (for example `ui-accordion-item` in 12 files, `ui.item(` in 11).

## Your direction, applied

- **No Lew42 or l42 names in the framework.** The pieces that win from the new side (field, toolbar, the card slots, the switch) are re-homed in `ui/` under plain names (`field`, `toolbar`, `toggle`), with the `L42` prefix and the `l42-` class and token prefixes dropped. The design repo's 33 pages call the `L42*` classes, so a thin alias (old name re-exports the new one) keeps them running until that repo is moved; remove it when it is.
- **Fold `l42.css` into `framework.css` under the framework's own token names.** `framework.css` becomes the only source and Figma optional (what the first report proposed for the colour block now covers the whole file). `l42.css` is 29 views' worth of selectors; most of it is the size ladder and goes away (next point), so the fold is mostly deletion.
- **Keep the `ui/` folder; the winners live there with no prefix.** Agreed: eight of the eighteen need no move at all because the old piece wins.
- **Drop the size ladder.** Uses of each step in `l42.css` (the only real user; outside it only `size-1` appears four times and `size-0-75` once, in non-session css/js): 0-5 ×18, 0-75 ×14, 1 ×41, 1-5 ×21, 2 ×5, 3 ×3, 4 ×2. The small steps (up to 1.5) become `em` inside controls; the three uses of 3 and 4 become a `pad` or `gap`.
- **Pad and gap: `--gap` wins.** It is used 1192 times (`--l42-gap` 15) and `--pad` 384 (`--l42-pad` 14). They are not the same size: `--gap` is `clamp(1em, 1.5cqi - 0.3em, 2.4em)` and `--l42-gap` is `clamp(1rem, 2.5cqi, 3.75rem)`, about twice as large at wide widths (24 against 48 px at 1920). If the airier look is wanted, change the one `--gap` clamp once; do not keep two. Keep one small text gap (`calc(var(--gap) * 0.4)`, already common in `ui/tags` and others) and `em` inside controls.
- **Minimal toolbox.** The 8 merges and 6 keeps add up to about 14 components plus the 2 new winners; none of the checked pieces needs its own CSS beyond what the table lists as carried over.

## Rough cost of the merge that would follow (not started)

About **$30 to $50** of agent time, spread over 8 to 10 small revertible merges, plus a lint run on every changed page:

- 8 merges (one per row marked merge), each about $2 to $3 on Sonnet: **about $20**.
- Re-home field, toolbar and the switch into `ui/`: **about $5**.
- Fold `l42.css` into `framework.css`, rename tokens, retire the size ladder, point the alias at the design repo: **about $10 to $15**, and the only step that touches many files.
- The biggest risk is the design repo's pages, which depend on the `L42*` names; the alias covers it.

## Files in this folder

[report-1-structure.md](report-1-structure.md) (job 1) · [components-table.md](components-table.md) · [past-work.md](past-work.md) · [side-by-side/](side-by-side/) (`review.html`, `harness.html` and `harness.js`, `cases/`, `notes/`, `shots/`, `shoot.mjs`, `build-review.mjs`, `brief.md`) · `minion-minion-sbs-*/` (the helpers' own logs).

## Not checked

Open/close animation, add and remove interaction on tags, sort on the DataGrid, `L42Image` cutout and tint, lists of 1000 rows. The case files are in [side-by-side/cases/](side-by-side/cases/) if you want to try them.

seen: the review page at 1920 wide, top (verdict table, one sentence each) and after one scroll (badge section with the 500 light and dark pairs), and at 500 wide, top; lint P0 is 0 at 500, 1000 and 1920. Earlier structure report: [report-1-structure.md](report-1-structure.md) (its "`ui/` goes away" line is superseded by this one).
