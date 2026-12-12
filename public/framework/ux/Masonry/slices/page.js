import { Page, md, div, span, p } from "/app.js";
import Slice from "../Slice.js";

/* The layout catalogue: every way to cut a quad (4 units) into singles and doubles, plus thirds, small · big · small,
 * and the six-unit rows only 3440 holds. Each card shows its live width, so the page reports what the screen does
 * rather than what we expect. Text lengths are a fixed cycle, never random, so screenshots compare. */
const WORDS = "A single is about 500px, a double about 1000px and a quad about 2000px. Each slot is a column stack, so a card can sit on top of another. When the slots stop fitting, the row wraps: a double drops to its own line, and on a phone every slot is the full width.".split(" ");
const LENGTHS = [14, 30, 9, 22, 40, 17];
let n = 0;

const NAME = { 1: "single", 2: "double", 4: "quad", narrow: "small" };
const name = u => NAME[u] ?? (Math.abs(u - 4 / 3) < 0.01 ? "third" : `${u} units`);

// One observer for every width readout on the page.
const readouts = new Map();
const observer = typeof ResizeObserver === "undefined" ? null
	: new ResizeObserver(entries => entries.forEach(({ target }) => readouts.get(target)?.text(`${Math.round(target.offsetWidth)}px`)));

const card = (slot, u, lines = 1) => div.c("card", () => {
	p(() => {
		// The first card in a slot carries the slot's live width; a second card in the same stack only names it.
		const first = !readouts.has(slot.el);
		span.c("muted", first ? `${name(u)} · ` : name(u));
		if (first){ readouts.set(slot.el, span.c("muted", "")); observer?.observe(slot.el); }
	});
	for (let i = 0; i < lines; i++) p(WORDS.slice(0, LENGTHS[n++ % LENGTHS.length]).join(" ").replace(/[,.]$/, "") + "…");
});

// A plain row: one card per slot (the first slot gets a second card, to show a slot is a stack).
const row = units => new Slice({ units, fill: (slot, u, i) => { card(slot, u); if (i === 0 && units.length > 1) card(slot, u); } });

// A quad holding its own row: a short hero card on top, then the nested pair or quartet, stretched to one height.
const holding = inner => new Slice({ units: [4], fill: slot => {
	card(slot, 4);
	new Slice({ units: inner, nested: true, fill: (s, u) => card(s, u) });
} });

const section = (title, note, make) => {
	md(`**${title}.** ${note}`);
	div.c("wide", () => make());
};

export default new Page({
	meta: import.meta,
	title: "Layout slices",
	description: "Every way to cut the space into single, double and quad widths, and how each row collapses at 1000 and 400.",
	icon: "view_quilt",


	content(){
		md("**A quad is 4 units, and there are only a few ways to cut it: 4 singles, 2 doubles, a double with two singles (in three orders), or one quad item.** Each row below is one of them; every card shows its live width. A single is about 500px (never under 280), a double about 1000, a quad about 2000. Narrow the window to see each row collapse: a double drops to its own line, and on a phone every slot is the full width. These are **presets**: the page chooses the cut. For a bucket of cards of any number and size, use [Masonry](/framework/ux/Masonry/) instead ([why](/framework/styles/layouts/masonry/doc/masonry-and-bento.md)).");

		section("4 singles", "The quad as four columns. At 1920 beside the sidebar each is about 300px; on a full 1920 screen about 440.", () => row([1, 1, 1, 1]));
		section("2 doubles", "Two halves.", () => row([2, 2]));
		section("Double first", "A double, then two singles.", () => row([2, 1, 1]));
		section("Double in the middle", "A single, a double, a single.", () => row([1, 2, 1]));
		section("Double last", "Two singles, then a double.", () => row([1, 1, 2]));
		section("Thirds", "Three equal columns across the quad: not a unit cut, so each third is 1⅓ singles wide.", () => row([4 / 3, 4 / 3, 4 / 3]));
		section("Small · big · small", "Two narrow sides held at the floor (280px) and a big middle that takes the rest: the asymmetric cut.", () => row(["narrow", 2, "narrow"]));
		section("Quad hero", "One item across the whole quad.", () => row([4]));
		section("A quad holding two doubles", "A quad with its own layout inside: a hero card, then a pair. The pair stretches to one height, so the shorter card has no void under it.", () => holding([2, 2]));
		section("A quad holding four singles", "The same, with four singles inside.", () => holding([1, 1, 1, 1]));
		section("Six units: quad and double", "Wider than a quad, so it only sits on one line at 3440 full width; narrower screens wrap it.", () => row([4, 2]));
		section("Six units: three doubles", "Three doubles side by side at 3440.", () => row([2, 2, 2]));

		md("## Use\n```js\nimport Slice from \"/framework/ux/Masonry/Slice.js\";\n\nnew Slice({ units: [2, 1, 1], fill: (slot, units, i) => card(...) });          // a double, then two singles\nnew Slice({ units: [\"narrow\", 2, \"narrow\"], fill });                             // small · big · small\nnew Slice({ units: [4], fill: () => new Slice({ units: [2, 2], nested: true, fill }) });   // a quad holding doubles\n```\nEach slot is a column stack with `--gap`; `fill(slot, units, i)` draws into it. Tokens: `--gap` between everything, `--unit` (500px) and `--unit-min` (280px) in [Slice.css](/framework/ux/Masonry/Slice.css).");
	},
});
