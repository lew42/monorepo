import L42View from "./L42View.js";
import L42Image from "./L42Image.js";
import { div, span, a } from "../core/View/View.js";

/* Tile: a flush media card, the "holy grail" of an image grid. Three rows, no inner gap:
 *   head   left: the thing that varies ("strength 0.45")   right: the cost ("$0.04")
 *   image  whole, never cropped (contain), at `ratio` (default 1)
 *   foot   left: the ID ("PV7-07")                         right: the model ("flux-dev")
 *   chips  optional, under the foot
 * { is: "tile", src, alt, ratio, head: [left, right], foot: [left, right], chips: [...], actions: [...], href, icon, state: "hover" }.
 * A slot is a string or a node ({ is: "pill", label: "★" }). `actions` are button nodes, shown on the image's right side
 * only on hover or focus (always on a touch screen). `href` makes the whole tile one link. Light card fill, full-strength
 * text, small type. Put tiles in `{ is: "cols", tile: "10em" }` or `{ is: "cols", n: 5, fixed: true }`; `gap: "0"` there
 * makes them flush, their 1px edges overlapping into one line. */
export default class L42Tile extends L42View {
	render(){
		const o = this.o;
		if (o.state) this.attr("data-state", o.state);
		if (o.head) L42Tile.row("l42-tile-head", o.head);
		div.c("l42-tile-media", () => {
			new L42Image({ src: o.src, alt: o.alt, ratio: o.ratio ?? 1, icon: o.icon, color: true, contain: true });
			if (o.actions?.length) div.c("l42-tile-actions", () => o.actions.forEach(b => L42View.build(L42View.button_node(b))));
		});
		if (o.foot) L42Tile.row("l42-tile-foot", o.foot);
		if (o.chips?.length) div.c("l42-tile-chips", () => o.chips.forEach(c => L42View.build(typeof c === "string" ? { is: "pill", label: c } : c)));
		// One link over the whole tile, under the actions; its name is the ID, else the head's left words.
		if (o.href) a.c("l42-tile-link").attr("href", o.href).attr("aria-label", L42Tile.words(o.foot?.[0] ?? o.head?.[0] ?? o.alt ?? "Open"));
	}

	// A left/right row: either side may be empty.
	static row(cls, [left, right] = []){
		return div.c(cls, () => {
			span.c("l42-tile-l", () => L42Tile.slot(left));
			if (right != null) span.c("l42-tile-r", () => L42Tile.slot(right));
		});
	}
	static slot(v){ if (v == null) return; typeof v === "object" ? L42View.build(v) : span(String(v)); }
	static words(v){ return typeof v === "object" ? (v.label ?? "Open") : String(v); }
}
L42View.register("tile", L42Tile);
