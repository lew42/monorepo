# Navigation patterns: research for the "title menu" proposal

## 1. Established patterns matching the proposal

- **Dropdown sized to content** — [Radix/shadcn Dropdown Menu](https://www.radix-ui.com/primitives/docs/components/dropdown-menu) and macOS menu bars: the panel grows to fit its items, capped before it would exceed the viewport. Wins for 3–8 flat items where the trigger's position should stay the visual anchor.
- **Full-screen overlay menu** — mobile hamburger patterns on most responsive sites (e.g. [GOV.UK's mobile nav](https://design-system.service.gov.uk/patterns/navigate-a-service/)), and app "more" sheets. Wins once the list is long enough that an anchored dropdown would dominate the screen anyway — the overlay admits it and gives the list room, with a visible scroll edge.
- **Title-as-menu** — iOS large titles (Apple HIG: large titles collapse to a small centered title on scroll, and some apps bind a chevron/menu to the title itself, e.g. Apple Music, Mail's "VIP ▾" style pickers) and [Notion/Linear breadcrumb menus](https://super.so/guides/how-to-help-users-navigate-your-site-with-navbars) (each breadcrumb crumb is itself a dropdown trigger for its siblings). Wins when the page itself *is* the switcher — no separate nav chrome needed, and the trigger doubles as the "you are here" label. Note: Apple HIG has no true breadcrumb component — iOS prefers push/pop back-button navigation; breadcrumbs-as-menu is mainly a web/desktop-app pattern (Notion, Linear, Finder's path bar).
- **Docs-site outline nav** — Stripe Docs, MDN, Apple Developer: a persistent left sidebar tree (global + local combined) plus an on-page right-hand table of contents (jump-to-heading, same page only). The split matters: the left tree is *structural* (where this page sits in the whole site), the right TOC is *positional* (where you are within this one page).
- **Mega menu** — large retail/marketing sites (Apple.com, most e-commerce): a wide panel under a top-nav item showing multiple categories with sub-items at once. Wins only with wide, roughly-flat category sets and a screen wide enough to show them side by side (desktop); the proposal's 1920 "full-width mega panel" option fits this, but it's a poor fit at 500px.

## 2. Menu vs table of contents

Rosenfeld & Morville's IA framework (*Information Architecture for the Web*) names three embedded navigation systems: **global** (same on every page, the site-wide frame), **local** (moves within one branch/section), and **contextual** (links embedded in the content itself, relevant only here) — plus supplemental systems (sitemaps, indexes, guides) that sit outside any one page. In that vocabulary, a **menu** is navigation *by category*: it names destinations by what they are about, usually flat or shallow, and answers "what else is there?" A **table of contents** is navigation *by structure*: it mirrors the document's own nesting (part → chapter → section) and answers "where am I, and what comes next/above?" The proposal's "site menu" (icon) is global+categorical; its "page menu" (title) is local/contextual and structural — which is exactly the menu/TOC split IA literature draws.

## 3. Textbook IA parts, and digital gaps

- **Table of contents** → has a digital equivalent (TOC panel, docs sidebar).
- **Chapters/sections** → equivalent exists (headings, page hierarchy).
- **Running heads** (page-top reminder of "which chapter you're in") → weak digital equivalent; most sites don't persistently show "you are in Characters" the way a running head does — this is close to what the proposed sticky title header would add.
- **Index** (alphabetical, cross-cutting access by term, not structure) → rare on sites; search boxes substitute but don't give the same scan-ability or guaranteed completeness.
- **Marginalia / page numbers as a sense of total length and position** → no real digital equivalent; progress bars/scrollbars are the closest but don't convey "page 40 of 300."

## 4. Siblings vs children in a local menu

Most docs/app sidebars show **children** by default (expand the current section downward) and surface **siblings** only via a secondary mechanism — a dropdown on the section label (Notion/Linear-style) or the parent level of a breadcrumb. Showing both in one flat list is less common because it conflates "go deeper" with "go sideways," so sites that do both (e.g. Stripe docs) visually separate them: siblings as a row of tabs/pills, children as an indented tree beneath.

## 5. Three recommendations

1. Keep "page menu" to **children + one way up**, and surface siblings separately (a thin row, or inside the parent's own menu one level up) — conflating them in one list blurs "deeper" with "sideways," per IA practice above.
2. For the topic page, default to **TOC-as-dashboard is riskier to maintain** than TOC-as-list — a flat quick-jump list degrades gracefully as the site grows; a curated "featured items" dashboard needs upkeep or goes stale, so prototype the plain list first and layer features on top only if content, not chrome.
3. Make the header **sticky by default**: it is the closest digital equivalent to a book's running head (section 3) and is what lets the "title menu" pattern work as a persistent sense-of-place, not just an opening-screen control.

Sources: [Apple HIG — Navigation and search](https://developer.apple.com/design/human-interface-guidelines/navigation-and-search) · [Notion navbar guide](https://super.so/guides/how-to-help-users-navigate-your-site-with-navbars) · [Breadcrumb navigation — Wikipedia](https://en.wikipedia.org/wiki/Breadcrumb_navigation) · [GOV.UK Design System — navigate a service](https://design-system.service.gov.uk/patterns/navigate-a-service/) · [Information Architecture for the Web and Beyond, 4th ed. (PDF)](https://e-edu.nbu.bg/pluginfile.php/62325/mod_resource/content/1/Information_Architecture_For_The_Web_And_Beyond_Fourth_Edition.pdf) · [O'Reilly — Embedded Navigation Systems](https://www.oreilly.com/library/view/information-architecture-for/0596000359/ch07s06.html) · [Radix UI Dropdown Menu](https://www.radix-ui.com/primitives/docs/components/dropdown-menu)
