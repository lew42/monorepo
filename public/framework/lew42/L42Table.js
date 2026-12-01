import L42View from "./L42View.js";
import { thead, tbody, tr, th, td, span } from "../core/View/View.js";

/* Table: rows of values under column headings. { is: "table", columns: ["Name", { label: "Amount", align: "end" }], rows: [["Ana", "$120"], …] }.
 * `align: "end"` right-aligns a column (numbers). A cell is a string, or a node ({ is: "pill", label: "Paid" }).
 * It fills its column and its cells wrap rather than overflow; the outer cells have no side padding, so the words line up with a card's. */
export default class L42Table extends L42View {
	static tag_for(){ return "table"; }
	render(){
		const cols = (this.o.columns ?? []).map(c => typeof c === "string" ? { label: c } : c);
		const cell = (make, value, col) => make(() => {
			if (value && typeof value === "object") L42View.build(value);
			else span.c("l42-t l42-small", String(value ?? ""));
		}).attr("data-align", col?.align === "end" ? "end" : null);
		if (cols.length) thead(() => tr(() => cols.forEach(c => cell(th, c.label, c))));
		tbody(() => (this.o.rows ?? []).forEach(r => tr(() => r.forEach((v, i) => cell(td, v, cols[i])))));
	}
}
L42View.register("table", L42Table);
