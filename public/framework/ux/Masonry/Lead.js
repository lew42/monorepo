import View, { div } from "../../core/View/View.js";

View.stylesheet(import.meta, "Lead.css");

/* Lead — a narrow lead panel beside the content it introduces: the title, the intro and the controls on the left,
 * the wall (a Masonry, a Slice, sections) on the right. On a wide screen nothing owns a whole row by itself, so the
 * intro never leaves a void beside it. The panel is sticky: it stays in view while the content beside it grows,
 * and stops at the end of its row. A narrow row stacks the lead above the content, as a normal (not sticky) block.
 *
 *     new Lead({ lead: () => { h1("UX"); md("…"); }, main: () => new Masonry({ subject }) });
 *     new Lead({ align: "center", lead: () => { md("…"); buttons(); }, main });   // vertically centred in the view
 *
 * `align`: "start" (the default: the lead's top lines up with the content's top) or "center" (the panel is centred
 * in the screen's height while it is sticky; the owner's "sticky lead panel" for a demo's controls). `sticky: false`
 * keeps it in place. Width: `--lead-w` (default clamp(16em, 24%, 26em), about one 500px single at 3440); the row
 * stacks below `--lead-stack` (56em). Why: styles/doc/grid-notes.md, "Using wide space".
 */
export default class Lead extends View {

	classify(){ this.ac("ux-lead"); }

	render(){
		if (this.align === "center") this.el.dataset.align = "center";
		if (this.sticky === false) this.el.dataset.static = "";
		div.c("ux-lead-row", () => {
			// The cell is stretched to the row's height; the sticky box inside it travels down that cell.
			this.panel = div.c("ux-lead-panel", () => div.c("ux-lead-sticky", () => this.lead?.()));
			this.content = div.c("ux-lead-main", () => this.main?.());
		});
	}
}
