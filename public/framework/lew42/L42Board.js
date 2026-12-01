import L42View from "./L42View.js";
import { div, span, el } from "../core/View/View.js";

/* Board: Figma's bird's-eye view of a page of 1920 designs. { is: "board", file, width: 1920, gap: 60, frames: [{ name, figma, node }] }.
 * Each frame is laid out at its true design width (1920 at Desktop scale), never reflowed, and the whole board is zoomed
 * (CSS zoom) to fit the window: one frame across up to ~2600px of window (1920 fills it, 1440 shows it at 75%), two side
 * by side from 2600 (3440), three from 4100. A narrow window zooms further (1000 shows it at half size) rather than reflowing:
 * a 1920 design squeezed to 1000 breaks (its masonry and app shell were drawn for 1920), and the twin must never show a broken layout.
 * `figma` is the frame's node id in `file`: its label gets an "Open in Figma" link to that exact node.
 * `height` fixes the frame's height (a Screen is 1080), and its one child fills it. With `scroll` the content runs past
 * the bottom edge and scrolls, so the cut at the fold shows there is more below. */
// A frame's own id (so #<slug> on a board page lands on its section), from its explicit `id` or its `name`.
const slug = (s) => String(s ?? "").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

export default class L42Board extends L42View {
	render(){
		const o = this.o, gap = o.gap ?? 60;
		let col;
		const cols = div.c("l42-board-cols", () => (o.frames ?? []).forEach(f => div.c("l42-board-frame", () => {
			div.c("l42-board-label", () => {
				span(f.name ?? "");
				if (f.figma && o.file) el.c("a", "", "Open in Figma").attr("target", "_blank").attr("rel", "noopener")
					.attr("href", `https://www.figma.com/design/${o.file}/?node-id=${f.figma.replace(":", "-")}`);
			});
			const body = div.c("l42-board-body", () => L42View.build(f.node));
			if (f.height) body.style("height", `${f.height}px`).attr("data-fixed", "");
			if (f.scroll) body.attr("data-scroll", "");
		}).attr("id", slug(f.id ?? f.name)).attr(f.col != null && f.col !== col ? "data-col-start" : "data-frame", (col = f.col, ""))));
		const fit = () => {
			const avail = this.el.clientWidth; if (!avail) return;
			const w = o.width ?? 1920;
			const n = Math.min(o.frames?.length ?? 1, avail >= 4100 ? 3 : avail >= 2600 ? 2 : 1);
			const total = n * w + (n - 1) * gap;
			this.style("--l42-frame-w", `${w}px`).style("--l42-board-gap", `${gap}px`).style("--l42-z", String(avail / total));
			cols.attr("data-cols", String(n)).style("column-count", String(n)).style("width", `${total}px`).style("zoom", String(avail / total));
			cols.el.querySelectorAll(":scope > .l42-board-frame > .l42-board-body").forEach(b => b.dataset.scale = w >= 1500 ? "desktop" : "default");
		};
		if (typeof ResizeObserver !== "undefined") new ResizeObserver(fit).observe(this.el);
		requestAnimationFrame(fit);
		// The browser's own anchor scroll runs before this view is even attached to the document (Router awaits the
		// whole chain's `loading` first) and before `fit()` sets the zoom — so it silently lands nowhere, or short/long.
		// Redo it once both are true: retry each frame until `this.el` is actually in the document.
		if (location.hash) (function retry(el){
			if (!document.contains(el)) { requestAnimationFrame(() => retry(el)); return; }
			const target = document.getElementById(location.hash.slice(1));
			if (target && el.contains(target)) requestAnimationFrame(() => target.scrollIntoView());
		})(this.el);
	}
}
L42View.register("board", L42Board);
