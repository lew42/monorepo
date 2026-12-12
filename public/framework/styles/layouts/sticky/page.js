import { Page, md, h2, div, p, span, footer, button } from "/app.js";
import { site } from "../web.js";

/* Sticky — five live demos of `position: sticky`, each in its own small scroller so
 * you can scroll it right here. No stylesheet (styles/layouts/readme.md: layout dirs
 * ship none); every demo's whole recipe is the inline style you see in the snippet.
 *
 * ⚠ A sticky box sticks inside its PARENT. That one fact is every demo below: a
 *   heading wrapped in its own section is pushed out by the next one; a stretched
 *   flex item has no room to move, so it needs `align-self: start`.
 */

// A small viewport you can scroll — the stand-in for the page.
const scroller = (fn, height = "24em") => div.c("surface", fn).style({
	height, overflowY: "auto", borderRadius: "var(--radius)",
	outline: "1px solid var(--line)", outlineOffset: "-1px",
});

const prose = (count, from = 0) => { for (let i = 0; i < count; i++) p(site.blurbs[(from + i) % site.blurbs.length]); };

// ⚠ A demo's own padding, set on the box itself: `--pad` is re-derived on every box
// (`:where(*)`), so a parent's value never reaches it, and the page-size pad left
// a 500px demo too narrow for one heading word.
const inset = { "--pad": "1em" };

// An opaque ground: a sticky box must paint over what scrolls under it.
const ground = { background: "var(--surface)" };

const demos = {

	headings: () => scroller(() => div.c("flex v gap pad", () => {
		h2("One heading, sticky to the top").style({ position: "sticky", top: "0", ...ground, padding: "calc(var(--pad) * 0.3) 0" });
		prose(8);
	}).style(inset)),

	sections: () => scroller(() => div.c("flex v gap pad", () => site.sections(8, true)).style(inset)),

	bars: () => scroller(() => site.topics.split(" ").slice(0, 5).forEach((word, i) =>
		div(() => {
			div.c("flex gap v-center split pad", () => {
				span.c("h4", word);
				span.c("muted", `${3 + i} items`);
			}).style({ position: "sticky", top: "0", zIndex: "1", "--pad": "0.75em 1em", background: "var(--light)", borderBlock: "1px solid var(--line)" });
			div.c("grid gap auto pad", () => { for (let k = 0; k < 6; k++) div.c("wash").style({ height: "4em", borderRadius: "var(--radius)" }); })
				.style({ "--column": "8em", "--pad": "1em" });
		}))),

	lead: () => scroller(() => div.c("flex gap pad", () => {
		div.c("flex v gap", () => {
			span.c("h4 muted", "LEAD PANEL");
			h2("Stays centred while the column scrolls");
			p(site.blurb);
			div.c("flex gap wrap", () => { button.c("prim", "Start"); button("Docs"); });
		}).style({
			flex: "0 0 40%", maxWidth: "22em", position: "sticky", top: "1em", alignSelf: "start",
			minHeight: "var(--lead-h)", justifyContent: "safe center",
		});
		div.c("flex v gap", () => site.sections(8)).style({ flex: "1 1 0", minWidth: "0" });
	}).style({ ...inset, "--lead-h": "calc(26em - 2em)" }), "26em"),

	footers: () => div.c("flex gap wrap", () => {
		// 1. Pinned while scrolling: an action bar.
		div.c("flex v gap", () => {
			span.c("h4", "Pinned to the bottom while you scroll");
			scroller(() => div.c("flex v", () => {
				div.c("flex v gap pad", () => prose(6)).style(inset);
				footer.c("flex gap v-center split pad", () => { span.c("muted", "3 changes"); button.c("prim", "Save"); })
					.style({ position: "sticky", bottom: "0", "--pad": "0.75em 1em", background: "var(--light)", borderTop: "1px solid var(--line)" });
			}), "18em");
		}).style({ flex: "1 1 18em", minWidth: "0" });

		// 2. Short page: the footer still sits at the bottom (no sticky needed).
		div.c("flex v gap", () => {
			span.c("h4", "At the bottom of a short page");
			scroller(() => div.c("flex v", () => {
				div.c("flex v gap pad flex-1", () => prose(1)).style(inset);
				footer.c("pad muted", "© Aurora · the footer").style({ "--pad": "0.75em 1em", background: "var(--light)", borderTop: "1px solid var(--line)" });
			}).style({ minHeight: "100%" }), "18em");
		}).style({ flex: "1 1 18em", minWidth: "0" });
	}),
};

export default new Page({
	meta: import.meta,
	title: "Sticky",
	description: "Things that stay put while the rest scrolls: headings, section bars, a centred lead panel, footers. Scroll each demo.",
	icon: "vertical_align_top",
	group: "Patterns",

	/* The card is a 16:10 screen like every layout's (ext/demo's `.demo-thumb-screen`):
	   the lead panel beside a column, the pattern this page names. */
	preview(nav){
		return this.preview_card(nav, () => div.c("demo-thumb-screen", () =>
			div.c("page full fill flex v default", () => {
				site.topbar();
				div.c("flex gap pad flex-1", () => {
					div.c("flex v gap", () => { span.c("h4 muted", "LEAD PANEL"); h2("Stays put"); p(site.blurb); })
						.style({ flex: "0 1 22em", justifyContent: "center" });
					div.c("flex v gap flex-1", () => site.sections(3)).style({ minWidth: "0" });
				}).style({ minHeight: "0", overflow: "hidden" });
			}).style({ height: "100%", background: "var(--surface)" })));
	},

	/* Each demo is a split: the words and the snippet on the left, the live scroller on
	   the right, in the page's `wide` track — so on a wide screen the demo sits beside
	   its explanation instead of under it, and it wraps to one column on a phone. */
	split_demo(title, words, live, snippet){
		div.c("wide flex gap wrap", () => {
			div.c("flex v gap", () => {
				h2(title);
				md(words);
				if (snippet) md(snippet);
			}).style({ flex: "1 1 20em", maxWidth: "34em", minWidth: "0" });
			div.c("flex v", live).style({ flex: "2 1 26em", minWidth: "0" });
		});
	},

	content(){
		md("**Why sticky:** it lets one part of the page stay in view while the rest scrolls. That makes a split into two or three columns easy (each column keeps its own heading or panel on screen), and it puts the extra width of a big monitor to work instead of leaving a tall empty column. **The one rule:** a sticky box sticks only inside its **parent**. It needs `top` (or `bottom`), an opaque background so text does not show through, and room to move: in a flex row, `align-self: start`. Every demo is a small scroller: **scroll inside it.**");

		this.split_demo("Sticky heading",
			"One `h2` with `position: sticky`, `top: 0` and a background. It stays at the top of the scroller until its parent ends.",
			demos.headings,
			"```css\nh2 { position: sticky; top: 0; background: var(--surface); }\n```");

		this.split_demo("Sections: each heading pushes the last one out",
			"Wrap each heading **with its own content** in a section. The heading sticks inside its section, so when the section ends, the next section's heading slides up and pushes it away. Without the wrapper the headings pile up at the top instead.",
			demos.sections,
			"```js\nsection(() => {\n\th2(\"Type\").style({ position: \"sticky\", top: 0, background: \"var(--surface)\" });\n\tp(\"…\");\n});\n```");

		this.split_demo("Full-bleed section bars",
			"For blocky panels (a gallery, a dashboard), the heading becomes a bar across the whole width, with a count on the right. Same rule: the bar sticks inside its own section.",
			demos.bars);

		this.split_demo("Lead panel: a centred side panel beside a scrolling column",
			"The panel is sticky, as tall as the screen, and centres its content; the column beside it scrolls. On a wide screen this keeps the intro or the controls in view and uses the width. **Proposed name: lead panel.** The class is being built as `ux/Masonry/Lead.js` (`new Lead({lead, main, align: \"center\"})`, see [Wide layouts](/framework/ux/Masonry/wide/)); once it lands this demo moves onto it. Some empty space under a narrow panel is fine when the column beside it fills the rest. Use `min-height` and `safe center`, so a panel taller than the screen grows downward instead of losing its top.",
			demos.lead,
			"```css\n.lead {\n\tposition: sticky; top: 0; min-height: 100dvh; align-self: start;\n\tdisplay: flex; flex-direction: column; justify-content: safe center;\n}\n```");

		this.split_demo("Sticky footers",
			"Two different things share the name. **Pinned:** `position: sticky` with `bottom: 0` keeps an action bar on screen while you scroll. **At the bottom:** on a short page, a flex column whose main part is `flex: 1` pushes the footer down; no sticky needed.",
			demos.footers);

		md("**Related:** [Feed](/framework/styles/layouts/feed/) (two sticky rails) · [Which layout when](/framework/styles/layouts/doc/which-layout.md) · [grid notes](/framework/styles/doc/grid-notes.md)");
	},
});
