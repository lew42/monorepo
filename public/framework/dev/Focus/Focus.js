import { Router } from "../../core/Router/Router.js";

/* dev/Focus — reports the owner's navigation and selection to Servex's Focus channel (Servex/Focus.js,
 * Servex/doc/focus.md), so a cloud voice agent can answer "this mouse" with `call({tool:"focus"})`.
 * DEV ONLY, and NOTHING IS WRITTEN TO DISK by this path: a plain `fetch` to Servex's in-memory `Focus`,
 * fire-and-forget, swallowed on any error (no server, no network, production).
 *
 * Wired from ONE shared place, not per site: `core/Router/Router.js`'s `activate()` calls the static
 * hook `Router.on_navigate?.(page, from)` after every navigation — this module sets that hook on
 * import, so importing it for the side effect (as `public/app.js` does) is the only wiring a site
 * needs. Both monorepo.localhost and design.localhost get it for free: design's `public/framework` is
 * a directory junction onto the monorepo's (its own `server.js` says so), so this file IS the same
 * file there too — design's own `public/app.js` just needs the same one-line side-effect import added
 * (outside this repo; left as a follow-up, Servex/doc/focus.md).
 *
 * SELECTION: no existing "this is the selected card" convention was found across the framework
 * (ui/, ux/, library/) to piggyback on — so this is the fallback the brief allowed: any element with a
 * `data-focus-id` attribute (and optional `data-focus-label`) is reported on click, through ONE
 * delegated listener here, never one per component. */
export default class Focus {
	static ENDPOINT = "http://servex.localhost/api/focus";

	// the SAME "is this dev" check `audio/Whisper/Whisper.js` already uses — localhost, 127.0.0.1, or
	// any *.localhost (monorepo.localhost, design.localhost, a worktree's own) — never a real visitor.
	static dev(){ const h = location.hostname; return h === "localhost" || h === "127.0.0.1" || h?.endsWith(".localhost"); }

	static site(){ return location.hostname.replace(/\.localhost$/i, "") || "monorepo"; }

	static post(body){
		if (!Focus.dev()) return;
		fetch(Focus.ENDPOINT, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).catch(() => {});
	}

	// Router.on_navigate(page) — a route change. No item: a fresh page has no selection yet.
	static navigated(page){
		Focus.post({ site: Focus.site(), page: page.url ?? location.pathname, title: document.title || null });
	}

	// a click on `[data-focus-id]` — the explicit "selected this" the owner's ask (1) names
	// …or, with no `data-focus-id` (no page sets one yet; review 2026-12-07), the nearest card of ANY kind (part-card,
	// the lew42 `card`, a dashboard card): its title is the id ("SM2-06 · Classic rectangular" → "SM2-06").
	static click(e){
		const el = e.target.closest?.("[data-focus-id]") ?? e.target.closest?.('.card, [class*="card"]:not([class*="cards"])');
		if (!el) return;
		// an icon's ligature ("school") is text too: skip it
		const icons = new Set([...el.querySelectorAll('[class*="icon"], [class*="material"], i')].map(i => i.textContent.trim()));
		const title = el.dataset.focusId ? null : (el.querySelector('h1,h2,h3,h4,h5,h6,[class*="title"],[class*="name"],strong')?.textContent
			?? el.innerText?.split("\n").map(l => l.trim()).find(l => l && !icons.has(l)) ?? "").trim();
		const id = el.dataset.focusId || title.split(" · ")[0].trim();
		if (!id) return;
		Focus.post({
			site: Focus.site(), page: location.pathname,
			item: { id, label: el.dataset.focusLabel || title || el.textContent?.trim().slice(0, 80) || null }
		});
	}

	static install(){
		if (Focus.installed) return;
		Focus.installed = true;
		Router.on_navigate = Focus.navigated;
		document.addEventListener("click", Focus.click);
	}
}

// Side effect (same shape as ext/demo/app.js, ext/tabs/tabs.js): importing this file IS the install.
Focus.install();
