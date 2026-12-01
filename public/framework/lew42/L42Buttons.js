import L42View from "./L42View.js";

/* A row of buttons that wraps: { is: "buttons", buttons: ["Cancel", { label: "Save", role: "primary" }], split: true }.
 * `split` shares the row evenly between the buttons (a fixed demo row, not the usual hug-and-wrap).
 * `fill` shares it evenly too, but a button never gets less than 10 × size/1 (160 at Default): below that the row wraps and
 * each button takes the full width. Figma's fixed-width pair (Index 2 Double Wide: 190 + 190 at 1000, stacked at 500).
 * Its side pad is size/1, so a two-word label still fits on one line in a 190 share. Off, buttons hug their words (law 12). */
export default class L42Buttons extends L42View {
	render(){
		this.flag("split");
		this.flag("fill");
		(this.o.buttons ?? []).forEach(b => L42View.build(L42View.button_node(b)));
		this.kids();
	}
}
L42View.register("buttons", L42Buttons);
