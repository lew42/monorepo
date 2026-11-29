/* Usage.js — keeps the usage bars fresh, so no agent has to.
 * Every 15 minutes (never more often: the endpoint answers 429) it runs
 * `python ~/.claude/bin/claude-usage.py --json`, hidden, writes the answer to
 * public/framework/ai/usage.json and appends one line to usage.jsonl — the same
 * shape the check-claude-usage skill wrote by hand. At boot it runs at once only
 * if usage.json is already older than the interval, so a restart loop cannot hammer
 * the endpoint. `SERVEX_NO_USAGE=1` boots without it. */
import fs from "fs";
import os from "os";
import path from "path";
import { execFile } from "child_process";
import { fileURLToPath } from "url";
import { usage_pace, report_line } from "../Server/UsagePace.mjs";

const EVERY_MS = 15 * 60 * 1000;

const stamp = () => {
	const d = new Date(), o = -d.getTimezoneOffset(), p = n => String(Math.floor(Math.abs(n))).padStart(2, "0");
	return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}${o < 0 ? "-" : "+"}${p(o / 60)}:${p(o % 60)}`;
};

export default class Usage {
	constructor({ repo, every = EVERY_MS } = {}){
		this.dir = path.join(repo, "public/framework/ai");
		this.every = every;
		this.script = path.join(os.homedir(), ".claude/bin/claude-usage.py");
	}

	start(){
		let age = Infinity;
		try { age = Date.now() - fs.statSync(path.join(this.dir, "usage.json")).mtimeMs; } catch {}
		this.first = setTimeout(() => this.tick(), Math.max(0, this.every - age));
		this.timer = setInterval(() => this.tick(), this.every);
		this.first.unref?.(); this.timer.unref?.();
		return this;
	}

	stop(){ clearTimeout(this.first); clearInterval(this.timer); }

	/* Opus when the week is over 60% gone and weekly use is under the elapsed share (usage to spare); else Sonnet. `fast` is always Sonnet. */
	static pick(role, repo = path.join(path.dirname(fileURLToPath(import.meta.url)), "..")){
		const SONNET = "claude-sonnet-5-5", OPUS = "claude-opus-5-5", WEEK = 7 * 24 * 3600 * 1000;
		if (role === "fast") return SONNET;
		try {
			const j = JSON.parse(fs.readFileSync(path.join(repo, "public/framework/ai/usage.json"), "utf8"));
			const week = (j.utilization?.limits ?? []).find(l => l.kind === "weekly_all");
			const used = week?.percent ?? j.utilization?.seven_day?.utilization;
			const resets = Date.parse(week?.resets_at ?? j.utilization?.seven_day?.resets_at ?? "");
			const elapsed = 100 * (1 - (resets - Date.now()) / WEEK);
			return SONNET; /* 2026-10-07: Sonnet only until the owner lifts it */
		} catch { return SONNET; }
	}

	/* True while weekly use is above the share of the week gone (the repo's pacing rule, used% <= elapsed%). Unreadable usage counts as NOT over, so the voice seat stays on Opus when the file is missing. */
	static over_pace(repo = path.join(path.dirname(fileURLToPath(import.meta.url)), "..")){
		try { return usage_pace(Usage.read(repo)).week.over; } catch { return false; }
	}

	/* What the check_usage tool answers: the same numbers as `node Server/usage-now.mjs`, read from usage.json (Usage.js keeps it fresh). */
	static status(repo = path.join(path.dirname(fileURLToPath(import.meta.url)), "..")){
		const file = path.join(repo, "public/framework/ai/usage.json");
		try {
			const { week, session } = usage_pace(Usage.read(repo));
			if (!Number.isFinite(week.used) || !Number.isFinite(week.gone)) return { ok: false, why: "usage.json has no weekly figure yet" };
			return {
				ok: true, verdict: `${report_line(week)}${session ? ` · 5h session ${session.used}% used, ${session.gone.toFixed(0)}% of it gone (${session.pace}% of pace)` : ""}`,
				week, session, over_pace: week.over,
				age_minutes: Math.max(0, Math.round((Date.now() - fs.statSync(file).mtimeMs) / 60000))
			};
		} catch (e) { return { ok: false, why: `usage.json unreadable: ${e.message}` }; }
	}

	static read(repo){ return JSON.parse(fs.readFileSync(path.join(repo, "public/framework/ai/usage.json"), "utf8")); }

	/* What check_usage answers: status() of a reading at most `max_age_min` old. An older one is refreshed live first (python script;
	 * if that fails, one `claude -p` to renew the login, then the script again). When the refresh fails the OLD reading is returned
	 * with the age and the reason in the verdict, so a stale number is never passed off as current. One refresh at a time. */
	static async fresh(repo = path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), max_age_min = 15){
		const file = path.join(repo, "public/framework/ai/usage.json");
		const age = () => { try { return (Date.now() - fs.statSync(file).mtimeMs) / 60000; } catch { return Infinity; } };
		let failed = null;
		if (age() > max_age_min) {
			Usage.refreshing ??= Usage.refresh(repo).finally(() => { Usage.refreshing = null; });
			failed = await Usage.refreshing;
		}
		const s = Usage.status(repo);
		if (failed && s.ok) {
			s.refresh_failed = failed;
			s.verdict = `⚠ STALE ${s.age_minutes} min old, live refresh failed (${failed}); if the login expired, log in to Claude Code. ${s.verdict}`;
		}
		return s;
	}

	/* Resolves null on success, else a one-line reason. */
	static async refresh(repo){
		const script = path.join(os.homedir(), ".claude/bin/claude-usage.py");
		const run = (cmd, args, timeout) => new Promise(done => {
			const p = execFile(cmd, args, { windowsHide: true, timeout, maxBuffer: 4 << 20 }, (err, out, errout) => done({ err, out, errout }));
			p.stdin?.end();
		});
		const attempt = async () => {
			const { err, out, errout } = await run("python", [script, "--json"], 20000);
			if (err) return String(errout || err.message).trim().slice(0, 200);
			let j; try { j = JSON.parse(out); } catch { return "claude-usage.py did not answer JSON"; }
			if (j?.source !== "api") return String(j?.warning || `reading source is ${j?.source}, not api`).slice(0, 200);
			Usage.write(path.join(repo, "public/framework/ai"), j);
			return null;
		};
		let why = await attempt();
		if (!why) return null;
		await run("claude", ["-p", "Reply with ok."], 40000);
		return (await attempt()) ?? null;
	}

	/* usage.json + one usage.jsonl line; shared by the 15-minute tick and fresh(). */
	static write(dir, j){
		const limits = j?.utilization?.limits ?? [];
		const pct = kind => limits.find(l => l.kind === kind)?.percent ?? null;
		fs.writeFileSync(path.join(dir, "usage.json"), JSON.stringify(j, null, 2));
		fs.appendFileSync(path.join(dir, "usage.jsonl"), JSON.stringify({ log: {
			at: stamp(), session: pct("session"), weekly_all: pct("weekly_all"), weekly_scoped: pct("weekly_scoped"),
			resets_at: limits.find(l => l.kind === "session")?.resets_at ?? null
		} }) + "\n");
	}

	tick(){
		if (this.busy) return;
		this.busy = true;
		execFile("python", [this.script, "--json"], { windowsHide: true, timeout: 60000, maxBuffer: 4 << 20 }, (err, out) => {
			this.busy = false;
			if (err) { this.error = String(err.message).slice(0, 200); return; }
			let j; try { j = JSON.parse(out); } catch { this.error = "not JSON"; return; }
			try { Usage.write(this.dir, j); this.error = null; this.last = stamp(); }
			catch (e) { this.error = String(e.message).slice(0, 200); }
		});
	}
}
