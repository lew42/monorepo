import L42View from "./L42View.js";

/* Columns: { is: "cols", n: 3, children }. n columns when they fit, stacking when a column would go under `floor` (16em).
 * Each column picks its own Scale mode from its width (scale "fit", see L42View.fit) unless it set one, or `fit: false`.
 * `masonry: true` reads down each column (CSS columns) instead of a row grid, so children of uneven height leave no
 * void under the shorter ones in a row — use it for a card group whose children vary in height. */
export default class L42Cols extends L42View {
	render(){
		this.style("--l42-n", String(this.o.n ?? 2));
		if (this.o.floor) this.style("--l42-floor", this.o.floor);
		this.flag("gap");
		this.flag("stretch");
		this.flag("masonry");
		this.kids();
		if (this.o.fit !== false) [...this.el.children].forEach(c => c.dataset.scale || L42View.fit(c));
	}
}
L42View.register("cols", L42Cols);
