import { icon } from "/framework/core/View/View.js";
import "/framework/ui/tree/tree.js";
import { Tree } from "/framework/ux/Tree/Tree.js";
import L42List from "/framework/lew42/L42List.js";
import L42Card from "/framework/lew42/L42Card.js";
await new Promise(r => { const l = document.createElement("link"); l.rel = "stylesheet"; l.href = "/framework/core/Page/Page.css"; l.onload = l.onerror = r; document.head.append(l); });

const long = "a really quite long tree node label that has to wrap or truncate somewhere";
const nodes = [
	{ name: "core", text: "core", icon: () => icon("folder"), children: [
		{ name: "View.js", text: "View.js", href: "#" },
		{ name: "Page", text: "Page", children: [
			{ name: "Page.js", text: "Page.js", href: "#" },
			{ name: "long", text: long, href: "#" },
		] },
	] },
	{ name: "empty", text: "", children: [] },
	{ name: "leaf", text: "readme.md", href: "#" },
];

// Old: ux/Tree over ui/tree CSS — a real <details>-shaped tree (native nesting via
// nested <ul>s), keyboard driven (roving tabindex, arrow keys), adapt-to-selection,
// drag-and-drop reorder (acts: "add remove" below turns on the +/x buttons too).
export const old = () => new Tree({ nodes, acts: "add remove" });

// New: L42Item rows inside an L42List, each carrying depth + caret as plain props —
// no expand/collapse behavior, no keyboard, no drag. The caller draws every visible
// row flat and decides itself which ones are "open". Shown here as the same shape
// (core open with two children, one long label, one empty leaf) built by hand.
export const neu = () => new L42Card({}, () => new L42List({ items: [
	{ icon: "folder", label: "core", caret: "open" },
	{ icon: "description", label: "View.js", link: "#", depth: 1 },
	{ icon: "folder", label: "Page", caret: "open", depth: 1 },
	{ icon: "description", label: "Page.js", link: "#", depth: 2 },
	{ icon: "description", label: long, link: "#", depth: 2 },
	{ icon: "folder", label: "empty", caret: "closed" },
	{ icon: "description", label: "readme.md", link: "#" },
] }));
