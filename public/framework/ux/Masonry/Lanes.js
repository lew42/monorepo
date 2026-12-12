/* Lanes — the arithmetic of a masonry wall, with no DOM: how many columns fit, and which column the next item joins.
 *
 *     Lanes.count(1600, { min: 300, target: 500, max: 750 }, 24)   // → 3 columns
 *     const lanes = new Lanes({ count: 3, gap: 24 });
 *     lanes.place(120)    // → 0, the first column (all are empty; the leftmost wins)
 *     lanes.place(80)     // → 1
 *     lanes.height        // the tallest column, without its trailing gap
 *
 * Shortest column first, in list order, with a tolerance: columns within `tolerance` px of the shortest count
 * as equal and the LEFTMOST wins, so a run of similar items still reads left to right across the top.
 * Node-safe on purpose: Lanes.test.mjs runs it with no browser; Masonry.js moves the real nodes.
 */
export default class Lanes {

	constructor({ count = 1, gap = 0, tolerance = 0, heights } = {}){
		Object.assign(this, { count: Math.max(1, count), gap, tolerance });
		this.heights = heights ? heights.slice(0, this.count) : [];
		while (this.heights.length < this.count) this.heights.push(0);
	}

	/* How many columns for `width` px: as close to `target` px wide as a whole count allows, then nudged so a
	   column is never wider than `max` nor narrower than `min` (one column below `min`, however narrow). */
	static count(width, { min = 300, target = 500, max = 750 } = {}, gap = 0){
		const col = n => (width - gap * (n - 1)) / n;
		let n = Math.max(1, Math.round((width + gap) / (target + gap)));
		while (col(n) > max) n++;
		while (n > 1 && col(n) < min) n--;
		return n;
	}

	// The column an item `h` px tall joins; that column's bottom moves down by the item and one gap.
	place(h){
		const low = Math.min(...this.heights);
		const col = this.heights.findIndex(b => b <= low + this.tolerance);
		this.heights[col] += h + this.gap;
		return col;
	}

	// The wall's height: the lowest bottom, less the gap the last item in it added.
	get height(){ const top = Math.max(0, ...this.heights); return top ? top - this.gap : 0; }
}
