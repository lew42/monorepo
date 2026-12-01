/* One session and its nested tasks, read from two precomputed files: ai/index.json (every task: dir, title, state, times)
   and the day's sessions/YYYY/MM/DD/index.json (the session's cost, model, duration). Nothing is stored; completion is
   computed. A prototype for doc/views-plan.md. */
export default class SessionTree {

	static INDEX = new URL("../../../index.json", import.meta.url).pathname;
	static day_file = day => `${new URL("../../../sessions/", import.meta.url).pathname}${day}/index.json`;

	constructor(o){ Object.assign(this, o); }

	// Both files load once per page, shared by every SessionTree.
	static async files(day){
		this.cache ??= {};
		this.cache.index ??= fetch(this.INDEX).then(r => r.ok ? r.json() : { tasks: [] }).catch(() => ({ tasks: [] }));   // a generated index (gitignored): a worktree has none, and an empty answer threw
		this.cache[day] ??= fetch(this.day_file(day)).then(r => r.ok ? r.json() : { snapshots: [] }).catch(() => ({ snapshots: [] }));
		return Promise.all([this.cache.index, this.cache[day]]);
	}

	// A folder named for its session (session-e00f55c9, mastermind-x-1a2b3c4d, or the uuid) is that session on any day; a plain name (feedback-council) is reused by unrelated work.
	static SAME = /(^|-)[0-9a-f]{8}(-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})?$/;

	// `day` is "2026/10/20", `folder` the session folder name.
	static async load(day, folder){
		const [index, dayix] = await this.files(day);
		const base = `public/framework/ai/sessions/${day}/${folder}`;
		// A session resumed days later could get a second folder of the same name under the later day (DatedFiles.session_dir looked back
		// only 4 days until 2026-10-24): its tasks are this session's too, filed under "<day>/" so two days' folders never share a rel.
		const bases = [base, ...(this.SAME.test(folder) ? [...new Set(index.tasks.map(t => /^public\/framework\/ai\/sessions\/\d{4}\/\d\d\/\d\d\/[^/]+/.exec(t.dir)?.[0]))].filter(b => b && b !== base && b.endsWith("/" + folder)).sort() : [])];
		const home = dir => bases.find(b => dir === b || dir.startsWith(b + "/"));
		const rows = index.tasks.filter(t => home(t.dir));
		const snap = dayix.snapshots.find(s => s.folder === folder) ?? null;
		const own = rows.find(r => r.dir === base), owns = rows.filter(r => bases.includes(r.dir));
		const latest = [snap?.last_activity ?? own?.last, ...owns.map(r => r.last)].filter(Boolean).sort((a, b) => Date.parse(a) - Date.parse(b)).at(-1);
		const root = new SessionTree.Node({ rel: "", title: snap?.title ?? own?.title ?? folder, state: own?.state ?? snap?.state ?? "unknown", url: `/framework/ai/sessions/${day}/${folder}/`, started: snap?.first_at ?? own?.started, ended: latest, session: true, folders: bases.map(b => "/" + b.slice("public/".length) + "/") });
		const nodes = new Map([["", root]]);
		rows.filter(r => !owns.includes(r)).sort((a, b) => a.dir.length - b.dir.length || String(a.started).localeCompare(String(b.started))).forEach(r => {
			const b = home(r.dir), rel = (b === base ? "" : b.slice("public/framework/ai/sessions/".length, -folder.length)) + r.dir.slice(b.length + 1);
			const kid = r.session && r.session !== snap?.id ? dayix.snapshots.find(x => x.id === r.session) : null;   // the agent session that did this task
			const node = new SessionTree.Node({ rel, title: r.title, state: r.state, url: r.url, started: r.started, ended: r.landed_at ?? r.last, landed: !!r.landed_at, line: r.line, agent: r.agent, session: r.session ?? null, snap: kid, usd: kid?.usd ?? null, model: kid?.model ?? null });
			let up = rel; do { up = up.includes("/") ? up.slice(0, up.lastIndexOf("/")) : ""; } while (!nodes.has(up));   // the nearest folder above that is itself a task
			nodes.get(up).kids.push(node); node.parent = nodes.get(up);
			nodes.set(rel, node);
		});
		return new SessionTree({ day, folder, root, snap, nodes });
	}

	// The essentials row: duration, total cost (children included), model. A record-only session has no snapshot yet.
	facts(){
		const s = this.snap;
		if (!s) return [["cost", "no row in the day index yet"], ["duration", SessionTree.dur(this.root.ms())]];
		const kids = this.root.all().filter(n => n.usd != null), usd = (s.usd ?? 0) + kids.reduce((t, n) => t + n.usd, 0);
		return [["duration", SessionTree.dur(s.wall_ms)], ["cost", "$" + usd.toFixed(2) + (kids.length ? ` (${kids.length} agent sessions included)` : "")], ["model", s.model ?? "—"]];
	}

	// The summary bullets: computed from the record (each top-level task landed), never typed.
	bullets(){ let n = this.root; while (n.kids.length === 1) n = n.kids[0]; return n.kids.map(k => k.title); }   // skip a lone wrapping project

	static dur(ms){
		if (!ms || ms < 0) return "—";
		const m = Math.round(ms / 60000);
		return m < 60 ? m + " min" : Math.floor(m / 60) + " h " + (m % 60) + " min";
	}
}

// One task (or the session itself). A project is any node with children.
SessionTree.Node = class Node {
	constructor(o){ Object.assign(this, { kids: [] }, o); }
	get done(){ return this.state === "complete"; }
	get project(){ return this.kids.length > 0; }
	// 0..1: a leaf is 0 or 1; a parent is the mean of its children (Project.completed's rule).
	get completion(){ return this.kids.length ? this.kids.reduce((s, k) => s + k.completion, 0) / this.kids.length : (this.done ? 1 : 0); }
	ms(){ const a = Date.parse(this.started), b = Date.parse(this.ended); return a && b ? b - a : 0; }
	all(){ return [this, ...this.kids.flatMap(k => k.all())]; }
	depth(){ return this.parent ? this.parent.depth() + 1 : 0; }
};
