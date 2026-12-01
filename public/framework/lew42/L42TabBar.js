import L42View from "./L42View.js";
import { el, span } from "../core/View/View.js";

/* TabBar: { is: "tabbar", tabs: ["Feed", {label, icon, active}], bottom: true }.
 * Top tabs underline the active one in prime; `bottom` is the phone's bar (icon over label, equal widths). */
export default class L42TabBar extends L42View {
	static tag_for(){ return "nav"; }
	render(){
		this.flag("bottom");
		(this.o.tabs ?? []).forEach(t => {
			t = typeof t === "string" ? { label: t } : t;
			const tab = el.c("a", "l42-tab", () => {
				if (t.icon) L42View.icon(t.icon);
				span(t.label ?? "");
			}).attr("href", t.link ?? "#");
			if (t.active) tab.attr("data-active", "");
		});
	}
}
L42View.register("tabbar", L42TabBar);
