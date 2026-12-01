import L42View from "./L42View.js";

/* Scope: the root that carries the tokens. { is: "scope", scale: "auto", mode: "dark", children }. Paints nothing. */
export default class L42Scope extends L42View {
	prerender(){ super.prerender(); this.ac("l42"); }
}
L42View.register("scope", L42Scope);
