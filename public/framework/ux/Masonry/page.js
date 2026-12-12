import { Doc, md, div, span, button, p, View } from "/app.js";
import List from "/framework/core/List/List.js";
import Masonry from "./Masonry.js";
import Lead from "./Lead.js";

/* The demo: a real List of notes drawn by a Masonry wall. Every button but "Grow #2" is a List verb (add, remove,
 * order), so the wall is following the list, never being told to redraw. Note lengths are a fixed cycle, never
 * random, so two screenshots of the same state match. */
const WORDS = "Masonry appends each note to the shortest column so far, in the list's own order, so the first notes stay near the top. A note added to the end joins one column and nothing else moves. Removing or reordering notes moves the same cards into their new columns. The column count comes from the width: columns near 500px wide, never under 300 or over 750, with the --gap token between them.".split(" ");
const LENGTHS = [9, 28, 15, 44, 11, 22, 36, 6, 19, 31];
const text = n => WORDS.slice(0, LENGTHS[n % LENGTHS.length]).join(" ").replace(/[,.]$/, "") + "…";

// One member drawn as a card.
class NoteWall extends Masonry {
	view_of(m){
		return new View({ capture: false }).ac("card").append(() => {
			p(() => { span.c("muted", `#${m.data.n} · `); span(text(m.data.n)); });
		});
	}
}

// The owner's "sticky lead panel": the description and the buttons sit in a narrow column LEFT of the wall, sticky and
// centred in the screen's height, so pressing Add never pushes them out of view (it used to: each add made the wall
// taller and the buttons scrolled away). A new note flashes where it lands (Masonry's `arrived()`) and is scrolled
// into view. Below about 1000px the panel stacks above the wall, not sticky.
const wall = () => {
	const notes = new List({ name: "notes" });
	let n = 0, $wall;
	const add = () => notes.add({ n: ++n });
	for (let i = 0; i < 16; i++) add();

	// Add, then bring the newest note into view once it has been placed.
	const show = () => requestAnimationFrame(() => $wall.kids.get([...notes].at(-1))?.el.scrollIntoView({ block: "nearest", behavior: "smooth" }));
	const add_one = () => { add(); show(); };

	return new Lead({
		align: "center",
		lead: () => {
			md("**Each note is appended to the shortest column, in list order, so the first notes stay near the top.** The buttons change the List itself (`add`, `remove`, `order`) and the wall follows: a note added to the end joins one column and nothing else moves; a remove or a reverse moves the same cards into their new columns. Resize the window and the column count follows the width.");
			div.c("flex wrap gap-50", () => {
				button.c("btn prim", "Add one").attr("type", "button").click(add_one);
				button.c("btn", "Stream 12").attr("type", "button").click(() => {
					let left = 12;
					const tick = () => { add_one(); if (--left) setTimeout(tick, 150); };
					tick();
				});
				button.c("btn", "Remove the first").attr("type", "button").click(() => notes.at(0) && notes.remove(notes.at(0).id));
				button.c("btn", "Reverse").attr("type", "button").click(() => notes.order([...notes].reverse().map(m => m.id)));
				button.c("btn", "Grow #2").attr("type", "button").click(() => {
					// A late-loading image in miniature: the card gets taller after it was placed.
					const two = [...notes].find(m => m.data.n === 2);
					$wall.kids.get(two)?.el.append(Object.assign(document.createElement("p"), { className: "muted", textContent: "This paragraph arrived late, like an image finishing its download. Its column got longer; no card changed column." }));
				});
			});
		},
		main: () => { $wall = new NoteWall({ subject: notes }); },
	}).ac("wide");   // the page's wide track, so the wall has room for several columns on a big screen
};

export default new Doc({
	meta: import.meta,
	title: "Masonry",
	description: "A View over any List that lays it out as plain columns: each item appended to the shortest one, in list order, live as items stream in.",
	icon: "dashboard",

	files: "Masonry.js Lanes.js Masonry.css Slice.js Slice.css Slice.test.mjs Lead.js Lead.css Lead.test.mjs page.js readme.md",

	// The layout catalogues: preset cuts of the space into single, double and quad widths (Slice.js), and the ways a page uses a wide screen (wide/).
	children: "slices wide",

	content(){
		wall();
		// The long form as two sections side by side (a Masonry never makes more columns than it has items), so
		// neither owns a whole row with empty canvas beside it on a wide screen.
		Masonry.of(div.c("wide", () => {
		div(() => md("## Use\n```js\nimport Masonry from \"/framework/ux/Masonry/Masonry.js\";\n\nnew Masonry({ subject: notes });                         // any List; follows add, remove, move, order, clear\nnew Masonry({ subject: notes, min: 260, target: 400 });  // column widths in px (defaults 300, 500, 750 max)\nMasonry.of(div.c(\"cards\", () => ...));                   // a box a page already filled, no List\n\nclass Board extends Masonry {\n\tview_of(m){ return new CardView({ subject: m, capture: false }); }   // how one member is drawn\n}\n```"));
		div(() => {
			md("## How it works");
			md("The wall is N plain column divs in a row; each column is a flex stack with `--gap` between its items, and the whole wall scrolls with the page. Why this shape and what was weighed against it: [the recommendation](/framework/styles/layouts/masonry/doc/masonry-list.md).");
			md("How a whole page uses a wide screen, with a wall like this as one part: [Wide layouts](/framework/ux/Masonry/wide/).");
		});
		}), { min: 360, target: 640 });
		md.details(import.meta, "readme.md", "Readme");
	},
});
