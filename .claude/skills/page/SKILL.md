---
name: page
description: Invoke before making or reshaping ANY page, card or view the owner will look at — the whole job top-down: what kind of page, where it lives, how it's reached, its layout, its content and the order of that content. This is now the pointer into the design system; the rules themselves live on the pages it names.
---

**Read the [layout law](C:/Code/lew42/design/docs/ui-kit/LAYOUT-LAW.md) first** (design repo `docs/ui-kit/LAYOUT-LAW.md`: 13 numbered laws, P0 never broken) **and lint before you report:** `node public/framework/lew42/lint/lint.mjs <url>` must show zero P0. The rest of this chain is the long form.

Read the readme chain at /framework/design/ (root → design), then its children's readmes for
the part you're doing: layout, color, navigation, content, ui. Each links its own
questions.md, which `review` reads.

Overview: the order of the job is what it is → where it lives (navigation) → how big it is
(layout) → what it says (content) → what the reader presses (ui, carried by color). The two
tests for every element: self-evident, and necessary. A page's inbox (coordination notes) is a
Servex fact, not a design one — see /framework/ai/inboxes/.

Making the page's files (its name, its folder, `create_page`, the class behind it): the `make` skill.
