import L42View from "./L42View.js";
import Font from "../core/App/Font.js";

/* Scope: the root that carries the tokens. { is: "scope", mode: "dark", children }. Paints nothing.
 * The kit names Montserrat and Material Icons (l42.css, L42View.icon()) but loads neither itself —
 * a page that skips the lew42 theme (no app.font() call) got system-ui and the icon's own name as
 * text. Font.load() is memoized by name, so a scope made on every page costs one fetch per font, ever. */
export default class L42Scope extends L42View {
	prerender(){ super.prerender(); this.ac("l42"); Font.load("Montserrat"); Font.load("Material Icons"); }
}
L42View.register("scope", L42Scope);
