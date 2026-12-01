import L42View from "./L42View.js";
import { el, div, span } from "../core/View/View.js";

/* NavBar: the top bar. { is: "navbar", brand: "Lew42" | {title, icon}, links: ["Home", {label, active, link}], actions: [nodes] }.
 * Links scroll sideways when the bar is narrow; actions stay at the end. */
export default class L42NavBar extends L42View {
	static tag_for(){ return "nav"; }
	render(){
		const o = this.o, brand = typeof o.brand === "string" ? { title: o.brand } : o.brand;
		if (brand) div.c("l42-navbar-brand", () => {
			// The brand mark is a logo, in prime on purpose (as in Figma): data-logo tells the lint that contrast rules exempt it (WCAG 1.4.3, logotypes).
			if (brand.icon) L42View.icon(brand.icon).style("color", "var(--l42-prime)").attr("data-logo", "");
			span(brand.title ?? "");
		});
		if (o.links?.length) div.c("l42-navbar-links", () => o.links.forEach(l => {
			l = typeof l === "string" ? { label: l } : l;
			const a = el("a").attr("href", l.link ?? "#").text(l.label);
			if (l.active) a.attr("data-active", "");
		}));
		if (o.actions?.length || this.fill || o.children) div.c("l42-navbar-actions", () => { L42View.build(o.actions); this.kids(); });
	}
}
L42View.register("navbar", L42NavBar);
