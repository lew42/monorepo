import { Page, View, md, div, span, p, h1, h2, h3, button, icon, a } from "/app.js";
import List from "/framework/core/List/List.js";
import Masonry from "../Masonry.js";
import Slice from "../Slice.js";
import Lead from "../Lead.js";

View.stylesheet(import.meta, "wide.css");

/* Wide layouts: the ways a page can use a 2000-3440px screen, each drawn at the real width of a screen you pick
 * (the page area beside the sidebar, with or without the right drawer, measured on /framework/ux/ 2026-12-12),
 * zoomed down to fit. Every pattern is built from the real classes (Lead, Masonry, Slice) and the real tokens, and
 * reacts to its frame's width through container queries, so what you see is what that screen gets. The dashed line
 * is the fold: what that screen shows before any scrolling. Text is a fixed cycle, never random, so shots compare. */

// The page area each screen leaves: viewport minus the sidebar (and the drawer), its fold, its body font size.
const SCREENS = [
	{ id: "3440", label: "3440", w: 3152, fold: 1440, font: 18 },
	{ id: "3440d", label: "3440 + drawer", w: 2848, fold: 1440, font: 18 },
	{ id: "1920", label: "1920", w: 1664, fold: 1080, font: 16 },
	{ id: "1920d", label: "1920 + drawer", w: 1360, fold: 1080, font: 16 },
	{ id: "1000", label: "1000", w: 766, fold: 800, font: 14.6 },
	{ id: "400", label: "400", w: 400, fold: 800, font: 14 },
];
const KEY = "lew42.wide-layouts.screen";
const chosen = () => SCREENS.find(s => s.id === (new URLSearchParams(location.search).get("screen") ?? localStorage.getItem(KEY))) ?? SCREENS[0];

// ── content stand-ins ──
const NAMES = ["Auth", "Wizard", "Tree", "Course", "Filter", "Menu", "Pagination", "Tags", "Dictate", "Popover", "Content", "Rename", "Inbox", "Browse", "Card", "Hotkeys"];
const ICONS = ["lock", "checklist", "account_tree", "school", "filter_alt", "menu", "last_page", "sell", "mic", "open_in_new", "article", "edit", "inbox", "view_sidebar", "web_asset", "keyboard"];
const SAY = "Each card stands for a page and opens it. A short blurb says what the page is for, and the picture shows it at a glance, so a reader can pick the right one without opening five".split(" ");
const LEN = [12, 22, 8, 17, 26, 10];
const blurb = i => SAY.slice(0, LEN[i % LEN.length]).join(" ") + "…";
const PROSE = "A section reads top to bottom at about 500px wide, the width a paragraph is comfortable at. On a wide screen the sections sit side by side, so the page uses the width without stretching any line of text past what an eye can follow. A section with no background has no padding, and the gap between sections is the one gap token.".split(" ");
const prose = n => PROSE.slice(0, n).join(" ").replace(/[,.]$/, "") + ".";

// A preview card: a picture of fixed aspect, an icon and a title, a two-line blurb (consistent height, so a plain grid works).
const preview = (i, pic = true) => div.c("card ux-wide-card", () => {
	if (pic) div.c("ux-wide-thumb");
	div.c("ux-wide-card-title", () => { icon(ICONS[i % ICONS.length]); span(NAMES[i % NAMES.length]); });
	p.c("muted ux-wide-clamp", blurb(i));
});
const previews = (n, from = 0, pic) => { for (let i = 0; i < n; i++) preview(from + i, pic); };
const intro = (title, words = 40) => { h2.c("ux-wide-h1", title); p(prose(words)); };
const section = (title, words, kids) => div.c("ux-wide-section", () => { h3(title); p(prose(words)); kids?.(); });
const stat = (n, label) => div.c("card ux-wide-stat", () => { div.c("ux-wide-stat-n", n); div.c("muted", label); });

// ── the patterns ── each returns nothing; it draws into the frame's page area.
const PATTERNS = [
	{
		id: "before", title: "Before: a phone column, stretched", avoid: true,
		note: "The title and the intro sit in a 40em column, and everything beside them is empty canvas; the cards start below and look zoomed out. This is what /framework/ux/ looked like at 3440.",
		draw(){ div.c("ux-wide-measure", () => intro("UX", 46)); div.c("ux-wide-tiny-wall", () => previews(12)); },
	},
	{
		id: "lead", title: "Lead panel beside a wall",
		note: "The title and the intro in a narrow column (about one 500px single) on the left; the cards fill the rest in a Masonry. The panel is sticky, top-aligned. Use it for any index page. Below about 1000px it stacks. `new Lead({ lead, main })`.",
		draw(){ new Lead({ lead: () => intro("UX", 46), main: () => Masonry.of(div(() => previews(14)), { min: 280, target: 440 }) }); },
	},
	{
		id: "sticky", title: "Sticky lead panel with controls",
		note: "The owner's pattern for a demo: the description and the controls sit left of the demo, sticky and centred in the screen's height, so pressing Add never pushes the controls out of view. A new card flashes where it lands. Press Add here. `new Lead({ align: \"center\", lead, main })`.",
		draw(){
			const notes = new List({ name: "wide-notes" });
			let n = 0;
			const add = () => notes.add({ n: n++ });
			for (let i = 0; i < 16; i++) add();
			class Notes extends Masonry { view_of(m){ return new View({ capture: false }).ac("card").append(() => { p(() => { span.c("muted", `#${m.data.n} · `); span(blurb(m.data.n)); }); }); } }
			new Lead({
				align: "center",
				lead: () => {
					md("**Each note joins the shortest column.** The controls stay beside the wall while it grows.");
					div.c("flex wrap gap-50", () => { button.c("btn prim", "Add one").attr("type", "button").click(add); button.c("btn", "Remove first").attr("type", "button").click(() => notes.at(0) && notes.remove(notes.at(0).id)); });
				},
				main: () => new Notes({ subject: notes, min: 260, target: 400 }),
			});
		},
	},
	{
		id: "first-item", title: "The intro as the first masonry item",
		note: "No separate column: the intro is simply the first item, so it takes the top-left slot and the cards flow around it. Cheapest to build; the intro scrolls away with the cards.",
		draw(){ Masonry.of(div(() => { div.c("ux-wide-section", () => intro("UX", 40)); previews(14); }), { min: 280, target: 440 }); },
	},
	{
		id: "bands", title: "Full-bleed sections as rows", bleed: true,
		note: "Each section is a band from edge to edge (its background runs full width) and splits its own content: a lead beside cards, sections side by side, a line beside its numbers. Good for a home or landing page; each band reads on its own.",
		draw(){
			div.c("ux-wide-band", () => new Lead({ sticky: false, lead: () => intro("Start here", 30), main: () => div.c("ux-wide-grid", () => previews(4)) }));
			div.c("ux-wide-band ux-wide-band-alt", () => div.c("ux-wide-cols", () => { section("Pages", 40); section("Layout", 32); section("Data", 46); }));
			div.c("ux-wide-band", () => div.c("ux-wide-split", () => { section("Numbers", 24); div.c("ux-wide-grid", () => { stat("19", "ux classes"); stat("20", "ui components"); stat("3440", "widest screen"); stat("400", "narrowest"); }); }));
		},
	},
	{
		id: "three-columns", title: "Three full-height columns",
		note: "Three columns of about 1000px, each its own stack read top to bottom, its text held at reading width. ⚠ The cost is hierarchy: the reader must know to read left, then centre, then right, before scrolling. Number and head each column, and keep a clear gap and a divider between them. A dashboard cares less.",
		draw(){ div.c("ux-wide-columns", () => {
			div.c("ux-wide-column", () => { h3.c("ux-wide-col-head", "1 · Learn"); section("The idea", 46); section("The rules", 34); div.c("ux-wide-grid", () => previews(2, 0)); });
			div.c("ux-wide-column", () => { h3.c("ux-wide-col-head", "2 · Build"); section("A page", 30); div.c("ux-wide-grid", () => previews(4, 2, false)); section("A class", 40); });
			div.c("ux-wide-column", () => { h3.c("ux-wide-col-head", "3 · Ship"); section("Review", 26); section("Merge", 38); div.c("ux-wide-grid", () => previews(2, 6)); });
		}); },
	},
	{
		id: "two-columns", title: "Two full-height columns",
		note: "Two columns of about 1500px at 3440: reading on the left (text at reading width, a figure and a pair of cards under it), using on the right (its own Masonry of cards). Each column makes its own columns inside. The same left-before-right cost, lower with only two.",
		draw(){ div.c("ux-wide-columns ux-wide-columns-2", () => {
			div.c("ux-wide-column", () => { h3.c("ux-wide-col-head", "Read"); section("How it works", 60); div.c("ux-wide-figure"); div.c("ux-wide-grid", () => previews(2, 3)); section("Watch out", 34); });
			div.c("ux-wide-column", () => { h3.c("ux-wide-col-head", "Use"); Masonry.of(div(() => previews(9, 5)), { min: 260, target: 420 }); });
		}); },
	},
	{
		id: "rows", title: "Several rows above the fold",
		note: "Short rows, each a different kind of thing: the intro beside four numbers, one row of six cards of one height, three short sections. At 3440 all three show before any scroll, so the reader sees the whole page's shape at once.",
		draw(){
			div.c("ux-wide-split", () => { div.c("ux-wide-section", () => intro("Overview", 26)); div.c("ux-wide-grid ux-wide-grid-stats", () => { stat("19", "classes"); stat("6", "layouts"); stat("4", "widths"); stat("0", "voids"); }); });
			div.c("ux-wide-grid ux-wide-grid-row", () => previews(6, 8));
			div.c("ux-wide-cols", () => { section("Next", 24); section("Open", 20); section("Done", 28); });
		},
	},
	{
		id: "dashboard", title: "Dashboard",
		note: "A full-height grid of panels of fixed size (numbers, a chart, a list, a table) that fills the screen with no page scroll. The eye jumps anywhere, so column order matters less than on a reading page. Panels keep a set height; their content scrolls or clamps inside.",
		draw(){ div.c("ux-wide-dash", () => {
			div.c("ux-wide-dash-stats", () => { stat("$41", "spent today"); stat("12", "agents working"); stat("45%", "of pace"); stat("3", "waiting on you"); });
			div.c("card ux-wide-dash-chart", () => { h3("Spend this week"); div.c("ux-wide-figure"); });
			div.c("card ux-wide-dash-list", () => { h3("Activity"); for (let i = 0; i < 9; i++) p.c("ux-wide-row-line", `${NAMES[i]} · ${blurb(i + 2)}`); });
			div.c("card ux-wide-dash-table", () => { h3("Tasks"); for (let i = 0; i < 6; i++) p.c("ux-wide-row-line", `${NAMES[i + 6]} — ${blurb(i)}`); });
		}); },
	},
	{
		id: "sections-columns", title: "Sections that make their own columns",
		note: "A row cut on purpose (a Slice: double, double, single, single), where each slot is a section and lays its own cards out: a double holds a 2-wide grid, a single a stack. Six units fill 3440; narrower screens wrap the singles to the next line.",
		draw(){ new Slice({ units: [2, 2, 1, 1], fill: (slot, u, i) => {
			const [title, n, from] = [["Forms", 4, 0], ["Navigation", 4, 4], ["Data", 2, 8], ["Voice", 2, 10]][i];
			h3(title);
			div.c(u === 2 ? "ux-wide-grid ux-wide-grid-2" : "flex v gap", () => previews(n, from, u === 2));
		} }); },
	},
];

// A screen: the frame at the chosen page-area width, zoomed to fit the column (L42Screen's approach, lew42/L42Screen.js).
function screen(pattern, frames){
	div.c("ux-wide-screen", $outer => {
		const $frame = div.c("ux-wide-frame", () => {
			div.c(pattern.bleed ? "ux-wide-page ux-wide-page-bleed" : "ux-wide-page", () => pattern.draw());
			div.c("ux-wide-fold", () => span("fold"));
		});
		frames.push({ $outer, $frame });
	});
}

export default new Page({
	meta: import.meta,
	title: "Wide layouts",
	description: "Ways to use a 2000-3440px screen: a lead panel beside a wall, full-bleed bands, full-height columns, rows above the fold, dashboards. Each drawn at the real width of the screen you pick.",
	icon: "width_wide",
	own_title: true,

	content(){
		const frames = [], $buttons = new Map();
		let $now;
		let current = chosen();

		const fit = () => frames.forEach(({ $outer, $frame }) => {
			$frame.el.style.zoom = String(Math.min(1, $outer.el.clientWidth / current.w) || 1);
		});
		const pick = s => {
			current = s;
			try { localStorage.setItem(KEY, s.id); } catch {}
			frames.forEach(({ $frame }) => {
				$frame.style("width", `${s.w}px`).style("--fold", `${s.fold}px`).style("font-size", `${s.font}px`);
			});
			$buttons.forEach(($b, id) => $b.el.classList.toggle("prim", id === s.id));
			$now.el.textContent = `${s.label}: a ${s.w}px page area beside the sidebar, fold at ${s.fold}px.`;
			fit();
		};

		new Lead({
			lead: () => {
				h1.c("page-title", this.title);
				md("**Plan every page for its width.** A wide screen is not a phone column made wider: never let one paragraph own a whole row with empty canvas beside it. Put the intro beside the content, let sections sit side by side, and size cards for the width they get.");
				div.c("ux-wide-picker", () => {
					div.c("h4 muted", "Screen");
					div.c("flex wrap gap-35", () => SCREENS.forEach(s => $buttons.set(s.id, button.c("btn", s.label).attr("type", "button").click(() => pick(s)))));
					$now = p.c("muted ux-wide-now", "");
				});
				div.c("ux-wide-index", () => {
					div.c("h4 muted", "Patterns");
					PATTERNS.forEach(pt => a.c(pt.avoid ? "page-link muted" : "page-link", pt.title).href(`#${pt.id}`).click(e => { e.preventDefault(); document.getElementById(pt.id)?.scrollIntoView({ behavior: "smooth", block: "start" }); }));
				});
				md("How to choose, and the checklist: [grid-notes.md, Using wide space](/framework/styles/doc/grid-notes.md#using-wide-space). Preset cuts of a row: [Layout slices](/framework/ux/Masonry/slices/).");
			},
			main: () => PATTERNS.forEach(pt => div.c("ux-wide-pattern", $s => {
				$s.attr("id", pt.id);
				h2(() => { span(pt.title); if (pt.avoid) span.c("ux-wide-avoid", "avoid"); });
				md(pt.note);
				screen(pt, frames);
			})),
		}).ac("wide");

		pick(current);
		if (typeof ResizeObserver !== "undefined") { const ro = new ResizeObserver(fit); frames.forEach(({ $outer }) => ro.observe($outer.el)); }
		requestAnimationFrame(fit);
	},
});
