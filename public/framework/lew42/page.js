import { Page, md } from "/app.js";

export default new Page({
	meta: import.meta,
	title: "lew42",
	description: "The Lew42 v3 design system as framework Views: tokens, components, and JSON a page.jsonl can hold.",
	icon: "palette",
	children: "primitives",
	content(){
		md("Every component, live: **[design.localhost/system/](http://design.localhost/system/)** (the design repo). Here: **[Layout primitives](primitives/)**, the tile grid, the flush tile card and the app layout an image app needs.");
		this.previews();
		md.details(import.meta, "readme.md", "Readme");
	},
});
