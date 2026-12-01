import L42View from "./L42View.js";

/* A row of buttons that wraps: { is: "buttons", buttons: ["Cancel", { label: "Save", role: "primary" }] }. */
export default class L42Buttons extends L42View {
	render(){
		(this.o.buttons ?? []).forEach(b => L42View.build(L42View.button_node(b)));
		this.kids();
	}
}
L42View.register("buttons", L42Buttons);
