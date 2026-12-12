import { div, span } from "../../core/View/View.js";
import demo from "./demo.js";

/* Patches demo.exhibit() on — this is config over that assembly. */
import "./exhibit.js";

/* The site's one control surface, where `parts:` puts its chips. Imported as
   `panel` so `layout` can stay the page's own method throughout this file. */
import panel from "../layout/layout.js";
import { btn } from "../layout/controls.js";

/**
 * demo.layout(config) — a whole PAGE as a demo page, the way `demo.page()` is a
 * function and `demo.tree()` is a site tree. One catalog leaf, config only:
 *
 *     export default new Page(demo.layout({
 *         meta: import.meta, title: "Docs",
 *         twin: true, parts: "header rail toc footer",
 *         layout(){ return div.c("page full fill flex v", () => { … }); },
 *     }));
 *
 * `layout()` returns its own `div.c("page …")` — the class string is the lesson, so
 * it has to be the first line of what the reader is shown — and it is what prints as
 * the definition. The three optional keys:
 *
 *   twin    the specimen is a SCREEN, so it paints its own ground — a layout's
 *           unpainted bands would otherwise show the stage's board straight through.
 *           ⚠ It used to also swap the stage for a two-up, one handle between a live
 *             390 and a live 3440. That was a second width mechanism beside the
 *             stage's own presets, saying the same thing — `mobile` and `mega` ARE
 *             the comparison. Deleted with `two.js` (demo-merge step 3)
 *   parts   the layout's modular regions, space separated. Each is a chip in the
 *           panel and a `this.shows(name)` in `layout()` — a checkbox, never a
 *           with-and-without pair of sibling pages
 *   height  a height for the frame, only where the shape wears `fill`
 *
 * Design record: readme.md.
 */
demo.layout = config => ({
	classes: "standard",
	off: new Set(),

	shows(part){ return !this.off.has(part); },

	/* The card is a whole 16:10 SCREEN scaled to the card (`.demo-thumb-screen`,
	   demo.css): the zoom steps with the card's width, so the layout always lays out
	   at a desktop's width and a bigger card is simply easier to read. A `fill` shape
	   pins its footer with no void above it. Its natural height would instead be the
	   top fifth of a 4000px document, cut mid-sentence, which read as unfinished.
	   ⚠ NEVER two device panes in one card: each is half a card wide, and a 3440 screen
	     at a fourteenth of size is a grey smudge — "too hard to see" (the owner,
	     2026-08-17). The stage's width presets are the comparison now. */
	preview(nav){
		return this.preview_card(nav, () => div.c("demo-thumb-screen", () => this.frame("100%")));
	},

	content(){
		demo.exhibit({
			page: this,
			stage: steer => this.stage(steer),
			def: this.layout,
			file: this.meta && new URL("page.js", this.meta.url).pathname,
			note: this.note,
		});
	},

	// One stage, one width mechanism: the bar steers the render, and a parts chip
	// re-runs the frame in it.
	stage(steer){
		return demo.stage(() => this.frame(), $render => {
			steer($render);
			this.toggles($render, () => $render.empty(() => this.frame()));
		}).ac("bleed");
	},

	// Registered once, on the region: the panel draws the nearest registration at or
	// above the selection, so clicking any box in the layout finds these chips.
	toggles($view, redraw){
		if (!this.parts) return;

		panel.context($view, () => {
			span.c("layout-tag h4", "parts");

			div.c("layout-chips flex wrap", () => this.parts.split(" ").forEach(part => {
				const $chip = btn(part, () => {
					this.off.has(part) ? this.off.delete(part) : this.off.add(part);
					$chip[this.shows(part) ? "ac" : "rc"]("on");
					redraw();
				}).ac(this.shows(part) && "on");
			}));
		});
	},

	/* ⚠ `default` is the arrangement contract's own word for "shown without being
	     routed to" (Page.css). Without it a `.page` no Router marked is `display: none`
	     and nothing throws.
	   ⚠ A simulated SCREEN has a ground — a browser paints one behind every page, and
	     without it a layout's unpainted bands show the stage's board straight through.
	     A single stage frames a SHAPE, whose own washed boxes are the picture. */
	frame(height){
		return this.layout().ac("default").style({
			height: height ?? this.height ?? "",
			background: this.twin ? "var(--surface)" : "",
		});
	},

	...config,
});

export default demo.layout;
export { demo };
