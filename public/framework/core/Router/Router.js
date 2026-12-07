import { Page } from "../Page/Page.class.js";

export class Router {

	constructor(...args){
		this.assign(...args);
		this.listen();
	}

	assign(...args){ return Object.assign(this, ...args); }

	listen(){
		document.addEventListener("click", e => this.click(e));
		window.addEventListener("popstate", () => this.popped());
	}

	// Back/Forward. An entry that stays on the page already showing (only its
	// `?query` or `#hash` differs — the phone's ✦ sheet steps, ext/drawer/rail.js)
	// is not a navigation: reloading it scrolled the page to the top and re-fired
	// `navigated()` on every step (sheet-as-page, 2026-09-30).
	popped(){
		if (this.active && location.pathname === this.path) return;
		this.load(location.pathname);
	}

	click(e){
		const link = this.link_clicked(e);
		if (!link) return;

		e.preventDefault();

		// THE PAGE THAT HOLDS THE LINK DECIDES where it opens: a url to go to, or
		// nothing when it showed the link itself. The link carries no target.
		// core/Page/doc/open.md.
		const page = Page.of(link) ?? this.active;
		const url = page ? page.open_link(link) : link.pathname;
		if (!url) return;

		// ⚠ The whole url — `pathname` alone silently ATE the fragment on a
		// cross-page link. Where it LANDS is still the top; readme.md's Open list.
		this.go(url + link.search + link.hash);
	}

	// the anchor this click should navigate — or null, meaning "not ours"
	link_clicked(e){
		if (e.defaultPrevented || e.button) return null;
		if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return null;   // new tab

		const link = e.target.closest?.("a[href]");
		if (!link || link.target || link.hasAttribute("download")) return null;
		if (link.origin !== location.origin) return null;                   // external
		if (link.hash && link.pathname === location.pathname) return null;  // #section
		if (/\.md$/i.test(link.pathname)) return link.search ? null : link; // x.md opens its page; x.md?raw the file
		if (/\.\w+$/.test(link.pathname)) return null;                      // /style.css

		return link;
	}

	// Load first, push second, so a failed navigation leaves no history entry. There
	// is no synchronous "is this a real page" gate — see doc/registry-gate.md.
	async go(url){
		// The walk resolves the PATH; history keeps the whole url.
		if (await this.load(new URL(url, location.origin).pathname)){
			history.pushState({}, "", url);
		} else {
			location.assign(url);
		}
	}

	async load(url){
		const page = await this.load_segments(url);

		if (page){
			// Awaited HERE, never in activate(), which must stay synchronous for
			// document.startViewTransition(). allSettled: a broken child or a 404'd
			// stylesheet must not block navigation. doc/styles-loaded.md.
			//
			// ⚠ CHAIN LOADING FIRST, STYLES SECOND — not the other order. `page.chain()`'s
			// own `.loading` is what IMPORTS every child module still pending (a day
			// page's task cards, an ai2 RealPage's embedded page) — and importing a
			// module is what runs its own `View.stylesheet(...)` call, pushing a new
			// promise onto `View.stylesheets`. `styles_loaded()` only awaits whatever is
			// in that array AT THE MOMENT IT'S CALLED — so awaiting it BEFORE the chain
			// finishes loading missed every stylesheet a child registered only once ITS
			// import landed, and `activate()` then painted that child's preview before
			// its CSS link had loaded (flash of unstyled content, found 2026-10-03 —
			// ai/sessions/2026/10/03/list-events/flash-fix/).
			await Promise.allSettled(page.chain().map(p => p.loading));
			await this.app.styles_loaded();

			this.activate(page);
			this.path = url;   // the path showing now — `popped()` compares against it
		}

		return !!page;
	}

	// The walk IS the loader: each hop awaits page.child(name), which imports on a
	// miss — so when this returns the whole chain exists, with parent and app set.
	async load_segments(url){
		let page = this.app.root;

		for (const name of url.split("/").filter(Boolean)){
			page = await page.child(name);
			if (!page) return null;
		}

		return page;
	}

	// Only what changed: shared leading pages are never touched. doc/chain-diff.md.
	activate(page){
		const from = this.chain();                     // /a/b/c/ -> [root, a, b, c]
		const to = page.chain();                       // /a/x/   -> [root, a, x]
		const shared = this.shared_depth(from, to);    // 2 — root, a stay

		// no awaits past this point — activate() must stay synchronous
		from.slice(shared).reverse().forEach(p => p.deactivate());   // deepest first
		to.slice(shared).forEach(p => p.activate());                 // shallowest first

		this.active = page;
		this.mark();
		document.title = page.title ?? document.title;

		// ⚠ The REGION scrolls, not the page — hence `.closest(".pages")`. Removing
		// this looks safe (scrollTop clamps); it isn't. doc/scroll-reset.md.
		page.view.el.closest(".pages")?.scrollTo(0, 0);

		// Duck-typed, so it costs nothing until a site defines it. doc/navigated.md.
		this.app.navigated?.(page, from);

		// Duck-typed the SAME way, but a static on the CLASS rather than a per-app hook: `dev/Focus`
		// (imported once, for the side effect, by whichever site's app.js wants it — never by core
		// itself) sets `Router.on_navigate` so BOTH monorepo.localhost and design.localhost report
		// the owner's navigation to Servex from this one shared place, with no per-site code to repeat.
		Router.on_navigate?.(page, from);
	}

	chain(){ return this.active ? this.active.chain() : []; }

	// how many leading pages two chains have in common
	shared_depth(from, to){
		let i = 0;
		while (from[i] && from[i] === to[i]) i++;
		return i;
	}

	// ⚠ Scoped to $app, never `document`: on a cold load $app is still detached, so
	// a document query would find zero links and nothing would light up.
	root(){ return this.app.$app.el; }

	// Unmark what I marked, then mark the new chain — a page that left needs nothing
	// undone, only its classes gone. ⚠ Never a query across $app: it would also strip
	// the marks a widget wrote on a page of its own. doc/marking.md.
	mark(){
		this.marked?.forEach(view => view.rc("active-page active-ancestor"));

		// ⚠ `page.view?.`, never a bare `page.view.` (bug 5, 2026-10-03 — found live: the
		// Activity tab's own `activated()` runs the card's `redraw()`, which captures new
		// DOM synchronously OUTSIDE any render() of its own; it was throwing deep enough to
		// leave one page in the chain with no `.view` yet). That bare read used to throw
		// HERE, which is a bug in some page's own activate() — but it was corrupting EVERY
		// later click, not just that one: the throw happened inside this `.map()`, so
		// `this.marked` was never reassigned, and `this.path` (set by Router.load(), after
		// activate() returns) was never updated either — the router was stuck mid-navigation
		// until a hard reload reset both. One page's problem must never break navigation for
		// every page after it; `.filter(Boolean)` drops the page that had nothing to mark.
		this.marked = this.chain().map(page =>
			page.view?.ac(page === this.active ? "active-page" : "active-ancestor")).filter(Boolean);

		this.mark_links(this.active.url);
	}

	// ⚠ `here` is the ACTIVE PAGE'S url, not location.pathname — go() pushes history
	// only after the load succeeds. Callable bare, so links rendered late can re-run.
	mark_links(here = this.active?.url){
		if (!here) return;

		this.root().querySelectorAll("a[href]").forEach(link => {
			if (link.origin !== location.origin) return;

			// ⚠ Ask the ATTRIBUTE: an in-page anchor resolves its .pathname to the
			// page you are ON, so every href="#section" would match `here`.
			if (link.getAttribute("href")?.startsWith("#")) return;

			link.classList.toggle("active", link.pathname === here);
			link.classList.toggle("in-path",
				link.pathname !== here && link.pathname !== "/" && here.startsWith(link.pathname));
		});
	}
}

export default Router;
