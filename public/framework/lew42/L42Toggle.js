import L42View from "./L42View.js";
import { el, span } from "../core/View/View.js";

/* Toggle: { is: "toggle", on: true, label }. With a label it is the toggle row (label left, switch right). */
export default class L42Toggle extends L42View {
	static tag_for(o){ return o.label ? "label" : "span"; }
	render(){
		if (this.o.label){ this.ac("l42-toggle-row"); span.c("l42-t l42-body", this.o.label); }
		const input = el("input").attr("type", "checkbox").attr("role", "switch").ac("l42-switch");
		if (this.o.on) input.el.checked = true;
	}
}
L42View.register("toggle", L42Toggle);
