# Scale page (Lew42 v3, `1:6`): finished and checked

**The Scale page is complete.** Six sections in three 1920 columns under one auto-layout root `232:670` (Desktop mode). Every ask from the owner holds. This run made one fix: the Mobile and Default stages in the two "three widths" rows now hug their own height, so the gray void under the shorter stage is gone. 7 Figma calls in all.

## s7 against now
s7 was the "Mixing scales" dashboard, the last thing the cloud agent built. It is now inside "What Scale is" (`233:598`), and the page went on past it:
- ✅ What Scale is (with the mixing-scales dashboard: a 500 Mobile sidebar beside a 1260 Default main column)
- ✅ Tokens per mode (spacing, type and control tables for Mobile, Default and Desktop, bound to the variables)
- ✅ One Card, three widths · One layout, three widths (500, then 1000, then 1920: mobile first)
- ✅ UI vs display density · Rules of thumb (7 rules, with a Don't/Do pair of cards)
- Nothing was missing or broken. Lint over the whole root: **0 children overflow their parent's content box, 0 paints bound to deleted variables.**
- Fixed: rows `233:838` and `235:4` now use `counterAxisAlignItems MIN` and HUG stages (Mobile card stage 456 → 367 high, Default layout stage 558 → 397 high).

## The owner's asks
1. Mobile-first, three modes: ✅ every example is shown at 500, then 1000, then 1920, and each stage sets its own Scale mode.
2. No colour permutations: ✅ there are no Light or Dark copies, and no mode is forced on any section.
3. Top card vs page background: ✅ the page canvas is #F5F5F5, the root is `section-fill`+`darken` (darker gray) and the sections are `card-fill` (white). All three differ.
4. Button set on the UI page: ✅ it was already moved before this run. The set `121:104` sits in frame "Buttons" `228:1082` on page **UI** `78:1525` (already renamed from Inputs). Its instances still resolve: Default `2:130` has 229 and Primary `121:100` has 90.
5. Card master `2:110`: it already sits on **Archive**, in "Frame 2" `120:17569`. It has 22 instances: 9 on Split squeeze, 6 on Proposal and 7 on Archive. They all still resolve, because the master is in the same file. I left it where it is.

The old Scale content is archived as "Scale · old (Nov 18–19)" `228:1085` on Archive.

## Screenshots checked (this folder, `shots/`)
- `root-before.png`: the whole page, at 0.5 scale
- `card-row.png` and `layout-row.png` at 1:1: the action rows at 500 and 1000. No buttons sticking out and no clipped text.
- `rules.png` and `density.png` at 1:1: the Don't/Do cards, the data grid, the properties panel, the tree and the display cards
- `column2-after.png`: the middle column after the hug fix

## Left open
- In the density data grid (from the Table · Members master), the selected row and the row dividers are inset from the header divider. That comes from the master, not this page, so I did not change it here.
- I added no new trap to TRAPS.md: nothing new turned up.
