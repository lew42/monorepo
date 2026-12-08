import L42 from "/framework/lew42/L42.js";
import { rows_of, dollars } from "./gens.js";

/* ArtboardPanel: results-page direction B — a dense grid of a project's generations, left, with a persistent
 * detail panel, right, showing everything a generation page shows for whichever card is selected; prev/next
 * buttons in the panel step through its batch. Below 1000px wide the panel becomes a bottom sheet. Best for
 * comparing many images quickly.
 *   ArtboardPanel(box, project, opts) — box: a part's own $box (a View: .append(fn), .el, as every L42 part
 *   gets from Jsonl.draw_module); project: gens.js's own shape ({title, summary, picks, batches: [{id, title,
 *   cols, prompt, text, rows, gens: [{id, batch, title, src, ratio, focus, model, endpoint, setting, cost,
 *   req, prompt, note, refs, pick, row}]}]}), already loaded by the caller (gens.js `load()`).
 * Standalone on purpose: no fetch of its own, no import from Artboard.js or Generation.js, so it keeps working
 * through Artboard.js's own edits — the switch that calls this is wired there, not here (mastermind-nav-overhaul,
 * told live, 2026-12-07; minion-gen-explorer is mid-edit on Artboard.js/Generation.js for the lineage explorer).
 * A grid batch with `rows` (rows_of) shows one named row of cards per row, in that order, a variation grid.
 * Instance first (Layout Law 15); promote once a second project view needs the same grid+panel shape. */
const CSS = `
.artboard-panel .ap-layout { display: grid; grid-template-columns: 1fr var(--ap-side, 24em); gap: var(--l42-size-1); align-items: start; }
.artboard-panel .ap-main .l42-section { --l42-pad: var(--l42-size-2); }
.artboard-panel .ap-main .l42-card { cursor: pointer; transition: box-shadow .15s; }
.artboard-panel .ap-main .l42-card:hover { box-shadow: 0 0 0 2px var(--l42-prime); }
.artboard-panel .ap-main .l42-card[aria-pressed="true"] { box-shadow: 0 0 0 3px var(--l42-prime); }
.artboard-panel .ap-main .l42-cols { grid-template-columns: repeat(auto-fill, minmax(max(10em, min(13vw, calc(100% / var(--l42-n) - 1rem))), 1fr)); margin-top: var(--l42-size-0-5); }
.artboard-panel .ap-panel { position: sticky; top: var(--l42-size-1); max-height: calc(100vh - var(--l42-size-2)); overflow: auto; }
.artboard-panel .ap-panel .l42-t { overflow-wrap: anywhere; }
.artboard-panel .ap-close { display: none; }
@media (max-width: 1000px) {
	.artboard-panel .ap-layout { grid-template-columns: 1fr; }
	.artboard-panel .ap-panel { position: fixed; inset: auto 0 0 0; z-index: 30; max-height: 72vh; border-radius: var(--l42-size-1) var(--l42-size-1) 0 0; box-shadow: 0 -0.5rem 1.5rem rgb(0 0 0 / .3); transform: translateY(105%); transition: transform .2s; }
	.artboard-panel.ap-open .ap-panel { transform: translateY(0); }
	.artboard-panel .ap-close { display: inline-flex; }
}
`;

const meta = g => [g.model, g.setting, dollars(g) && "$" + dollars(g)].filter(Boolean).join(" · ");

function panel_children(g, batch){
	const gens = batch.gens, i = gens.indexOf(g);
	const prev = gens[(i - 1 + gens.length) % gens.length], next = gens[(i + 1) % gens.length];
	const rows = [["ID", g.id], ["Model", g.model], ["Endpoint", g.endpoint], ["Settings", g.setting], ["Billed", dollars(g) && "$" + dollars(g)], ["Request id", g.req]]
		.filter(([, v]) => v).map(([label, value]) => ({ label, value }));
	return [
		{ is: "button", class: "ap-close", label: "✕ Close" },
		{ is: "pill", label: g.pick ? `★ ${g.id}` : g.id, ...(g.pick && { role: "prime" }) },
		{ is: "image", src: g.src, ratio: g.ratio ?? "1/1", focus: g.focus ?? "center", color: true, alt: g.title },
		{ is: "text", as: "h4", text: batch.title },
		{ is: "text", as: "h2", text: `${g.id} · ${g.title}` },
		{ is: "text", text: g.note || meta(g) },
		{ is: "list", wrap: true, divided: true, items: rows },
		{ is: "text", as: "h4", text: "Prompt" },
		{ is: "text", text: g.prompt || "(none recorded)" },
		...(batch.text ? [{ is: "text", as: "h4", text: "About the batch" }, { is: "text", text: batch.text }] : []),
		...(g.refs?.length ? [{ is: "text", as: "h4", text: "Reference images" }, { is: "cols", n: 3, floor: "6em", children: g.refs.map(src => ({ is: "image", src, ratio: "1/1", color: true, open: src })) }] : []),
		{ is: "buttons", buttons: [
			{ label: `‹ ${prev.id}`, class: "ap-prev" },
			{ label: `${next.id} ›`, class: "ap-next", role: "primary" } ] },
	];
}

export default function ArtboardPanel(box, project, opts = {}){
	if (!document.getElementById("artboard-panel-css")){
		document.head.append(Object.assign(document.createElement("style"), { id: "artboard-panel-css", textContent: CSS }));
	}
	const batches = project.batches ?? [];
	const batch_of = g => batches.find(b => b.gens.includes(g));
	let panelView;
	const cardEls = [];   // in creation order, matching each batch's own gens order (rows_of may reorder on screen)

	const card_fill = g => {
		L42.pill({ label: g.pick ? `★ ${g.id}` : g.id, ...(g.pick && { role: "prime" }) });
		L42.image({ src: g.src, ratio: g.ratio ?? "1/1", focus: g.focus ?? "center", color: true, alt: g.title });
		L42.text({ text: meta(g), as: "small" });
	};

	box.append(() => {
		L42.scope(() => {
			L42.stack({ class: "ap-layout" }, () => {
				L42.stack({ class: "ap-main" }, () => batches.forEach(b => {
					L42.section({ title: b.title, size: "h3", ...(b.prompt && { text: `Prompt: ${b.prompt}` }) }, () => {
						rows_of(b).forEach(r => {
							if (r.row) L42.text({ text: r.row, as: "h4" });
							L42.cols({ n: b.cols ?? 6, floor: "11em" }, () => r.gens.forEach(g => {
								const cv = L42.card({}, () => card_fill(g));
								cv.el.tabIndex = 0;
								cv.el.setAttribute("role", "button");
								cv.el.setAttribute("aria-label", `Show ${g.id} in the detail panel`);
								cv.el.dataset.genId = g.id;
								cv.el.addEventListener("click", () => select(g));
								cv.el.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " "){ e.preventDefault(); select(g); } });
								cardEls.push(cv.el);
							}));
						});
					});
				}));
				panelView = L42.card({ class: "ap-panel" });
			});
		});
	});

	const root = box.el ?? box;
	root.classList.add("artboard-panel");

	function select(g){
		const batch = batch_of(g);
		cardEls.forEach(el => el.setAttribute("aria-pressed", el.dataset.genId === g.id ? "true" : "false"));
		panelView.empty(() => L42.build(panel_children(g, batch)));
		const gens = batch.gens, i = gens.indexOf(g);
		const prev = gens[(i - 1 + gens.length) % gens.length], next = gens[(i + 1) % gens.length];
		panelView.el.querySelector(".ap-close")?.addEventListener("click", () => root.classList.remove("ap-open"));
		panelView.el.querySelector(".ap-prev")?.addEventListener("click", () => select(prev));
		panelView.el.querySelector(".ap-next")?.addEventListener("click", () => select(next));
		root.classList.add("ap-open");
	}

	const first = batches[0]?.gens[0];
	if (first) select(first);
	root.classList.remove("ap-open");   // open on first real click, not on first paint
}
