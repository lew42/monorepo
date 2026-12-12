import { Page, md, div } from "/app.js";

/* Which layout when — the layout system's one index, shown as a page. The text lives
 * in ../doc/which-layout.md (one source; a readme links the file, the site links here). */
export default new Page({
	meta: import.meta,
	title: "Which layout when",
	description: "The one index: which layout fits your content, every layout page and catalogue, and every rule and caveat (grid or flex, consistent height, orphans, voids, sticky).",
	icon: "alt_route",

	// ⚠ Capture the box first, fill it when the file arrives: no DOM after an await.
	content(){
		// `--pad-cell`: framework.css's 0.25em cell padding puts table text 7px from
		// the cell edge at 500, under the layout law's 8px.
		// `wide` capped at 60em: the tables need more than the reading measure, the prose
		// no more than this (full `wide` ran lines 2200px long at 3440).
		const $box = div.c("wide").style({ "--pad-cell": "0.5em 0.75em", maxWidth: "60em" });
		md.file(import.meta, "../doc/which-layout.md", { h1: false }).then(view => $box.append(view));
	},
});
