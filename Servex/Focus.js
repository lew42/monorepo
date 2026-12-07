import { stamp } from "./home.js";

/* FOCUS — Servex/doc/focus.md. A LAST-VALUE channel, IN MEMORY ONLY (the owner said no files, and
 * "keep it simple" cut this back to exactly that): where the owner is right now in the browser (one
 * owner today) — the last page they navigated to, and the last item they clicked, if any. A cloud
 * voice agent that cannot poll reads it with one call, `call({tool:"focus"})`, and no cursor.
 *
 * Browser -> here: `set()`, called by the HTTP route (below), which the framework's shared page code
 * posts to on every route change and every click on a `[data-focus-id]` element
 * (public/framework/dev/Focus/Focus.js, core/Router/Router.js's `Router.on_navigate` hook). A later
 * `set()` before anyone has read the one before it just REPLACES it — coalesced, never a backlog.
 *
 * here -> agent: `get()` — the current value, always, no cursor. (An earlier draft also attached it
 * to `updates()` and to RemoteMCP's hint line, each the first time a caller had not yet seen a change;
 * cut back to this one call on 2026-12-07, "keep it simple" — the per-key cursor logic that made that
 * safe is not needed for a single `get()`.) */
export default class Focus {

	constructor(...args){ this.assign(...args); }
	assign(...args){ return Object.assign(this, ...args); }

	install(){
		this.servex.focus = this;
		this.value = null;   // {site, page, title, item, at} | null
		this.tool();
		return this;
	}

	/* Browser -> here. `site` and `page` are required (which site, which url); `title` and `item`
	 * are optional. `item` is `{id, label?}` — a click on a `[data-focus-id]` element. */
	set({ site, page, title = null, item = null } = {}){
		if (!site || typeof site !== "string") throw new Error("focus.set needs `site` (a string)");
		if (!page || typeof page !== "string") throw new Error("focus.set needs `page` (a string)");
		this.value = {
			site, page,
			title: title ? String(title) : null,
			item: item && item.id ? { id: String(item.id), label: item.label ? String(item.label) : null } : null,
			at: stamp()
		};
		return this.value;
	}

	// the current value, always — no cursor, nothing consumed
	get(){ return this.value ?? null; }

	tool(){
		this.servex.mcp.tool({
			name: "focus",
			description: "Where the owner is right now in the browser: {site, page, title, item, at} — the LAST place they navigated"
				+ " or clicked, not a history, and `null` when nothing has been reported yet (no page open, or production). No cursor —"
				+ " call it any time you want to know right now, such as when the owner says \"this\" or \"here\".",
			inputSchema: { type: "object", properties: {} },
			handler: () => JSON.stringify({ ok: true, focus: this.get() })
		});
	}

	/* THE BROWSER'S DOOR — mounted by Servex.js's routes() beside its other `cors`-guarded routes.
	 * POST {site, page, title?, item?} sets it; GET reads it (debugging, never called by an agent —
	 * agents use the `focus` tool, which is the SAME `get()` this calls). `guard()` (Servex.js) already
	 * refused every non-loopback caller before this router is reached, so `cors`'s `Access-Control-Allow-Origin: *`
	 * is safe here for the same reason it already is on `/log/:name` and `/api/item`. */
	routes(router, cors, json){
		router.options("/api/focus", cors, (req, res) => res.status(204).end());
		router.post("/api/focus", cors, json, (req, res) => {
			try { res.json({ ok: true, focus: this.set(req.body ?? {}) }); }
			catch (e){ res.status(400).json({ ok: false, error: String(e.message || e) }); }
		});
		router.get("/api/focus", cors, (req, res) => res.json({ ok: true, focus: this.get() }));
	}
}
