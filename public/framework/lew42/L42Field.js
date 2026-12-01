import L42View from "./L42View.js";
import { el, div } from "../core/View/View.js";

/* Field: label, then the box. { is: "field", label, placeholder, value, type, rows (a textarea), icon, trail, hint }.
 * Covers input, search, select-look, password and date, as Figma's Field does. */
export default class L42Field extends L42View {
	static tag_for(){ return "label"; }
	render(){
		const o = this.o;
		if (o.label) L42View.text(o.label, "label");
		div.c("l42-field-box", () => {
			if (o.icon) L42View.icon(o.icon);
			const input = o.rows ? el("textarea").attr("rows", String(o.rows)) : el("input").attr("type", o.type ?? "text");
			input.ac("l42-ctl");
			if (o.placeholder) input.attr("placeholder", o.placeholder);
			if (o.value != null) input.el.value = o.value;
			if (o.trail) L42View.icon(o.trail);
		});
		if (o.hint) L42View.text(o.hint, "small").ac("l42-muted");
	}
}
L42View.register("field", L42Field);
