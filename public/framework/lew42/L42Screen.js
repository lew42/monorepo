import L42View from "./L42View.js";
import { div } from "../core/View/View.js";

/* Screen: a design frame at its real width, like a Figma frame. { is: "screen", width: 500 | 1000 | 1920, mode, label, children }.
 * The width picks the Scale mode (500 Mobile, 1000 Default, 1920 Desktop) unless `scale` says otherwise; both modes go on
 * the frame, not on this outer box. When the column is narrower than the frame, the frame is zoomed down (CSS zoom), never reflowed. */
export default class L42Screen extends L42View {
	prerender(){
		const { scale, mode } = this.o;
		this.o = { ...this.o, scale: undefined, mode: undefined, frame_scale: scale, frame_mode: mode };
		super.prerender();
	}
	render(){
		const o = this.o, w = Number(o.width ?? 500);
		const frame = div.c("l42-screen-frame", () => this.kids()).style("--l42-w", `${w}px`)
			.attr("data-scale", o.frame_scale ?? (w <= 600 ? "mobile" : w <= 1200 ? "default" : "desktop"));
		if (o.frame_mode) frame.attr("data-mode", o.frame_mode);
		if (o.label) L42View.text(o.label, "small").ac("l42-screen-label");
		const fit = () => { frame.el.style.zoom = String(Math.min(1, this.el.clientWidth / w) || 1); };
		if (typeof ResizeObserver !== "undefined") new ResizeObserver(fit).observe(this.el);
		requestAnimationFrame(fit);
	}
}
L42View.register("screen", L42Screen);
