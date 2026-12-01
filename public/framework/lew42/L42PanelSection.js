import L42View from "./L42View.js";
import { el, div, span } from "../core/View/View.js";

/* A panel's section: a header that opens and closes it, then its body.
 * { is: "panel-section", title, closed, check (a checkbox in the header, Figma's "enable this section"), action, children } */
export default class L42PanelSection extends L42View {
	static tag_for(){ return "details"; }
	render(){
		const o = this.o;
		if (!o.closed) this.attr("open", "");
		el.c("summary", "l42-ctl", () => {
			L42View.icon("expand_more").ac("l42-caret");
			span.c("l42-t l42-label", o.title ?? "");
			if (o.check != null){
				const cb = el("input").attr("type", "checkbox").ac("l42-ctl l42-panel-section-check").style("margin-inline-start", "auto");
				cb.el.checked = !!o.check;
			}
			if (o.action) L42View.icon(o.action).style("margin-inline-start", o.check != null ? "" : "auto");
		});
		div.c("l42-panel-section-body", () => this.kids());
	}
}
L42View.register("panel-section", L42PanelSection);
