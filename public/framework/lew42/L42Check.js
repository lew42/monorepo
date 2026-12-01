import L42View from "./L42View.js";
import { el, span } from "../core/View/View.js";

/* Checkbox or radio with its label: { is: "check", label, on, radio: true, group }. */
export default class L42Check extends L42View {
	static tag_for(){ return "label"; }
	render(){
		const input = el("input").attr("type", this.o.radio ? "radio" : "checkbox");
		if (this.o.group) input.attr("name", this.o.group);
		if (this.o.on) input.el.checked = true;
		if (this.o.label) span.c("l42-t l42-body", this.o.label);
	}
}
L42View.register("check", L42Check);
