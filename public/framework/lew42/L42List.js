import L42View from "./L42View.js";

/* List: items stacked with no gap. { is: "list", title, size: "h3" (the title style, h4 caps by default), divided, marker: "bullet" | "number", wrap: true (rows hold whole sentences: item text wraps instead of ending in an ellipsis), flush: true, items: [{label, icon, value, …}], children }.
 * A tree is a list whose items carry `depth` and `caret` ("open" | "closed" | "none").
 * Items are item props; a string is an item with that label. Inside a card it bleeds by its row padding so words line up.
 * `flush` on the list sets it on every item (a swatch specimen list); one item can still override its own. */
export default class L42List extends L42View {
	render(){
		if (this.o.title) L42View.text(this.o.title, this.o.size || "h4").ac("l42-list-title");
		this.flag("divided");
		this.flag("marker");
		this.flag("wrap");
		(this.o.items ?? []).forEach(i => L42View.build(typeof i === "string" ? { is: "item", label: i, flush: this.o.flush } : { is: "item", flush: this.o.flush, ...i }));
		this.kids();
	}
}
L42View.register("list", L42List);
