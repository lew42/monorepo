import L42View from "./L42View.js";
import { div } from "../core/View/View.js";

/* Screen: a design frame at its real width, like a Figma frame. { is: "screen", width: 500 | 1000 | 1920, mode, label, children }.
 * `mode` goes on the frame, not on this outer box. The frame's content is a size container (l42.css), so it sizes
 * itself from the frame's own real width, not the window's — no Scale mode to pick. When the column is narrower
 * than the frame, the frame is zoomed down (CSS zoom), never reflowed. */
export default class L42Screen extends L42View {
	prerender(){
		const { mode } = this.o;
		this.o = { ...this.o, mode: undefined, frame_mode: mode };
		super.prerender();
	}
	render(){
		const o = this.o, w = Number(o.width ?? 500);
		const frame = div.c("l42-screen-frame", () => this.kids()).style("--l42-w", `${w}px`);
		if (o.frame_mode) frame.attr("data-mode", o.frame_mode);
		if (o.label) L42View.text(o.label, "small").ac("l42-screen-label");
		const fit = () => { frame.el.style.zoom = String(Math.min(1, this.el.clientWidth / w) || 1); };
		if (typeof ResizeObserver !== "undefined") new ResizeObserver(fit).observe(this.el);
		requestAnimationFrame(fit);
	}
}
L42View.register("screen", L42Screen);
