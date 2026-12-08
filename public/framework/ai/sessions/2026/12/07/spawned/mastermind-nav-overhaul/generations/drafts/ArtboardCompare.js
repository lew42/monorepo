import L42 from "/framework/lew42/L42.js";

/* ArtboardCompare: results-page direction C — one batch at a time, large, with its shared prompt shown once
 * and a filmstrip of its generations below. Click a thumb to make it the big one; the pin icon on a thumb
 * adds it to a 2-4 way side-by-side compare (a "Compare N pinned" button switches into it). Best for "which
 * model won" on a batch that ran the same prompt across several models.
 *   ArtboardCompare(box, batches, opts) — box: a part's own $box (a View: .append(fn), .el, as every L42 part
 *   gets from Jsonl.draw_module); batches: [{id, title, text, cols, prompt, gens: [{id, title, src, ratio,
 *   focus, model, endpoint, setting, cost, req, prompt, note, refs, pick}]}] — Artboard.js's own data model
 *   (docs/process/pages.md §2), already loaded by the caller. `opts.batch`: the batch id to open on (default
 *   the first).
 * Standalone on purpose: no fetch, no import from Artboard.js or Generation.js, so this keeps working while
 * Artboard.js's own data loading is rewritten (mastermind-nav-overhaul told me of it live, 2026-12-07) — the
 * switch that calls this is wired there, not here.
 * Instance first (Layout Law 15); promote once a second project view needs the same compare shape. */
const CSS = `
.artboard-compare .ac-chips { flex-wrap: wrap; }
.artboard-compare .ac-prompt { max-width: 90ch; }
.artboard-compare .ac-stage-single .l42-card { max-width: 56em; }
.artboard-compare .ac-stage-single .l42-image { aspect-ratio: auto; height: min(calc(100vh - 17rem), 48vw); min-height: 14rem; }
.artboard-compare .ac-stage-single .l42-image img { object-fit: contain; }
.artboard-compare .ac-stage-compare .l42-t { overflow-wrap: anywhere; }
.artboard-compare .ac-mode-toggle { align-self: flex-start; }
.artboard-compare .ac-filmstrip { overflow-x: auto; padding-bottom: var(--l42-size-0-5); }
.artboard-compare .ac-thumb { position: relative; width: 8em; flex: 0 0 auto; cursor: pointer; }
.artboard-compare .ac-thumb .l42-image { outline: 2px solid transparent; outline-offset: 1px; transition: outline-color .15s; }
.artboard-compare .ac-thumb.ac-current .l42-image { outline-color: var(--l42-prime); }
.artboard-compare .ac-thumb.ac-pinned .l42-image { outline-style: dashed; outline-color: var(--l42-text); }
.artboard-compare .ac-pin { position: absolute; top: 0.2rem; right: 0.2rem; z-index: 1; }
`;

const meta = g => [g.model, g.setting, g.cost && "$" + g.cost].filter(Boolean).join(" · ");

// The words every prompt in a batch shares (copied from Artboard.js's own shared_prompt, not imported: this
// part must keep working while Artboard.js's data loading is rewritten, 2026-12-07).
function shared_prompt(prompts){
	if (!prompts.length) return null;
	if (prompts.every(p => p === prompts[0])) return prompts.length > 1 ? prompts[0] : null;
	const min = Math.min(...prompts.map(p => p.length));
	let a = 0; while (a < min && prompts.every(p => p[a] === prompts[0][a])) a++;
	let b = 0; while (b < min - a && prompts.every(p => p[p.length - 1 - b] === prompts[0][prompts[0].length - 1 - b])) b++;
	const head = prompts[0].slice(0, a).replace(/\S*$/, "").trimEnd();
	const tail = prompts[0].slice(prompts[0].length - b).replace(/^\S*/, "").trimStart();
	return head.length + tail.length >= min / 2 ? `${head} … ${tail}`.trim() : null;
}

export default function ArtboardCompare(box, batches, opts = {}){
	if (!document.getElementById("artboard-compare-css")){
		document.head.append(Object.assign(document.createElement("style"), { id: "artboard-compare-css", textContent: CSS }));
	}
	let batchIdx = Math.max(0, batches.findIndex(b => b.id === opts.batch));
	let current, pinned, mode;
	const reset_batch = () => { current = batches[batchIdx].gens[0]; pinned = new Set(); mode = "single"; };
	reset_batch();

	let rootView;
	box.append(() => { rootView = L42.scope(() => build()); });
	const root = box.el ?? box;
	root.classList.add("artboard-compare");
	const paint = () => rootView.empty(() => build());

	function build(){
		const batch = batches[batchIdx];
		L42.stack({}, () => {
			L42.stack({ row: true, gap: true, class: "ac-chips" }, () => batches.forEach((b, i) =>
				L42.button({ label: b.title.split(" · ")[0].split(":")[0], role: i === batchIdx ? "primary" : "secondary", class: "ac-chip" })));
			const prompt = batch.prompt ?? shared_prompt(batch.gens.map(g => g.prompt ?? "")) ?? batch.text;
			if (prompt) L42.text({ text: `Prompt: ${prompt}`, as: "body", class: "ac-prompt" });
			if (mode === "compare" && pinned.size >= 2){
				L42.section({ cols: pinned.size, floor: "14em", class: "ac-stage-compare" }, () => [...pinned].forEach(g => L42.card({}, () => {
					L42.pill({ label: g.pick ? `★ ${g.id}` : g.id, ...(g.pick && { role: "prime" }) });
					L42.image({ src: g.src, ratio: g.ratio ?? "1/1", focus: g.focus ?? "center", color: true, alt: g.title });
					L42.text({ text: meta(g), as: "small" });
				})));
			} else {
				L42.stack({ class: "ac-stage-single" }, () => L42.card({}, () => {
					L42.pill({ label: current.pick ? `★ ${current.id}` : current.id, ...(current.pick && { role: "prime" }) });
					L42.image({ src: current.src, ratio: current.ratio ?? "1/1", focus: current.focus ?? "center", color: true, alt: current.title });
					L42.text({ text: `${current.id} · ${current.title}`, as: "h3" });
					L42.text({ text: current.note || meta(current) });
				}));
			}
			if (pinned.size >= 2) L42.button({ label: mode === "compare" ? "‹ Back to one at a time" : `Compare ${pinned.size} pinned ›`, class: "ac-mode-toggle" });
			L42.stack({ row: true, scroll: true, gap: true, class: "ac-filmstrip" }, () => batch.gens.forEach(g => {
				L42.stack({ class: "ac-thumb" + (g === current ? " ac-current" : "") + (pinned.has(g) ? " ac-pinned" : "") }, () => {
					L42.image({ src: g.src, ratio: g.ratio ?? "1/1", focus: g.focus ?? "center", color: true, alt: g.title });
					L42.button({ icon: "push_pin", role: pinned.has(g) ? "primary" : "ghost", class: "ac-pin" });
				});
			}));
		});
	}

	root.addEventListener("click", e => {
		const chip = e.target.closest(".ac-chip");
		if (chip){
			batchIdx = [...root.querySelectorAll(".ac-chip")].indexOf(chip);
			reset_batch();
			paint();
			return;
		}
		const pin = e.target.closest(".ac-pin");
		if (pin){
			const thumbs = [...root.querySelectorAll(".ac-thumb")];
			const g = batches[batchIdx].gens[thumbs.indexOf(pin.closest(".ac-thumb"))];
			if (pinned.has(g)) pinned.delete(g);
			else if (pinned.size < 4) pinned.add(g);
			if (pinned.size < 2) mode = "single";
			paint();
			return;
		}
		const toggle = e.target.closest(".ac-mode-toggle");
		if (toggle){
			mode = mode === "compare" ? "single" : "compare";
			paint();
			return;
		}
		const thumb = e.target.closest(".ac-thumb");
		if (thumb){
			const thumbs = [...root.querySelectorAll(".ac-thumb")];
			current = batches[batchIdx].gens[thumbs.indexOf(thumb)];
			mode = "single";
			paint();
		}
	});
}
