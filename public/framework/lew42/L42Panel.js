import L42View from "./L42View.js";
import L42Button from "./L42Button.js";
import { div } from "../core/View/View.js";

/* Panel: zero padding, zero gap, flush rows split by panel-border lines (like Figma's properties panel).
 * { is: "panel", title, actions: ["add", "more_horiz"], children: [panel-section, list, …] } */
export default class L42Panel extends L42View {
	render(){
		const o = this.o;
		if (o.title) div.c("l42-panel-head", () => {
			L42View.text(o.title, "label");
			(o.actions ?? []).forEach(a => new L42Button({ icon: a, role: "ghost" }));
		});
		this.kids();
	}
}
L42View.register("panel", L42Panel);
