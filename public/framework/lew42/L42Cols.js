import L42View from "./L42View.js";

/* Columns: { is: "cols", n: 3, children }. n columns when they fit, stacking when a column would go under `floor` (16em).
 * Each column is its own size container (l42.css), so it picks its own scale from its own real width on its own —
 * no `fit` prop needed any more (phase 1, 2026-12-01: the old `scale: "fit"` ResizeObserver, L42View.fit, is gone;
 * a page that still passes `fit: false` is harmless, since there's nothing left to turn off).
 * `masonry: true` places each child into whichever column is currently shortest (measured, not estimated), so
 * children of uneven height never leave a column short at the bottom — use it for a card group whose children
 * vary in height. Re-run whenever the column count itself changes (a resize crossing a `floor` breakpoint), since
 * a new count needs the whole group reshuffled, not a partial move.
 * Two TILE modes, for a dense media grid (images, L42Tile), both with a compact gap (size-0-5; `gap: "0"` is flush):
 *   tile: "10em" (or px, or true = 10em) — as many tiles as fit, each at least that wide (auto-fill), the last row left-aligned.
 *   n: 5, fixed: true — exactly n tiles a row, never wrapping, the tiles shrinking to fit: every row of a batch shares n,
 *   so rows stacked one under another line up into one clean block (a variation grid). */
export default class L42Cols extends L42View {
	render(){
		this.style("--l42-n", String(this.o.n ?? 2));
		if (this.o.floor) this.style("--l42-floor", this.o.floor);
		this.flag("gap");
		this.flag("stretch");
		this.flag("masonry");
		this.flag("fixed");
		if (this.o.tile){ this.attr("data-tile", "").style("--l42-tile-min", this.o.tile === true ? "10em" : typeof this.o.tile === "number" ? this.o.tile + "px" : this.o.tile); }
		this.kids();
		if (this.o.masonry) L42Cols.pack(this.el, this.o.n ?? 2);
	}

	// Shortest-column placement: CSS columns (`columns: n`) balance by an estimate (total height / n), which
	// leaves a real gap at the bottom of one column when a few cards vary a lot in height — there is no way to
	// tell it "keep going until the columns are actually even". This measures each card's real height (at the
	// column's own width, via `probe`) and bin-packs biggest-first, continuing whichever column is shortest so
	// far — biggest-first is what keeps a handful of very uneven cards (one tall photo beside several short
	// cards) from leaving one column visibly short: smallest-first (DOM order) commits the early columns before
	// the big items are even seen, which is what left Ana Lima's photo in its own near-empty column before this
	// pass was added. Each column is then put back in DOM order internally, so reading down a column still
	// reads sensibly. `probe` resolves `--l42-floor` (often an em value) to px in the container's own font
	// context, the same floor the non-masonry grid uses, so masonry drops to fewer columns at the same width.
	// ⚠ Always reshuffles from scratch, even when the column count hasn't changed — the web font lands after
	// the first measure (the same trap ux/Masonry redistributes for), so a same-count resize still has to re-measure and re-pack.
	static pack(el, n){
		const items = [...el.children];
		if (!items.length) return;

		const probe = document.createElement("div");
		probe.style.cssText = "position:absolute;visibility:hidden;height:auto;width:var(--l42-floor,16em)";
		el.appendChild(probe);

		let cols = [];
		const layout = () => {
			const width = el.clientWidth;
			if (!width) return;
			const gap = parseFloat(getComputedStyle(el).gap) || 0;
			// ⚠ Reset the probe to the floor before reading it: the last pass left it at that pass's column width,
			// and reading that back as the floor dropped `n: 3` to 2 columns on the second pass (the fonts.ready or
			// ResizeObserver re-run), for good, since 2 columns' width then reads back as 2 again.
			probe.style.width = "var(--l42-floor,16em)";
			const floorPx = probe.offsetWidth || 256;
			const count = Math.max(1, Math.min(n, Math.floor((width + gap) / (floorPx + gap)) || 1));
			const colWidth = (width - gap * (count - 1)) / count;

			cols.forEach(c => c.remove());
			cols = Array.from({ length: count }, () => {
				const c = el.insertBefore(document.createElement("div"), probe);
				c.className = "l42-masonry-col";
				return c;
			});

			if (count === 1){ items.forEach(it => cols[0].appendChild(it)); return; }

			probe.style.width = `${colWidth}px`;
			const measured = items.map((it, i) => (probe.appendChild(it), { it, i, h: it.offsetHeight }));
			measured.sort((a, b) => b.h - a.h);

			// A column's real height includes the gaps BETWEEN its own cards (one fewer than its card count) —
			// leaving those out of the running total is what let a 3-card column and a 1-card column of the
			// same card-height sum land 2 gaps apart on screen, so every total below carries its own gaps.
			const total = bin => bin.reduce((sum, m) => sum + m.h, 0) + gap * Math.max(0, bin.length - 1);
			const bins = cols.map(() => []);
			for (const m of measured){
				const shortest = bins.reduce((best, b, c) => total(b) < total(bins[best]) ? c : best, 0);
				bins[shortest].push(m);
			}
			// Biggest-first bin-fill is a good start but not the tightest split (moving ONE card between the
			// tallest and shortest column can overshoot past the gap it was meant to close, landing the pair on
			// the far side of each other instead) — so this also tries swapping a card between any two columns,
			// and takes whichever single move or swap shrinks the spread across ALL columns the most, repeating
			// until nothing left improves. A handful of cards makes trying every pair cheap.
			const spread = () => { const h = bins.map(total); return Math.max(...h) - Math.min(...h); };
			for (let guard = measured.length * measured.length; guard > 0; guard--){
				const before = spread();
				let best = before, move = null;
				for (let a = 0; a < bins.length; a++) for (let b = 0; b < bins.length; b++){
					if (a === b) continue;
					bins[a].forEach((m, i) => {
						bins[a].splice(i, 1); bins[b].push(m);
						if (spread() < best){ best = spread(); move = { a, b, i, swap: -1 }; }
						bins[b].pop(); bins[a].splice(i, 0, m);
					});
					bins[a].forEach((m, i) => bins[b].forEach((n, j) => {
						bins[a][i] = n; bins[b][j] = m;
						if (spread() < best){ best = spread(); move = { a, b, i, swap: j }; }
						bins[a][i] = m; bins[b][j] = n;
					}));
				}
				if (!move || best >= before) break;
				if (move.swap < 0){ const [m] = bins[move.a].splice(move.i, 1); bins[move.b].push(m); }
				else [bins[move.a][move.i], bins[move.b][move.swap]] = [bins[move.b][move.swap], bins[move.a][move.i]];
			}
			bins.forEach((bin, c) => bin.sort((a, b) => a.i - b.i).forEach(({ it }) => cols[c].appendChild(it)));
		};

		new ResizeObserver(layout).observe(el);
		layout();
		document.fonts?.ready.then(layout);
	}
}
L42View.register("cols", L42Cols);
