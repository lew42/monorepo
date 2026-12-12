# Results viewer + design-site layout audit (2026-12-12)

Repo: C:/Code/lew42/design. Page: design.localhost/results/shoulder-mouse/<gen>/ (the explorer, `public/parts/Generation.js`).

## Part 1 — the 3-column results viewer (preview rail left, selected item centre, variants right)

1. **Drill-down rail:** the rail always shows the siblings of the current level. Clicking a group drills in, so the
   rail becomes that group's children. A breadcrumb at the top shows the path; clicking a crumb or pressing Escape goes
   up a level. The same tree model, browsed one level at a time.
2. **Centre viewer:** strict full-height layout (viewport minus chrome, grid rows like auto 1fr auto), zero page
   scroll, no "almost fits" few-pixel scroll. Default fit (object-fit: contain, never upscaled past 100%). Double-click
   or 1 toggles fit vs actual pixels. Wheel or pinch zooms around the cursor; drag pans. Images vary in ratio and size.
3. Extend the classes the page uses, don't fork. Use framework tokens (--pad, --gap, --size) and ux/Masonry where they fit.

## Part 2 — layout audit (minion-layout-audit, brief: audit-brief.md)

List templates/layouts and their mechanism, padding token usage, layout-vs-content misfits; fix the clear low-risk
issues; a recommendation doc for the bigger ones.

## Both

Don't make anything worse: before/after shots at 400, 1920, 3440 and lint. Commit and push the design repo.

## Decisions (Part 1)

- The rail sits inside the centre column, left of the image, mirroring the variants strip on its right; the left and
  right shell panels keep the origin story and the output facts (the owner's Dec 8 spec). Siblings left the right panel.
  Alternative: replace the left panel with the rail — loses the prompt/inputs view the owner asked for on Dec 8.
- A card is both an image and a group: a click selects it; its "n ▸" badge, a second click once current, ↓, or a
  variant click drills in. Alternative: a click always drills (the brief's literal words) — then an image with
  variants could never be viewed from its own level.
- Batch crumb = the batches level in the rail; the project crumb still leaves to the project board.
- The level follows the parent you drilled in from (`via`), since images can have several parents.
