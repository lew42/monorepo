import fs from "fs";
import path from "path";
import { place, stamp } from "../home.js";

/* Where every agent Servex has ever registered lives, for anything OUTSIDE this
 * process to read: `GET /agents`, the `list_agents` tool, and `say.mjs state`'s
 * `MASTERMINDS` block all read this one file — none of them can see the `live`
 * Map, which resets every time Servex restarts. One JSON object keyed by id,
 * whole-file rewrite: Servex is the only writer and the file stays small.
 *
 * `dir` moves the file (and `boot.json` beside it) somewhere else — the two
 * proof scripts use a scratch dir so a test never touches the real registry. */
export default class Registry {

	constructor(...args){ this.assign(...args); }
	assign(...args){ return Object.assign(this, ...args); }

	file(name = "registry.json"){
		if (!this.dir) return place(name);
		fs.mkdirSync(this.dir, { recursive: true });
		return path.join(this.dir, name);
	}

	/* Cached after the first read: this file's own header says Servex is the only writer, so a
	 * second whole-file read before every write is a needless disk round-trip — on a busy machine,
	 * one more synchronous read of a multi-MB file stacked onto the write below (now-bad-gateway,
	 * 2026-12-07/08: registry.json reached 8.4 MB / 5073 rows, and `register()` calls `write()` on
	 * every agent state change — read-modify-write was paying for the read twice). */
	read(){
		if (this._cache) return this._cache;
		try { return this._cache = JSON.parse(fs.readFileSync(this.file(), "utf8")); }
		catch { return this._cache = {}; }
	}

	save(rows){ this._cache = rows; fs.writeFileSync(this.file(), JSON.stringify(rows, null, 2)); }

	/* Straight off the live Agent — a new field an agent starts carrying needs
	 * only a wider destructure here. Three groups:
	 *   who it is      — id, role, name, topics, page, parent, visibility
	 *   where it is    — state, session_id, last_at, and `boot` + `pid`: WHICH
	 *                    host process holds it, so a row whose host has died
	 *                    can be told apart from a live one (`sweep()`)
	 *   how to revive  — model, effort, repo + path (cwd: the old name of repo), permission_mode, allowed_tools,
	 *                    setting_sources, revivable: everything `Agents.revive()`
	 *                    needs to reopen the same session after a restart
	 * plus `forked_from` / `resumed_from` when the spawn continued another
	 * session, `context`: the tokens it holds now (Agent.result()), and `spec`: the
 * spawn spec minus the prompt, which `Agents.wake()` reopens a stopped agent with. */
	row(agent){
		const { id, role, name, topics, page, state, visibility, session_id, started_at, parent,
			model, effort, cwd, repo, path: focus, permission_mode, allowed_tools, setting_sources,
			forked_from, resumed_from, ended, context, stopped_by, stopped_at, landing_nagged, close_nagged, turns } = agent;
		const task_dir = agent.task?.dir ? path.resolve(agent.task.dir) : null;
		return { id, role, name: name ?? null, topics: topics ?? null, page: page ?? null,
			state, visibility, session_id, started_at, parent: parent ?? null, parent_session: agent.parent_session ?? null, parent_conversation: agent.parent_conversation ?? null,   // parent_conversation: the cloud chat that spawned it (Agents.conversation_of); parent_session: the parent's SESSION id at spawn (Agents.register): `parent` is a name a later tab can reuse
			last_at: stamp(), boot: agent.host?.boot ?? null, pid: process.pid,
			claude_pid: agent.claude_pid ?? null,   // the agent's own claude.exe (Agents.spawn_claude); pid is the HOST's
			revivable: agent.revivable?.() ?? false,
			model: model ?? null, effort: effort ?? null, repo: repo ?? cwd ?? null, path: focus ?? null, cwd: cwd ?? null,
			permission_mode: permission_mode ?? null, allowed_tools: allowed_tools ?? null,
			setting_sources: setting_sources ?? null,
			forked_from: forked_from ?? null, resumed_from: resumed_from ?? null,
			ended: ended ?? null, context: context ?? null,
			cost: +(Number(agent.cost) || 0).toFixed(6), turns: turns ?? 0,   // agent-cost: the row carries the running total, so GET /agents shows it
			// the revive guard (Agents.blocked): a stop on purpose, and the task it works for
			stopped_by: stopped_by ?? null, stopped_at: stopped_at ?? null, task_dir, landing_nagged: landing_nagged ?? null, close_nagged: close_nagged ?? null,
			spec: agent.recipe?.() ?? null };
	}

	write(agent){
		const rows = this.read();
		const row = this.row(agent);
		// a reopened session has no `task` spec; keep its dir — only for the SAME session (a reused id is a new agent)
		if (!row.task_dir && rows[agent.id]?.session_id && rows[agent.id].session_id === row.session_id) row.task_dir = rows[agent.id].task_dir ?? null;
		if (!row.parent_session && rows[agent.id]?.session_id === row.session_id) row.parent_session = rows[agent.id].parent_session ?? null;   // kept across a revive, like task_dir
		if (!row.parent_conversation && rows[agent.id]?.session_id === row.session_id) row.parent_conversation = rows[agent.id].parent_conversation ?? null;
		if (!row.landing_nagged && rows[agent.id]?.session_id === row.session_id) row.landing_nagged = rows[agent.id].landing_nagged ?? null;   // the once-flag survives a revive
		if (!row.close_nagged && rows[agent.id]?.session_id === row.session_id) row.close_nagged = rows[agent.id].close_nagged ?? null;   // so does the close loop's (Servex/CloseLoop.js)
		if (rows[agent.id]?.session_id === row.session_id && (rows[agent.id].cost ?? 0) > row.cost) row.cost = rows[agent.id].cost;   // never shrinks
		rows[agent.id] = row;
		this.save(rows);
		return rows[agent.id];
	}

	/* Mark rows dead without touching anything else in them. */
	bury(ids, ended){
		if (!ids.length) return [];
		const rows = this.read();
		for (const id of ids) if (rows[id]) rows[id] = { ...rows[id], state: "gone", ended };
		this.save(rows);
		return ids;
	}

	/* A row is DEAD when the process that held it is gone: its `pid` no longer
	 * exists, or it is this very process but the agent is not in `live`. Both
	 * are certain, so they are written back. A row with no `pid` (written
	 * before 2026-09-24) is left alone here — only `Agents.revive()` at Servex
	 * boot may judge those, because only Servex wrote them.
	 * `stopped` and `gone` are final and never re-judged. */
	sweep(live, boot){
		const rows = this.read();
		const dead = Object.values(rows).filter(row =>
			!["stopped", "gone", "dormant"].includes(row.state) && row.pid   // dormant: no process to lose, a message reopens it
			&& (row.pid === process.pid ? row.boot === boot && !live.has(row.id) : !alive(row.pid)));
		return this.bury(dead.map(row => row.id), "host process exited");
	}

	list(){ return Object.values(this.read()); }

	/* `boot.json` — the id of the Servex process that last booted on this
	 * registry. `revive()` reads the PREVIOUS one before writing its own, which
	 * is how it knows which rows were alive a moment ago. */
	last_boot(){
		try { return JSON.parse(fs.readFileSync(this.file("boot.json"), "utf8")); }
		catch { return null; }
	}

	mark_boot(boot){
		fs.writeFileSync(this.file("boot.json"), JSON.stringify({ boot, pid: process.pid, at: stamp() }, null, 2));
	}
}

/* Exported (fresh-eyes review, never-lose-a-wake, finding 6 — law 6, one of everything): this
 * was the third and fourth copy of the exact same `process.kill(pid, 0)` check, in Agents.js and
 * Servex.js. Both import this one now instead of keeping their own. */
export function alive(pid){
	try { process.kill(pid, 0); return true; }
	catch (e){ return e.code === "EPERM"; }
}
