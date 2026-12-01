import L42View from "./L42View.js";
import { el, div } from "../core/View/View.js";

/* Field: label, then the box. { is: "field", label, placeholder, value, type, rows (a textarea), icon, trail, hint,
 *   disabled, state: "hover" | "pressed" | "focus" | "disabled" (forces the box's own state for a demo specimen),
 *   outline: true (Index 1's own Field variant — white fill, a 1px border always, not just on focus) }.
 * Covers input, search, select-look, password and date, as Figma's Field does. */
export default class L42Field extends L42View {
	static tag_for(){ return "label"; }
	render(){
		const o = this.o;
		if (o.label) L42View.text(o.label, "label");
		const box = div.c("l42-field-box", () => {
			if (o.icon) L42View.icon(o.icon);
			const input = o.rows ? el("textarea").attr("rows", String(o.rows)) : el("input").attr("type", o.type ?? "text");
			input.ac("l42-ctl");
			if (o.placeholder) input.attr("placeholder", o.placeholder);
			if (o.value != null) input.el.value = o.value;
			if (o.trail) L42View.icon(o.trail);
			if (o.disabled){ input.el.disabled = true; input.attr("aria-disabled", "true"); }
			if (o.state) input.attr("data-state", o.state);
		});
		if (o.state) box.attr("data-state", o.state);
		if (o.outline) box.attr("data-outline", "");
		if (o.hint) L42View.text(o.hint, "small").ac("l42-muted");
	}
}
L42View.register("field", L42Field);
