import L42View from "./L42View.js";
import { el, span } from "../core/View/View.js";

/* TabBar: { is: "tabbar", tabs: ["Feed", {label, icon, active, state}], bottom: true }.
 * Top tabs underline the active one in prime; `bottom` is the phone's bar (icon over label, equal widths).
 * A tab's `state` ("hover" | "pressed" | "focus") forces that look for a demo specimen. */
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
			if (t.state) tab.attr("data-state", t.state);
		});
	}
}
L42View.register("tabbar", L42TabBar);
