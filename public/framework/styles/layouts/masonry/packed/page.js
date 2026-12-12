import { Page, demo, div } from "/app.js";
import { site } from "../../web.js";
import Masonry from "/framework/ux/Masonry/Masonry.js";

export default new Page(demo.layout({
	meta: import.meta,
	title: "Packed",
	label: "Packed — order kept",
	description: "The same ragged wall with its order kept: each note joins the shortest column, so the first notes stay at the top.",
	icon: "view_compact",

	twin: true,
	parts: "header toolbar rail",

	note: "**The same wall, with the notes kept in order: the first notes stay at the top.** This is [ux/Masonry](/framework/ux/Masonry/): plain column divs, and each note is appended to the column that is shortest so far, in DOM order. [Masonry](/framework/styles/layouts/masonry/) is CSS columns with no JavaScript, but it reads down each column. Use this one when the order means something (ranked, dated, a live list); it costs a few lines of JavaScript and one `ResizeObserver`.",

	layout(){

		return div.c("page full fill flex v", () => {

			if (this.shows("header")) site.topbar();
			if (this.shows("toolbar")) site.toolbar();

			div.c("flex gap wrap flex-1", () => {

				if (this.shows("rail"))
					div.c("basis pad", () => site.menu()).style("--basis", "13em");

				// ⚠ Masonry.of() AFTER the notes are drawn and BEFORE any await: it takes the box's children as
				// they are now. Columns near 280px suit notes this short (the defaults aim at 500px cards).
				div.c("pad", () => Masonry.of(div(() => site.notes(24)), { min: 220, target: 280, max: 420 }))
					.style({ flex: "1 1 22em", minWidth: "0" });

			/* ⚠ `alignContent: start`. A wrapping flex row defaults to `stretch`, which
			   hands a taller-than-content band's slack to the LINES — at 400 the rail
			   takes its own line and the wall is pushed ~390px down it. Only a band that
			   is genuinely taller than its content shows it, which is why the twin's
			   `level()` is where it surfaced. */
			}).style({ minHeight: "0", overflowY: "auto", alignContent: "start" });
		});
	},
}));
