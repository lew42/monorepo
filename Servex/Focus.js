import { stamp } from "./home.js";

/* FOCUS — Servex/doc/focus.md. A LAST-VALUE channel, IN MEMORY ONLY (the owner said no files):
 * where the owner is right now in the browser (one owner today), so a cloud voice agent that
 * cannot poll still knows "the owner is on /system/mouse/, selected SM2-06" without the owner
 * saying so out loud.
 *
 * Browser -> here: `set()`, called by the HTTP route (below) a page's framework code posts to on
 * every route change and every click on a `[data-focus-id]` element (public/framework/dev/Focus/Focus.js).
 * A later `set()` before anyone has read the one before it just REPLACES it — a burst of navigations
 * during one page load coalesces to the one value an agent sees next, never a backlog to replay.
 *
 * here -> agent: three doors, all reading the SAME `value`:
 *   - the `focus` tool: the current value, always, no cursor (`call({tool:"focus"})`).
 *   - `since(key, {peek})`: the value, but ONLY THE FIRST TIME `key` asks after it last changed —
 *     `External.updates()` attaches it to its own result under this same rule, keyed exactly the
 *     way `updates()` already keys its own cursor (`conversation || id`), so the two never disagree
 *     about what "new" means.
 *   - `hint_line(key)`: the one line RemoteMCP's existing "N new updates" hint also carries, the
 *     first time a change has not yet been shown to that key (consumes — see hint_line itself). */
export default class Focus {

	constructor(...args){ this.assign(...args); }
	assign(...args){ return Object.assign(this, ...args); }

	install(){
		this.servex.focus = this;
		this.value = null;      // {site, page, title, item, at} | null
		this.version = 0;       // bumped on every set() — `stamp()` is second-resolution, too coarse to tell two changes apart
		this.seen = new Map();  // key ("conversation || id") -> the `version` of the value that key has already been shown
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
		this.version++;
		return this.value;
	}

	// the current value, always — no cursor, nothing consumed
	get(){ return this.value ?? null; }

	// true the first time `key` asks after the value last changed (or there has never been a value)
	changed_for(key){ return !!this.value && this.seen.get(key) !== this.version; }

	/* The value, only if `key` has not already been shown this exact one — `null` otherwise, same
	 * shape as `External.followed_lines`'s per-key cursor. `peek: true` reads without marking it seen,
	 * the same meaning `updates({peek:true})` already gives that word. */
	since(key, { peek = false } = {}){
		if (!this.changed_for(key)) return null;
		if (!peek) this.seen.set(key, this.version);
		return this.value;
	}

	/* ONE SENTENCE for RemoteMCP's "N new updates" hint, the first time `key` has not been shown this
	 * change — consumes (same reason as above: shown once, not repeated on every later tool call until
	 * the owner moves again). `null` when there is nothing new to say. */
	hint_line(key){
		const v = this.since(key);
		if (!v) return null;
		return `Owner is on ${v.page}${v.item ? ` (selected ${v.item.label ?? v.item.id})` : ""}.`;
	}

	tool(){
		this.servex.mcp.tool({
			name: "focus",
			description: "Where the owner is right now in the browser: {site, page, title, item, at} — the LAST place they navigated"
				+ " or clicked, not a history, and `null` when nothing has been reported yet (no page open, or production). The same value"
				+ " also rides along in `updates`'s own `focus` field and in the hint line after any other tool call, each the first time"
				+ " it has changed for you. Call this one when you just want to know right now, with no cursor to move.",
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
