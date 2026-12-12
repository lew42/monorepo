import View, { div } from "../../core/View/View.js";

View.stylesheet(import.meta, "Slice.css");

/* Slice — a preset row cut into unit-width columns: single (1, about 500px), double (2, about 1000px) and quad
 * (4, about 2000px). Each slot is a column stack (flex column with `--gap`), so it can hold several cards.
 *
 *     new Slice({ units: [2, 1, 1], fill: (slot, units, i) => card(...) });   // a double, then two singles
 *     new Slice({ units: ["narrow", 2, "narrow"], fill });                       // small · big · small
 *     new Slice({ units: [4], fill: () => new Slice({ units: [2, 2], nested: true, fill }) });   // a quad holding doubles
 *
 * Widths: a slot of N units is at least N × `--unit-min` (280px) plus the gaps inside it, and grows by N, so a double
 * is always two singles and a gap wide. The row is at most its units × `--unit` (500px) plus gaps, so a quad is about
 * 2000px even on a 3440 screen. When the slots no longer fit, the row wraps (a double drops to its own line, then to
 * full width on a phone); a slot on a short line stretches, so no hole is left in the middle.
 * `nested: true` stretches the slots to equal height (a pair inside a quad has no void under its shorter card).
 *
 * A Slice is a PRESET: the page decides the cut. A bucket of unknown items goes in a Masonry instead
 * (masonry/doc/masonry-and-bento.md, "Masonry is the default").
 */
export default class Slice extends View {

	classify(){ this.ac("ux-slice"); }

	render(){
		const units = this.units ?? [1];
		const width = u => u === "narrow" ? 1 : Number(u) || 1;
		const total = units.reduce((sum, u) => sum + width(u), 0);
		this.style("--total", String(total));
		if (this.nested) this.el.dataset.nested = "";
		this.slots = units.map((u, i) => div.c("ux-slice-slot", slot => {
			if (u === "narrow") slot.el.dataset.narrow = "";
			else slot.style("--units", String(width(u)));
			this.fill?.(slot, u, i);
		}));
	}
}
