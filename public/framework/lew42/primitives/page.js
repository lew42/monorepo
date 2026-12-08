import { Page } from "/app.js";
import L42 from "/framework/lew42/L42.js";
import { Shell } from "/framework/core/Shell/Shell.js";
import { div } from "/framework/core/View/View.js";

/* The layout primitives an image app needs, each shown live: the tile grid (two modes), the flush tile card, and the
 * app layout (core/Shell). Images are Shoulder Mouse generations served by the design site; offline, each tile shows
 * the kit's image placeholder instead. Readme: ../readme.md, "Tiles". */
const IMG = n => `http://design.localhost/assets/shoulder-mouse/${n}.png`;
const MODELS = ["flux-dev", "gpt-image-1", "nano-banana", "krea-1"];

const tile = (n, i, o = {}) => ({
	is: "tile", src: IMG(n), alt: n,
	head: [o.vary ?? `seed ${1000 + i * 37}`, `$0.0${(i % 5) + 2}`],
	foot: [n.toUpperCase(), MODELS[i % MODELS.length]],
	actions: [{ icon: "zoom_in", role: "ghost" }, { icon: "star_border", role: "ghost" }],
	href: IMG(n),
	...o,
});

const auto = ["ps1-01", "ps1-02", "ps1-03", "ps1-04", "ps1-05", "ps1-06", "ps1-07", "ps1-08", "ps1-09", "ps1-10", "ps1-11"].map((n, i) =>
	tile(n, i, i === 2 ? { chips: [{ is: "pill", label: "★ pick", role: "prime" }, "front"], state: "hover" } : {}));
const row = (prefix, axis, steps) => steps.map((v, i) => tile(`${prefix}-0${i + 1}`, i, { vary: `${axis} ${v}` }));

const code = s => ({ is: "text", as: "code", text: s });

export default new Page({
	meta: import.meta,
	title: "Layout primitives",
	description: "The tile grid (auto-fill or a fixed N), the flush tile card, and the app layout (core/Shell), live.",
	icon: "grid_view",
	content(){ L42.scope({ class: "wide" }, () => {
	L42.stack({}, () => {
		L42.text({ text: "Three things the Generations pages kept hand-rolling: a tile grid, a flush tile card, an app layout. Use these instead of a part's own grid CSS." });

		L42.section({ title: "1a · Tile grid, auto-fill", text: "As many tiles as fit, each at least 10em wide. The last row stays left-aligned." }, () => {
			L42.build(code(`{ is: "cols", tile: "10em", children: tiles }`));
			L42.build({ is: "cols", tile: "10em", children: auto });
		});

		L42.section({ title: "1b · Tile grid, fixed N", text: "Exactly five a row, never wrapping: the tiles shrink instead. Every row of the batch shares n, so the rows stack into one block. Flush here (gap \"0\")." }, () => {
			L42.build(code(`{ is: "cols", n: 5, fixed: true, gap: "0", children: row }`));
			L42.stack({ gap: "0" }, () => {
				L42.build({ is: "cols", n: 5, fixed: true, gap: "0", children: row("of1", "strength", ["0.30", "0.45", "0.60", "0.75", "0.90"]) });
				L42.build({ is: "cols", n: 5, fixed: true, gap: "0", children: row("of2", "guidance", ["2", "3.5", "5", "6.5", "8"]) });
			});
		});

		L42.section({ title: "2 · Tile card", text: "Head: what varies, then the cost. The image, whole. Foot: the ID, then the model, then any chips. Hover shows the buttons on the right (the first tile here is forced to its hover state)." }, () => {
			L42.build(code(`{ is: "tile", src, head: ["strength 0.45", "$0.04"], foot: ["PV7-07", "flux-dev"],\n  chips: ["front"], actions: [{ icon: "zoom_in", role: "ghost" }], href }`));
			L42.build({ is: "cols", tile: "14em", children: [tile("pv1-01", 0, { state: "hover", chips: ["front", { is: "pill", label: "★ pick", role: "prime" }] }), tile("pv1-02", 1), { is: "tile", head: ["queued", "—"], foot: ["PV7-09", "flux-dev"], icon: "hourglass_empty" }] });
		});

		L42.section({ title: "3 · App layout: core/Shell", text: "A slim header, then left, main and right; drag either inner edge (double-click resets), and with a name the widths are remembered. Nothing new: this is core/Shell." }, () => {
			L42.build(code(`new Shell({ name: "explorer", header, left, main, right })`));
			// An app wants its room: under 48rem (a narrow page beside the site nav and the AI drawer) the demo scrolls sideways
			// rather than squeezing main to nothing between the two 12rem rails. A real app-mode page has the whole window.
			div(() => {
			const shell = new Shell({
				name: "l42-primitives-demo",
				header(){ L42.item({ label: "Image Explorer", icon: "photo_library" }); },
				left(){ L42.list({ items: [{ label: "Batches" }, { label: "Picks" }, { label: "Trash" }] }); },
				main(){ L42.build({ is: "cols", tile: "9em", gap: "0", children: auto.slice(0, 8).map(t => ({ ...t, state: undefined, chips: undefined })) }); },
				right(){ L42.list({ wrap: true, items: [{ label: "PS1-03", sub: "nano-banana · $0.04" }, { label: "Prompt", sub: "a squirrel in cargo shorts, full body, studio light" }] }); },
			});
			shell.style({ height: "36rem", minWidth: "48rem", background: "var(--l42-card-fill)" });
			}).style({ overflowX: "auto" });
		});
	});
}); },
});
