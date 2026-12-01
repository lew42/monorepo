import L42View from "./L42View.js";
import { div } from "../core/View/View.js";

/* Stat: a label and its big number, or a lead icon and its label (a "feature": icon, bold label, muted sub).
 * { is: "stat", value: "1,284", label: "Members", sub: "+12% this week" } or { is: "stat", icon: "check_circle", label: "Fast", sub: "Small pages, few parts." }
 * flip: true — Index 1's own Stat variant, the value above the label (Index 3's default Stat, the label above the value, is unchanged). */
export default class L42Stat extends L42View {
	render(){
		const o = this.o;
		if (o.icon){
			L42View.icon(o.icon).ac("l42-stat-icon");
			L42View.text(o.label ?? "", "label");
		} else if (o.flip){
			div.c("l42-stat-value", String(o.value ?? ""));
			L42View.text(o.label ?? "", "h4");
		} else {
			L42View.text(o.label ?? "", "h4");
			div.c("l42-stat-value", String(o.value ?? ""));
		}
		if (o.sub) L42View.text(o.sub, "small").ac("l42-muted");
		this.kids();
	}
}
L42View.register("stat", L42Stat);
