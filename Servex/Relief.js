import Events from "../Server/Events.js";
import { stamp } from "./home.js";
import Alarm from "./Alarm.js";

/* RELIEF — the memory alarm and the early relief, both on commit HEADROOM: the commit limit minus the commit charge, in MB,
 * what is left before Windows starts refusing allocations (memory-zombies, 2026-11-30, the owner: "measure free commit headroom
 * in GB, not percent … at under 10 GB headroom, alert loudly and early … repeat it while the condition lasts"; it was 70% commit,
 * resources 2026-11-06). The Games.js shape: `decide()` is the whole rule, exported and pure; the class reads Processes.js's
 * snapshot once a minute.
 *
 * Under `line_mb` (SERVEX_RELIEF_HEADROOM_MB, 10 GB): the ALARM fires at once (Alarm.js: an owner_note plus the voice app's
 * updates, repeated every 10 minutes while it lasts) naming the biggest commit holders, ours and the owner's apps, and the spawn
 * queue; and run() goes at most once per 15 minutes: Lifecycle sweep, stop finished worktrees' servers, put idle agents to sleep,
 * count what the monitor reaped. It NEVER ends a process of its own accord and never touches `other`: only Lifecycle, Worktrees
 * and Agent.sleep do the closing, each by its own path. The episode ends (the alarm is cleared) once headroom is back over
 * line_mb + 1 GB. Doc: Servex/doc/processes.md, "The memory alarm and early relief". */

const STANDING = /^(assistant-|manager-|master-assistant|session-|dispatcher$)/;   // the same list as STANDING in agents/Agents.js; copied because importing that file loads the SDK
export const CLEAR_MB = 1024;   // hysteresis: the episode ends only this far above the line

/** The rule. Returns { alarm, run, clear }: alarm while under the line, run at most once per every_ms, clear once well over it. */
export function decide({ headroom_mb, last_run = 0, now = Date.now(), line_mb = 10240, every_ms = 15 * 60000 } = {}){
	if (typeof headroom_mb !== "number" || Number.isNaN(headroom_mb)) return { alarm: false, run: false, clear: false };
	const under = headroom_mb < line_mb;
	return { alarm: under, run: under && now - last_run >= every_ms, clear: headroom_mb >= line_mb + CLEAR_MB };
}

const gb = mb => (mb / 1024).toFixed(1);

export default class Relief extends Events {

	initialize(){
		this.line_mb ??= Number(process.env.SERVEX_RELIEF_HEADROOM_MB) || 10240;
		this.every ??= Number(process.env.SERVEX_RELIEF_EVERY_MS) || 60000;
		this.every_ms ??= 15 * 60000;
		this.idle_min ??= Number(process.env.SERVEX_RELIEF_IDLE_MIN) || 10;
		this.alarm ??= this.servex?.alarm ?? new Alarm({ servex: this.servex });
		this.last_run = 0;
		this.runs = [];            // the last 20 relief lines, newest last
	}

	start(){
		this.timer = setInterval(() => this.tick().catch(e => this.error = e.message), this.every);
		this.timer.unref?.();
		return this;
	}

	stop(){ clearInterval(this.timer); }

	log(entry){ return this.servex?.log?.append("processes", entry)?.catch?.(() => {}); }

	headroom_mb(){
		const p = this.servex?.procmon;
		return p?.commit_limit_mb && typeof p.commit_mb === "number" ? Math.round(p.commit_limit_mb - p.commit_mb) : null;
	}

	commit_pct(){
		const p = this.servex?.procmon;
		return p?.commit_limit_mb ? Math.round(1000 * p.commit_mb / p.commit_limit_mb) / 10 : null;
	}

	async tick(now = Date.now()){
		const headroom = this.headroom_mb();
		const d = decide({ headroom_mb: headroom, last_run: this.last_run, now, line_mb: this.line_mb, every_ms: this.every_ms });
		if (d.clear && this.alarm.clear("memory")) await this.log({ type: "relief-clear", at: stamp(), headroom_mb: headroom });
		if (d.alarm) this.warn(headroom, now);
		if (!d.run) return null;
		this.last_run = now;
		return this.run(this.commit_pct(), now, headroom);
	}

	/* The loud part: what is left, who holds the most commit (ours and the owner's apps), and what is waiting to start. */
	warn(headroom = this.headroom_mb(), now = Date.now()){
		const p = this.servex?.procmon, top = (p?.now?.commit_top ?? []).filter(t => t.commit > 0).slice(0, 6);
		const q = this.servex?.queue ?? [];
		const who = top.length ? top.map(t => `${t.name}${t.ours ? " (Servex)" : ""} ${gb(t.commit)} GB`).join(", ") : "no per-process reading yet";
		const queue = q.length ? `${q.length} agent${q.length === 1 ? "" : "s"} waiting to start: ${q.slice(0, 4).map(e => `${e.spec?.id ?? e.spec?.name ?? "?"} (${Math.round((now - (Date.parse(e.at) || now)) / 60000)} min)`).join(", ")}.` : "No agents are waiting to start.";
		const gate = this.servex?.global?.min_headroom_mb ?? 4096;
		return this.alarm.raise("memory", {
			title: `Memory: only ${gb(headroom)} GB of commit headroom left`,
			text: `${gb(p?.commit_mb ?? 0)} of ${gb(p?.commit_limit_mb ?? 0)} GB is committed. Biggest: ${who}. ${queue} New agents are held below ${gb(gate)} GB. Closing a big app helps most; Servex never closes your apps.`,
			kind: "risk", links: ["/Servex/doc/processes.md"]
		}, now);
	}

	step(step, detail){ return this.log({ type: "relief-step", at: stamp(), step, ...detail }); }

	async run(pct = this.commit_pct(), now = Date.now(), headroom = this.headroom_mb()){
		const sv = this.servex, closed = [], dormant = [];
		let freed = 0;

		try {
			const r = await sv.lifecycle.sweep();
			for (const row of r.close ?? []){ closed.push(`${row.kind}:${row.id}`); freed += row.mb ?? 0; }
			await this.step("sweep", { closed: (r.close ?? []).length, gone: (r.gone ?? []).length, kept: (r.kept ?? []).length });
		} catch (e){ await this.step("sweep", { error: e.message }); }

		try {
			const wt = sv.worktrees, items = (wt?.last?.items ?? []).filter(i => i.state === "finished");
			const n = wt && items.length ? await wt.stop_idle(items, wt.tasks()) : 0;
			if (n) closed.push(`servers:${n} worktree${n === 1 ? "" : "s"}`);
			await this.step("servers", { finished: items.length, stopped: n });
		} catch (e){ await this.step("servers", { error: e.message }); }

		try {
			for (const a of this.sleepers(now)){
				const mb = a.rss_mb ?? 0;
				if (!a.sleep("relief")) continue;
				try { sv.global?.mark_slept?.(a, this.idle_min * 60000); } catch {}
				dormant.push(a.id); freed += mb;
			}
			await this.step("dormant", { dormant });
		} catch (e){ await this.step("dormant", { error: e.message }); }

		const reaped = (sv.procmon?.reaped ?? []).filter(r => !(Date.parse(r.at) < now - this.every_ms));
		for (const r of reaped) freed += r.mb ?? 0;
		await this.step("reaped", { reaped: reaped.length });

		const entry = { type: "relief", at: stamp(), commit_pct: pct, headroom_mb: headroom, closed, dormant, reaped: reaped.length, freed_mb_estimate: Math.round(freed) };
		await this.log(entry);
		this.runs.push(entry); if (this.runs.length > 20) this.runs.shift();

		this.emit("run", entry);
		return entry;
	}

	/* Agents that may sleep now: idle past `idle_min`, not standing (front desk, voice seats, the fixer), not holding "session". */
	sleepers(now = Date.now()){
		const sv = this.servex, g = sv.global, out = [];
		for (const a of sv.agents?.live?.values?.() ?? []){
			if (a.state !== "idle" || typeof a.sleep !== "function") continue;
			if (STANDING.test(a.id ?? "") || /^fixer/.test(a.id ?? "") || a.dormant_after === "session") continue;
			if (g){
				if (g.wait_ms?.(a) === Infinity || g.has_working_child?.(a.id)) continue;
				if (now - g.last_active(a, now) < this.idle_min * 60000) continue;
			}
			out.push(a);
		}
		return out;
	}
}
