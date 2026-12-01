import L42View from "./L42View.js";

/* Stack: a wrapper that only spaces (no background, no padding). { is: "stack", row: true, gap: "text" | "0", children }. */
export default class L42Stack extends L42View {
	render(){
		if (this.o.row) this.attr("data-dir", "row");
		this.flag("gap");
		this.kids();
	}
}
L42View.register("stack", L42Stack);
