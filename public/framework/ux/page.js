import { Page, View, md, div, p, h1, h2, h3, button, icon, ui } from "/app.js";
import Lead from "/framework/ux/Masonry/Lead.js";
import Masonry from "/framework/ux/Masonry/Masonry.js";
import Socket from "/framework/dev/Socket/Socket.js";
import { edit } from "/framework/ext/Ask/edit.js";

View.stylesheet(import.meta, "ux.css");

// The same ui/ template twice — the right one inside a section wearing both config
// words. It is here rather than only on /framework/ui/words/ because the claim this
// page makes is that a word re-skins whichever TIER it lands on, and a claim on this
// page should be visible from this page.
// ⚠ `.card`, never `"surface pad"` — a FRAMED box reads `--pad-card`, which scales
// with ITSELF; `.pad` is the page-region token, and it is why this exact card once
// measured "massive" padding by default and "not nearly enough" under `ui-compact`
// (which overwrites `--pad`, not `--pad-card`) — the owner, 2026-09-22.
// `.card`'s children already get `--gap` rhythm for free (framework.css), so the
// only class this needs is `.card` itself.
const box = () => div.c("card", () => {
	div.c("h4 muted", "Core");
	h3("View");
	p.c("muted", "A chainable DOM element.");
	div.c("flex gap-35", () => { button("Docs"); button.c("prim", "Open"); });
});

// One small flag, invisible until the card is hovered or focused — the "reject" half
// of an approve-or-reject process with no approve button anywhere (the owner,
// 2026-09-22: "I should be able to hover these and just click reject"). Pressing it
// asks one line, then writes through the SAME rpc the AI board's own cards use
// (Server/plugins/CardAnswer.js's `card_say`, `say: "improve"`) — so a flagged
// module reaches the mastermind's inbox exactly like a flagged board card does.
// `edit()` is the one switch every write control on the site already reads: off (or
// off localhost, where there is no server to write to), the flag draws nothing.
function flaggable(card, id, label){
	if (!edit()) return card;

	return card.append(() => {
		button.c("ux-index-flag").attr("type", "button").attr("title", `Flag ${label}`)
			.append(() => icon("flag"))
			.click(e => {
				e.preventDefault();
				e.stopPropagation();

				const note = window.prompt(`What's wrong with ${label}?`);
				if (!note) return;

				Socket.singleton().request({ method: "card_say", args: [{ id, say: "improve", note }] })
					.then(() => card.ac("ux-index-flagged"));
			});
	});
}

// My own wall, not core's `previews()` — the one thing a generic wall can't hand
// back is the card itself, and a flag needs to land ON it. Each module still draws
// its OWN card (`page.preview(nav)`, the exact call `previews()` makes); this only
// appends one button after it.
// A Masonry, so the previews fill the space beside the lead panel at any width, instead of 14em grid
// columns that left tiny cards on a wide screen; `ux.css` zooms the thumbs in so they read at that size.
function wall(page){
	return Masonry.of(div.c("ux-index-wall", () => {
		[...page.children].forEach(([name, child]) => {
			const nav = page.nav_for(name);
			const card = child ? child.preview(nav) : page.preview_card(nav);
			flaggable(card, `ux/${name}`, nav.label);
		});
	}), { min: 280, target: 440 });
}

export default new Page({
	meta: import.meta,
	title: "UX",
	description: "The behavior tier — ui/ hands you markup, ux/ hands you a class you can extend.",
	icon: "layers",
	own_title: true,   // the h1 sits in the lead panel, beside the wall (content() below)

	children: "Auth Wizard Tree Course Filter Menu Pagination Tags Dictate Revise Popover Content Understand Rename Inbox Browse Card Hotkeys Masonry",

	// The two long-form docs — `doc/system.md`, `doc/decisions.md` — are NOT declared
	// children: a declared child is a CARD in the wall below, and a doc page is not a
	// module. `route()` answers just these two names on demand instead, the same
	// lever `ext/Doc`'s own member pages use for an address nobody declared — so
	// `/framework/ux/doc/system/` still resolves (every module readme links it)
	// without "doc" ever sitting in the wall or the sidebar tree.
	route(name){
		return name === "doc" && {
			title: `${this.title} Docs`,
			content(){ return md("Two long-form pages: [System](/framework/ux/doc/system.md) — the tier boundary argued, the config-word contract, the naming rules. [Decisions](/framework/ux/doc/decisions.md) — every call made and rejected on 2026-08-21."); },
			// The two pages themselves, one level further — same lever again, so
			// `/framework/ux/doc/system/` and `.../decisions/` actually resolve
			// instead of 404ing (found while landing an unrelated task: every
			// module readme links `doc/system/`, and it never worked). 2026-09-29.
			route(sub){
				return (sub === "system" || sub === "decisions") && {
					title: `${this.title} — ${sub === "system" ? "System" : "Decisions"}`,
					content(){ return md.file(import.meta, `doc/${sub}.md`); },
				};
			},
		};
	},

	content(){

		// The lead panel beside the wall (ux/Masonry/Lead.js): the title and the intro in a narrow column on the
		// left, the previews filling the rest, so on a wide screen no paragraph owns a whole row with a void
		// beside it. Below about 1000px the lead stacks above the wall. Why: styles/doc/grid-notes.md, "Using wide space".
		new Lead({
			lead: () => {
				h1.c("page-title", this.title);
				md("**`ui/` is markup. `ux/` is behavior.** A ux is a *workflow* — signup, login, a wizard, a course, a game lobby — assembled from `ui/` templates and responsive from a phone to 3440. It is a **class**, so the next case is a subclass rather than a fork.");
				md(`**${this.children.size} classes live here, one real page each.** Hover a card to flag it. Browse them side by side in the [library](/framework/library/?at=ux).`);
			},
			main: () => wall(this),
		}).ac("wide");

		// The long form, as sections side by side: a Masonry never makes more columns than it has items, so four
		// sections at 3440 are four reading columns, not a row of four with empty space after them.
		Masonry.of(div.c("wide ux-index-sections", () => {

			div.c("ux-index-section", () => {
				h2("ui/ and ux/");
				ui.table(
					["", "ui/", "ux/"],
					[
						["is", "html + css templates", "classes"],
						["has", "no listener, no state, no lifecycle", "all three"],
						["you get", "markup, with a copy button", "an instance, and every method is a seam"],
						// ⚠ Plain text only: ui.table() puts a cell straight into a td — no markdown
						// pass — so a `backtick` or a **star** renders as itself.
						["a variant is", "a child page: a different THING, not a different value", "a named subclass: class CardHero extends Card"],
						["today", "20 components", `${this.children.size}`],
					]);
			});

			div.c("ux-index-section", () => {
				md("## The graduation rule");
				md("**A template graduates when something has to be remembered between renders.** A click handler you write at the *call site* does not make a component behavioral — the caller owns that, and every `ui/` page shows it inline for exactly that reason. State, a listener the component installs, a lifecycle: those are a class.");
				md("The [2026-08-21 audit](/framework/ai/sessions/2026/08/21/ui-behaviors-audit/) scored **1 behavioral / 20**. `ui/tree` holds row state and selection in a closure — a class written in a shape nothing can subclass — and its own readme already names the next two asks (keyboard roving, drag-reorder) as extensions. That is the case for graduating it, and the case against graduating anything else.");
				md("**Splitting is the usual answer, not moving:** `tree`'s `.ui-tree-*` CSS stays in `ui/`; only the stateful half becomes a class.");
			});

			div.c("ux-index-section", () => {
				md("## Config words bind both tiers");
				md("A **config word** is a class on a *section* that remaps framework tokens. Every `ui/` template and every `ux/` class reads those same tokens, so one word re-skins both — which is why **a ux never ships its own compact mode or high-contrast mode.** Below: one template, one class appended, no CSS of its own.");
				// The SAME template twice, the right one wearing both config words.
				div.c("flex wrap gap", () => {
					div.c("flex v gap-50", () => { div.c("h4 muted", "default"); box(); });
					div.c("flex v gap-50", () => {
						div.c("h4 muted", "ui-contrast ui-compact");
						box().ac("ui-contrast ui-compact");   // on the component itself — a word needs no section
					});
				});
				md("Both words, the toggles and what a word may **not** do: [`ui/words/`](/framework/ui/words/).");
			});

			div.c("ux-index-section", () => {
				md("## The long form");
				md("[`doc/system.md`](/framework/ux/doc/system/): the tier boundary argued, the config-word contract, the naming rules.");
				md("[`doc/decisions.md`](/framework/ux/doc/decisions/): every call made and rejected on 2026-08-21.");
				md("[Wide layouts](/framework/ux/Masonry/wide/): how this page uses a wide screen, and the other options.");
			});
		}), { min: 320, target: 560 });

		md.details(import.meta, "readme.md", "Readme");
	},
});
