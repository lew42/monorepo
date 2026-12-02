import L42View from "./L42View.js";

/* Sidebar: a card-fill column of flush panels and lists, divided. { is: "sidebar", children }.
 * Its width comes from the shell it sits in (300-400px); it's a size container itself (l42.css), so its text
 * sizes by that narrow column, not by the wider shell around it. */
export default class L42Sidebar extends L42View {
	static tag_for(){ return "aside"; }
}
L42View.register("sidebar", L42Sidebar);
