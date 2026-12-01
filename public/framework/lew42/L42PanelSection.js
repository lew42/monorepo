import L42View from "./L42View.js";
import { el, div, span } from "../core/View/View.js";

/* A panel's section: a header that opens and closes it, then its body. { is: "panel-section", title, closed, action, children } */
export default class L42PanelSection extends L42View {
	static tag_for(){ return "details"; }
	render(){
		const o = this.o;
		if (!o.closed) this.attr("open", "");
		el.c("summary", "l42-ctl", () => {
			L42View.icon("expand_more").ac("l42-caret");
			span.c("l42-t l42-label", o.title ?? "");
			if (o.action) L42View.icon(o.action).style("margin-inline-start", "auto");
		});
		div.c("l42-panel-section-body", () => this.kids());
	}
}
L42View.register("panel-section", L42PanelSection);
