import L42View from "./L42View.js";
import L42Cols from "./L42Cols.js";

/* Section: the base behind cards (section-fill, pad, gap). { is: "section", kicker, title, text, cols: 3, flush, children }.
 * With `cols`, the children sit in that many columns. */
export default class L42Section extends L42View {
	static tag_for(){ return "section"; }
	render(){
		const o = this.o;
		this.flag("flush");
		if (o.kicker) L42View.text(o.kicker, "h4");
		if (o.title) L42View.text(o.title, o.size || "h2");
		if (o.text) L42View.text(o.text, "body");
		if (o.cols) new L42Cols({ n: o.cols, stretch: o.stretch }, () => this.kids());
		else this.kids();
	}
}
L42View.register("section", L42Section);
