import View from "../../core/View/View.js";
import { DefaultView, view } from "../Content/Object/DefaultView.js";
import Lanes from "./Lanes.js";

View.stylesheet(import.meta, "Masonry.css");

/* Masonry — a View over any List (or a box a page already filled) that lays it out as a masonry wall: N plain
 * column divs in a row, each a flex stack with the `--gap` token, and every item appended to the column that is
 * shortest so far, in list order, so the top of the list stays near the top of the wall.
 *
 *     new Masonry({ subject: notes });                              // a List: follows add, remove, move, order, clear
 *     new Masonry({ subject: notes, min: 260, target: 400 });       // other column widths, in px
 *     Masonry.of(div.c("cards", () => ...));                        // a box a page already filled, no List
 *
 * Streaming: an item added to the end is appended to the shortest column, and nothing else moves. A remove, a
 * reorder, a new column count (the window resized) or the web font landing redistributes everything, by MOVING
 * the existing nodes into their new columns, never re-creating them. Column count: as close to `target` px wide
 * as fits (default 500), never narrower than `min` (300) nor wider than `max` (750). The wall is in normal flow,
 * so it scrolls with the page as one block. Why this shape: masonry/doc/masonry-list.md (the owner chose plain
 * columns over transforms, 2026-12-12).
 *
 * Seams, one method each: `view_of(member)` (how a member is drawn), `count(width, gap)` (how many columns).
 */
export default class Masonry extends View {

	// Only `ux-masonry`: View's name-derived class would be `masonry`, which is the CSS-columns word in framework.css.
	classify(){ this.ac("ux-masonry"); }

	render(){
		this.kids = new Map();      // member -> its view (with a subject)
		this.shown = [];            // the items in list order as last laid out
		this.cols = [];             // the column divs
		this.loose = [...this.el.children];   // Masonry.of(): the box's own children are the items
		if (this.subject){ this.draw(); this.subject.on?.("delta", () => this.draw()); }
		if (typeof ResizeObserver === "undefined") return;   // node: draw only

		// A width change matters only when it changes the column count; the observer fires again once a box
		// that was not yet mounted gets a size.
		new ResizeObserver(() => this.cols.length !== this.columns(this.items().length) && this.layout()).observe(this.el);
		document.fonts?.ready.then(() => this.layout(true));   // every height changes with the font: redistribute
	}

	// Wrap a box that already holds its items (a View or an element).
	static of($box, opts = {}){
		return new this({ el: $box.el ?? $box, capture: false, ...opts });
	}

	view_of(member){ return view(member, { capture: false }); }
	count(width, gap){ return Lanes.count(width, { min: this.min, target: this.target, max: this.max }, gap); }

	// Never more columns than items: three sections on a 3440 screen are three wider columns, not three columns and
	// two empty ones (a void on the right).
	columns(n){ return Math.max(1, Math.min(this.count(this.width(), this.gap()), n)); }

	// A streamed item flashes once, so the eye finds where it landed (Masonry.css, `.ux-masonry-new`). A seam: a page
	// can also scroll it into view (the demo does).
	arrived(item){
		item.classList.add("ux-masonry-new");
		item.addEventListener("animationend", () => item.classList.remove("ux-masonry-new"), { once: true });
	}

	// The items in list order: the subject's members' views, or the box's own children.
	items(){ return this.subject ? [...this.subject].map(m => this.kids.get(m).el) : this.loose; }

	// Make views for new members and drop the views of members that left, then lay out.
	draw(){
		const members = [...this.subject];
		for (const [m, v] of this.kids) if (!members.includes(m)){ v.el.remove(); this.kids.delete(m); }
		for (const m of members) if (!this.kids.has(m)) this.kids.set(m, this.view_of(m));
		this.layout();
	}

	width(){ const s = getComputedStyle(this.el); return this.el.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight); }
	gap(){ return parseFloat(getComputedStyle(this.el).columnGap) || 0; }

	/* Place the items. If the wall only grew at the end (streaming), only the new items are placed, onto the
	   columns' measured bottoms; anything else (a remove, a reorder, a new column count, or `all`) redistributes them all.
	   Either way the page lays out once: new items are first parked in column 0 so they take the column width,
	   every height is read in one go, and only then are nodes moved. */
	layout(all = false){
		const el = this.el;
		if (!el.isConnected || !el.clientWidth) return;   // not mounted or not shown yet: the observer fires once it is
		const items = this.items(), gap = this.gap(), count = this.columns(items.length);

		const grew = !all && count === this.cols.length && items.length >= this.shown.length && this.shown.every((it, i) => items[i] === it);
		const from = grew ? this.shown.length : 0;
		if (grew && from === items.length) return;   // nothing new

		// The columns: reuse what is there, add or drop to reach `count` (a dropped column's items are re-placed below).
		while (this.cols.length < count){ const c = document.createElement("div"); c.className = "ux-masonry-col"; this.cols.push(c); }
		this.cols.splice(count).forEach(c => c.remove());
		this.cols.forEach(c => c.parentNode !== el && el.append(c));
		el.dataset.masonry = count;

		// Read: the columns' bottoms (when growing), then every item to place, parked in column 0 at the column width.
		const bottoms = grew ? this.cols.map(c => c.children.length ? c.offsetHeight + gap : 0) : undefined;
		const todo = items.slice(from);
		for (const it of todo) if (it.parentNode?.parentNode !== el || !it.parentNode.classList.contains("ux-masonry-col")) this.cols[0].append(it);
		const heights = todo.map(it => it.offsetHeight);

		// Write: each item joins the shortest column so far, in list order.
		const lanes = new Lanes({ count, gap, tolerance: gap, heights: bottoms });
		const into = this.cols.map(() => []);
		todo.forEach((it, k) => into[lanes.place(heights[k])].push(it));
		if (grew){ into.forEach((list, c) => list.forEach(it => this.cols[c].append(it))); todo.forEach(it => this.arrived(it)); }
		// Move only the nodes that are out of place (DefaultView.place's keyed loop), so an iframe or a focused field
		// that is already where it belongs is not re-inserted.
		else into.forEach((list, c) => DefaultView.place(this.cols[c], list, new Map(list.map(it => [it, it])), it => it));

		this.shown = items;
	}
}
