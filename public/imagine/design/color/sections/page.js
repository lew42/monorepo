import { Page, View, p } from "/app.js";

// The sibling study's sheet (sliders, slider row, takeaway box); the walls' own sheet, sections.css, was never committed.
View.stylesheet(import.meta, "../color-study.css");

/**
 * Where two grounds meet (2026-09-17). The owner's ask: "how white interacts with light
 * gray, how dark interacts with light … entire sections, where they meet, whether one is
 * nested inside the other creates a whole visual effect."
 *
 * Layout (the five questions). Container: a page under the /imagine/ COLUMNS host, so
 * there is no page grid — `wide` is meaningless, prose is capped at `--measure`, and the
 * two walls are divs, so the cap does not reach them. Size: `full`, the word every
 * sibling under /imagine/design/ wears. Own layout: `.grid.auto` with `--column: 19rem` —
 * the site's word for a wall; one cell at 400, three at 1280, seven or eight at 3440.
 * Regions: three, in importance order — the sliders with the live sentence under them,
 * the stacked wall, the nested wall. Preview: core's default card; the parent links it
 * in a sentence of its own.
 *
 * ⚠ The study itself (`sections.js`) is missing from the repo; see the note in content().
 */
export default new Page({
	meta: import.meta,
	title: "Sections",
	description: "Every pairing of grounds, and every nesting.",
	icon: "layers",
	width: "full",

	content(){
		p("The live study for this page (sections.js, the SectionsStudy class, with its stylesheet and its decisions.md) was never committed, so only the question is left here.");
	},
});
