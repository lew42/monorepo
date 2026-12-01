import L42View from "./L42View.js";
import { div } from "../core/View/View.js";

/* App shell: { is: "shell", top: node, left: node, right: node, bottom: node, flush, height: 1080, scroll: true, children (the main area) }.
 * From 900px of its own width the sidebars sit beside main; under it they stack (left, main, right).
 * `height` fixes the shell's own height (sidebars keep it, matching a Screen demo rather than a loose page); with `scroll`
 * the main column clips and scrolls at that height instead of growing past it, the sidebars staying full height. */
export default class L42Shell extends L42View {
	render(){
		const o = this.o;
		if (o.height) this.style("height", `${o.height}px`).attr("data-fixed", "");
		if (o.scroll) this.attr("data-scroll", "");
		L42View.build(o.top);
		const body = div.c("l42-shell-body", () => {
			L42View.build(o.left);
			const main = div.c("l42-shell-main", () => this.kids());
			if (o.flush) main.attr("data-flush", "");
			L42View.build(o.right);
		});
		if (o.left) body.attr("data-left", "");
		if (o.right) body.attr("data-right", "");
		L42View.build(o.bottom);
	}
}
L42View.register("shell", L42Shell);
