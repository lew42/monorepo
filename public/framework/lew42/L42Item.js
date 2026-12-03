import L42View from "./L42View.js";
import L42Avatar from "./L42Avatar.js";
import { el, div, span } from "../core/View/View.js";

/* Item: one row. { is: "item", icon | avatar: true | {name, src} | swatch: "<css colour/var>", label, sub, value, toggle: true|false, check, chevron, trail, selected, link,
 *   depth: 2, caret: "open" | "closed" | "none" (a tree row), state: "hover" | "pressed" | "focus" (a link row only, for a demo specimen), flush: true }.
 * The leading part, the words (they fill the row), then the trailing part. `swatch` is a small solid-colour square — a token specimen row (the Color page).
 * `flush` drops the row's own padding: a specimen row (a swatch list) sits flush in its own card already, unlike a clickable
 * tree/nav/menu row, which keeps its padding as a hover/tap target. */
export default class L42Item extends L42View {
	static tag_for(o){ return o.link ? "a" : "div"; }
	// Shares its row body with Page.css's `.page-row` (css-theme-pairs, 2026-12-02) — see l42.css's `.l42-item`.
	classify(){ super.classify(); this.ac("page-row"); }
	render(){
		const o = this.o;
		if (o.link) this.attr("href", o.link);
		if (o.state) this.attr("data-state", o.state);
		this.flag("selected");
		this.flag("flush");
		if (o.depth) this.style("--l42-depth", String(o.depth));
		if (o.caret) L42View.icon(o.caret === "open" ? "expand_more" : "chevron_right").ac("l42-caret").attr("data-caret", o.caret);
		if (o.swatch) div.c("l42-item-swatch").style("background", o.swatch);
		else if (o.avatar) new L42Avatar(typeof o.avatar === "object" ? o.avatar : { name: o.label });
		else if (o.icon) L42View.icon(o.icon);
		div.c("l42-item-text", () => {
			const label = span.c("l42-t l42-body", o.label ?? "");
			if (o.sub) label.style("font-weight", "700");
			if (o.sub) span.c("l42-t l42-small l42-muted", o.sub);
		});
		if (o.value != null) span.c("l42-item-value l42-t l42-small", String(o.value));   // Figma Row Meta: ts=small, muted
		if (o.toggle != null){ const t = el("input").attr("type", "checkbox").attr("role", "switch").ac("l42-switch"); t.el.checked = !!o.toggle; }
		if (o.check != null){ const c = el("input").attr("type", "checkbox").style("accent-color", "var(--l42-prime)"); c.el.checked = !!o.check; }
		if (o.chevron) L42View.icon("chevron_right").style("color", "var(--l42-muted)");
		if (o.trail) L42View.icon(o.trail).style("color", "var(--l42-muted)");
		this.kids();
	}
}
L42View.register("item", L42Item);
