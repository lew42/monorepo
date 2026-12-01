import L42View from "./L42View.js";
import L42Cols from "./L42Cols.js";
import L42Buttons from "./L42Buttons.js";
import { div } from "../core/View/View.js";

/* Section: the base behind cards (section-fill, pad, gap). { is: "section", kicker, title, size, text, actions, cols: 3, flush, children }.
 * With `cols`, the children sit in that many columns. `cols` with `masonry: true` reads down each column (L42Cols)
 * instead of a row grid — use it when the children's heights vary, so no void is left under a shorter one.
 * `actions` (buttons) sit at the right of the title, on one row.
 * A stage: `image` (a background photo or texture; `tile: 256` repeats it at that size in px, like Figma's Tile fill),`row` (children side by side, centred), `ratio` ("2/1": the section's
 * shape, never a fixed height), `card` (card-fill instead of section-fill), `center` (content centred vertically in a
 * section taller than it, as in a fixed-height Left/Right), `bottom` (content at the bottom of a taller section, as a hero's
 * words and buttons over its photo, Figma Index 2 Layout), `squeeze` (a full-bleed band whose content stops at
 * --l42-squeeze, 1600px, and stays centred — Figma's "One column, squeezed to 1600"; `squeeze: "28em"`, or a px
 * number, stops it at that width instead: a sign-in card or an article column, centred on a full-width band), `darken` (the darken token
 * instead of section-fill — a board frame's own canvas, one step under the section-fill panels it holds), `fold` (a cutout
 * stage that, at Mobile scale, drops its ratio and stacks: the words, then the figure in a square under them). */
export default class L42Section extends L42View {
	static tag_for(){ return "section"; }
	render(){
		const o = this.o;
		if (o.id) this.attr("id", o.id);
		this.flag("flush");
		this.flag("row");
		this.flag("card");
		this.flag("darken");
		this.flag("center");
		this.flag("bottom");
		this.flag("squeeze");
		if (o.squeeze != null && typeof o.squeeze !== "boolean") this.style("--l42-squeeze", typeof o.squeeze === "number" ? o.squeeze + "px" : o.squeeze);
		if (o.image){ this.attr("data-image", ""); this.style("background-image", `url("${o.image}")`); }
		if (o.tile) this.attr("data-tile", "").style("background-size", `${o.tile}px`);
		// fold (a cutout stage): narrower than `fold` px (true = 760) it drops its ratio and stacks, words then figure, so the
		// ratio goes in a variable the stage rule reads (l42.css, "fold") rather than an inline aspect-ratio no rule could undo.
		this.flag("fold");
		if (o.ratio) this.style(o.fold ? "--l42-stage-ratio" : "aspect-ratio", String(o.ratio).replace(":", "/"));
		if (o.fold) L42Section.fold(this.el, typeof o.fold === "number" ? o.fold : 760);
		if (o.kicker) L42View.text(o.kicker, "h4");
		if (o.title && o.actions?.length) div.c("l42-section-head", () => {
			L42View.text(o.title, o.size || "h2");
			new L42Buttons({ buttons: o.actions });
		});
		else if (o.title) L42View.text(o.title, o.size || "h2");
		if (o.text) L42View.text(o.text, "body");
		if (o.cols) new L42Cols({ n: o.cols, stretch: o.stretch, fit: o.fit, floor: o.floor, masonry: o.masonry }, () => this.kids());
		else this.kids();
	}
	// One shared observer: data-folded while the section's own width (offsetWidth: unzoomed inside a Screen) is under its fold width.
	static fold(el, at){
		el.dataset.foldAt = String(at);
		L42Section.folder ??= new ResizeObserver(entries => entries.forEach(({ target: t }) => {
			const w = t.offsetWidth;
			if (w) t.toggleAttribute("data-folded", w < Number(t.dataset.foldAt));
		}));
		L42Section.folder.observe(el);
	}
}
L42View.register("section", L42Section);
