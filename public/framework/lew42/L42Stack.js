import L42View from "./L42View.js";

/* Stack: a wrapper that only spaces (no background, no padding). { is: "stack", row: true, gap: "text" | "0", align: "start", split: true, children }.
 * A row centres its children vertically; `align: "start"` tops them (two lists of different heights side by side).
 * `split` (a row) shares the width evenly between children instead of hugging each one's own content — a stat band
 * spread left/centre/right, not packed to the left. */
export default class L42Stack extends L42View {
	render(){
		if (this.o.row) this.attr("data-dir", "row");
		this.flag("gap");
		this.flag("align");
		this.flag("split");
		this.kids();
	}
}
L42View.register("stack", L42Stack);
