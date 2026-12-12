# Wide layouts: a catalogue, then /framework/ux/ as the first real case

The brief as given (2026-12-12), and the owner's follow-up ask relayed by voice-rkct the same day.

**The problem.** Pages act like a mobile column that got wider. On /framework/ux/ at 3440, the H1 and a few narrow paragraphs sit left-aligned, and about 80% of that first band is empty light-gray canvas. The preview widgets sit below, look zoomed out and small, and push down. Principle: never let a single paragraph own a whole row and kill all the space beside it. Every page should be planned for how it uses horizontal space; not everything has to be filled, but no big voids by default. Available width is not 3440: the left nav is always there (about 3000px left), and some pages open a right drawer. Everything stays responsive down to 400.

1. **A 'Wide layouts' catalogue page** next to the slices catalogue, linked from the ux and layouts indexes: full-bleed sections as rows; full-height columns (2 of ~1500, 3 of ~1000 at reading width); the intro beside the content (a narrow lead column beside a card wall, or the intro as the first masonry item); several rows above the fold; dashboards; cards inside sections that make their own columns. Note the visual-hierarchy cost of multi-column reading. Show each at 1920, the ~3000 usable width, with and without the right drawer, 1000 and 400.
2. **Fix /framework/ux/**: the preview widgets in a Masonry (or the best-fitting layout) at the top, beside or around the intro, no void; previews a sensible size, not tiny or zoomed out.
3. **grid-notes.md**: a short 'Using wide space' section with the principle, the planning checklist (how many things, how big, which split) and links to the catalogue.
4. **(Follow-up) Sticky lead panel**: the description and the demo controls in a narrow column LEFT of the demo, sticky and vertically centred (`position: sticky; top: 0; height: 100dvh` minus top chrome, flex centring, `align-self: start` so sticky works), staying in view while the masonry grows and stopping at the end of its section; stacked and not sticky on narrow screens. Apply it to /framework/ux/Masonry/ and the catalogue, and put it in grid-notes. Consider scrolling the newest item into view or a brief highlight.

Use framework tokens and the existing Masonry and Slice classes. Don't make anything worse: before/after shots at 400, 1000, 1920 and 3440, and lint.

## What was built (plan, decided)
- `ux/Masonry/Lead.js` (`class Lead extends View`), the one lead-panel class, used by all three pages; `align: "center"` is the owner's sticky lead panel.
- `ux/Masonry/wide/` the catalogue: ten patterns, each drawn inside a frame at a real page-area width (3152, 2848, 1664, 1360, 766, 400; measured), zoomed to fit, with the fold marked; a screen picker in the sticky lead.
- `/framework/ux/`: `own_title` (new Page flag) so the h1 sits in the lead; previews in a Masonry (target 440px) with the thumbs zoomed in by `ux.css`; the long-form sections side by side in a Masonry.
- `Masonry`: never more columns than items; `arrived()` flashes a streamed item.
- The layouts index (`styles/layouts/`) belongs to mastermind-layout-library, who was told the catalogue's address to link it.
