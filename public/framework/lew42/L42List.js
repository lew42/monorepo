import L42View from "./L42View.js";

/* List: items stacked with no gap. { is: "list", title, divided, items: [{label, icon, value, …}], children }.
 * Items are item props; a string is an item with that label. Inside a card it bleeds by its row padding so words line up. */
export default class L42List extends L42View {
	render(){
		if (this.o.title) L42View.text(this.o.title, "h4");
		this.flag("divided");
		(this.o.items ?? []).forEach(i => L42View.build(typeof i === "string" ? { is: "item", label: i } : { is: "item", ...i }));
		this.kids();
	}
}
L42View.register("list", L42List);
