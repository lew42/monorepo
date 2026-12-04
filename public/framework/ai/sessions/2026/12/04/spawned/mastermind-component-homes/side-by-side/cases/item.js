import { div, span, icon } from "/framework/core/View/View.js";
import ui from "/framework/ui/ui.js";
import L42List from "/framework/lew42/L42List.js";
import L42Section from "/framework/lew42/L42Section.js";
import L42Card from "/framework/lew42/L42Card.js";
// L42Item gets its row layout from core Page.css (.page-row); the real site always loads it, the bare harness does not.
await new Promise(r => { const l = document.createElement("link"); l.rel = "stylesheet"; l.href = "/framework/core/Page/Page.css"; l.onload = l.onerror = r; document.head.append(l); });
const long = "a really quite long row label that has to wrap or truncate somewhere in the line";
export const old = () => div.c("flex v gap", () => {
	div.c("flex v", () => {
		div.c("ui-row", () => { icon("mail"); span.c("flex-1", "A row"); span.c("muted", "now"); });
		div.c("ui-row selected", () => { icon("mail"); span.c("flex-1", "A selected row"); span.c("muted", "2m"); });
		div.c("ui-row", () => { icon("mail"); span.c("flex-1", long); span.c("muted", "2m"); });
		div.c("ui-row", () => { span.c("flex-1", ""); });
	});
	ui.item({ icon: "description", name: "readme.md", href: "#", end: "arrow" });
	ui.item({ icon: "description", name: long, end: "menu" });
	ui.item({ icon: "folder", name: "core", open: true, children: [
		{ icon: "description", name: "View.js", href: "#" },
		{ icon: "folder", name: "Page", children: [{ icon: "description", name: "Page.js", href: "#" }] },
	] });
});
export const neu = () => new L42Section({}, () => new L42Card({}, () => new L42List({ items: [
	{ icon: "mail", label: "A row", value: "now" },
	{ icon: "mail", label: "A selected row", value: "2m", selected: true },
	{ icon: "mail", label: long, value: "2m" },
	{ label: "" },
	{ icon: "description", label: "readme.md", link: "#", chevron: true },
	{ icon: "description", label: long, trail: "more_vert" },
	{ icon: "folder", label: "core", caret: "open" },
	{ icon: "description", label: "View.js", link: "#", depth: 1 },
	{ icon: "folder", label: "Page", caret: "closed", depth: 1 },
] })));
