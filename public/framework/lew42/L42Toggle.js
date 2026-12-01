import L42View from "./L42View.js";
import { el, span } from "../core/View/View.js";

/* Toggle: { is: "toggle", on: true, label, disabled, state: "hover" | "pressed" | "focus" | "disabled" }.
 * With a label it is the toggle row (label left, switch right). */
export default class L42Toggle extends L42View {
	static tag_for(o){ return o.label ? "label" : "span"; }
	render(){
		const o = this.o;
		if (o.label){ this.ac("l42-toggle-row"); span.c("l42-t l42-body", o.label); }
		const input = el("input").attr("type", "checkbox").attr("role", "switch").ac("l42-switch");
		if (o.on) input.el.checked = true;
		if (o.disabled) input.el.disabled = true;
		if (o.state) input.attr("data-state", o.state);
	}
}
L42View.register("toggle", L42Toggle);
