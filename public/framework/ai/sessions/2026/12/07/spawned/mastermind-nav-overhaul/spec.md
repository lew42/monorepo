# Navigation: shared spec (Figma only, 2026-12-07)

**Scope (voice change of plan, 2026-12-07):** the navigation exploration lives in Figma only, on a page "Navigation" in Lew42 v3 (`JYGQX0WaBO4HcGMZTkL2rx`). No browser prototype, no edit to design's `public/app.js`, nothing piloted on design.localhost. Once the owner approves a design in Figma, it becomes the spec for rebuilding the site's nav as a separate later step.

Everything below is the owner's current thinking, mostly exploratory: show options side by side, never one; open questions stay open.

## The proposal: a "title menu" header

- Header: site icon top-left, page title right beside it. Not sticky by default; show sticky too.
- Tap the **icon**: the site menu (an outline of the whole site).
- Tap the **title**: this page's own menu / table of contents, plus a way back up (parent, home).
- The menu is a dropdown that sizes to its content: ~3 items is a small dropdown under the header that covers little; more grows toward full screen; past full screen it scrolls. Full screen is the maximum.
- Any page to any page in few taps. One responsive system; desktop may differ.

## Names used on the page (proposed, open)

| Term | Means |
|---|---|
| **Site menu** | Opened from the icon. The whole site's outline: topics as group labels, their pages as items. Two levels at most. |
| **Page menu** | Opened from the title. This page's parent link, its siblings or its children, and its own sections. |
| **Menu** | Flat or shallow, categorical: optional group labels, each with items; a second level allowed. "Show me everything you have." |
| **Table of contents (TOC)** | A nested tree at depth (parent / child / grandchild); potentially everything inside. |
| **Topic** | A first-level page: a whole logical space (System, Characters…). Switching topics is a full jump. |
| **Siblings / children** | Siblings: switch sideways at the same level. Children: go deeper. |

## Variants to show (each at 500, 1000 and 1920)

1. Header closed: non-sticky vs sticky (sticky = a second frame scrolled, header still pinned).
2. Small dropdown: 3 items, under the header, page visible below.
3. Medium menu: ~8–12 items in 2–3 groups, grows partway down.
4. Full-screen menu that scrolls (the whole site outline, cut off at the bottom with a visible scroll edge).
5. Site menu (icon) vs page menu / TOC (title), same page, side by side.
6. Home vs topic vs deep page: what the header and each menu show at each level.
7. Page menu content: siblings vs children vs both.
8. Topic page as its own TOC (a quick-jump list of everything in it) vs topic page as a dashboard (featured items surfaced).
9. Desktop alternatives at 1920: the dropdown anchored under the icon/title (narrow panel) vs a full-width mega panel vs a persistent left outline.

## Proposed site outline (the site menu's content)

Audit of `public/` (72 page files, 2026-12-07). Proposed topics, first level:

- **System** (Lew42 v3): Tokens · Components · Layouts · Recipes (10: hero, card grid, article, form, settings, app shell, dashboard, split, callout, mobile) · Rules · Index · Index 2 · Twins · Parity · Cutouts · Layout / Padding (today at `/layout/`, moves under System) · Lint · Audit
- **Characters**: Models (+ model view) · Sofia 3D · 3D viewers · Owls (Gallery, Orrin, Lumi, Mira, Kib, Rook, Vessa, Treehouse) · Sofia concepts (today under Results)
- **Results** (generation sessions land here, newest first): Exospine · Review Dec 1 · Site audit
- **Proposals**: CSS and theme · Agents and app state (today under Results)
- **Docs**: the docs index and every doc
- **Status** (a utility, always one tap away: header right or the menu's last row)

Moves are proposals; nothing on the site changes until the owner approves.

## Open questions (only the owner can answer)

1. ~~Sticky header or not.~~ **Answered (owner, 2026-12-07): a per-page setting, default pinned.** The header carries a small pin/unpin icon: tap it to unpin (the header scrolls away), tap again to re-pin.
1b. **Answered (owner, 2026-12-07): the header reads like a breadcrumb with the logo in place of "Home": [logo] › [page title].** The logo is on every page and opens the site menu; the title opens the page's dropdown. Layouts explored in row 1c (separator, caret, logo size, deep-page parent, truncation at 500).
3. **Q3 decided (mastermind, 2026-12-07, under the owner's "decide, don't wait" rule): page menu = children + a way up;** siblings are one tap away through the parent in the header. Siblings-only and both stay beside it in row 7. Source: research.md recommendation 1.
4. **Q4 decided: four topics, System · Characters · Results · Docs** (Proposals a group inside Results, Status the utility); the five-topic outline is shown beside it. Why: fewer topics fit the small dropdown; five wins once proposals are many.
2. (kept for the record) On a topic page, does tapping the title open the page's TOC or a jump-anywhere menu (both shown)?
3. Page menu: siblings, children or both?
4. The outline above: are these the right five topics?
