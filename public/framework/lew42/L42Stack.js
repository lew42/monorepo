import L42View from "./L42View.js";

/* Stack: a wrapper that only spaces (no background, no padding). { is: "stack", row: true, gap: "text" | "small" | "0" | "pad", align: "start", split: true, scroll: true, children }.
 * A row centres its children vertically; `align: "start"` tops them (two lists of different heights side by side).
 * `split` (a row) shares the width evenly between children instead of hugging each one's own content — a stat band
 * spread left/centre/right, not packed to the left. `scroll` (a row) never wraps and overflows sideways instead —
 * a carousel's cut-off card, not a second line. `gap: "pad"` spaces the children by the scale's pad (80 at Desktop):
 * Figma's gap between full-width bands, the frame's own fill showing between them, with no wrapper fill or pad (law 3). */
export default class L42Stack extends L42View {
	render(){
		if (this.o.row) this.attr("data-dir", "row");
		this.flag("gap");
		this.flag("align");
		this.flag("split");
		this.flag("scroll");
		this.kids();
		// A child's own `basis` sets inline flex-shrink:1 (it's meant to shrink in a row that narrows); a
		// scroll row wants the opposite, so it overrides just that one longhand on top, never fighting it with CSS.
		if (this.o.scroll) [...this.el.children].forEach(c => c.style.flexShrink = "0");
	}
}
L42View.register("stack", L42Stack);
