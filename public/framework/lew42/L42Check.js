import L42View from "./L42View.js";
import { el, span } from "../core/View/View.js";

/* Checkbox or radio with its label: { is: "check", label, on, radio: true, group, disabled,
 *   state: "hover" | "pressed" | "focus" | "disabled" }. */
export default class L42Check extends L42View {
	static tag_for(){ return "label"; }
	render(){
		const o = this.o;
		const input = el("input").attr("type", o.radio ? "radio" : "checkbox");
		if (o.group) input.attr("name", o.group);
		if (o.on) input.el.checked = true;
		if (o.disabled) input.el.disabled = true;
		if (o.state) input.attr("data-state", o.state);
		if (o.label) span.c("l42-t l42-body", o.label);
	}
}
L42View.register("check", L42Check);
