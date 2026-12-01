import L42View from "./L42View.js";
import { span } from "../core/View/View.js";

/* Button: { is: "button", label, role: "secondary" (default) | "primary" | "ghost" | "danger", icon, trail, full, link }.
 * One primary per screen. Icon only (no label) makes the square icon button. It wraps its words; it never sticks out. */
export default class L42Button extends L42View {
	static tag_for(o){ return o.link ? "a" : "button"; }
	render(){
		const o = this.o;
		this.ac("l42-ctl");
		if (o.link) this.attr("href", o.link);
		if (o.role && o.role !== "secondary") this.attr("data-role", o.role);
		this.flag("full");
		if (!o.label) this.attr("data-icon-only", "").attr("aria-label", o.icon ?? "");
		if (o.icon) L42View.icon(o.icon);
		if (o.label) span(o.label);
		if (o.trail){ this.attr("data-trail", ""); L42View.icon(o.trail); }
	}
}
L42View.register("button", L42Button);
