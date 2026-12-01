---
name: layout
description: Invoke before building or restyling anything with a size — a page, a container, a card, a grid, a dashboard — and again when a page looks cramped, squeezed, or wastes the screen. Reference; re-invoke when stale.
---

**Read the [layout law](C:/Code/lew42/design/docs/ui-kit/LAYOUT-LAW.md) first** (design repo `docs/ui-kit/LAYOUT-LAW.md`: 13 numbered laws, P0 never broken) **and lint before you report:** `node public/framework/lew42/lint/lint.mjs <url>` must show zero P0. The rest of this chain is the long form.

Read the readme chain at /framework/design/layout/ (root → design → layout), then its
doc/rules.md, doc/caveats.md and questions.md.

Before C1: read the content → layout table at public/framework/styles/layouts/catalog/doc/matching.md (14 ranked layouts; colour rule at public/framework/styles/doc/colour-schemes.md).

Overview: choose the layout first (C1–C5: room, content, outline, fill, which approved layout);
prefer approved layouts most of the time, and check at four widths (400, 1200, 1920, 3440) before merging;
then five sizing questions (container, size at 400/1200/1920/3440, its own layout, how many
containers, its preview); spacing is one knob (`--pad` `--gap` `--flow`), never a constant; a
region takes `.pad`, a framed box `.card`, a control its own `em`; screenshot at four widths
before you merge.
