import L42View from "./L42View.js";

/* Sidebar: a card-fill column of flush panels and lists, divided. { is: "sidebar", children }.
 * Its width comes from the shell it sits in (300-400px), so it is Mobile scale inside any screen. */
export default class L42Sidebar extends L42View {
	static tag_for(){ return "aside"; }
	prerender(){ super.prerender(); if (!this.o.scale) this.attr("data-scale", "mobile"); }
}
L42View.register("sidebar", L42Sidebar);
