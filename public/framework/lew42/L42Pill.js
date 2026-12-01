import L42View from "./L42View.js";
import { span } from "../core/View/View.js";

/* Pill: a small rounded tag. { is: "pill", label, role: "prime" (a count) | "outline" (pending), icon }. */
export default class L42Pill extends L42View {
	static tag_for(){ return "span"; }
	render(){
		if (this.o.role) this.attr("data-role", this.o.role);
		if (this.o.icon) L42View.icon(this.o.icon);
		span(String(this.o.label ?? ""));
	}
}
L42View.register("pill", L42Pill);
