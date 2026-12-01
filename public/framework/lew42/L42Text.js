import L42View from "./L42View.js";

/* Text: { is: "text", text, as: "h1 | h2 | h3 | h4 | body | label | small | muted" }. It fills its column; it never has a width. */
export default class L42Text extends L42View {
	static tag_for(o){ return /^h[1-4]$/.test(o.as) ? o.as : "p"; }
	render(){
		const as = this.o.as || "body";
		this.ac("l42-t", as === "muted" ? "l42-body l42-muted" : `l42-${as}`);
		this.text(this.o.text ?? "");
	}
}
L42View.register("text", L42Text);
