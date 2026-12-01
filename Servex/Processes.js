import os from "os";
import fs from "fs";
import path from "path";
import { spawn, execFile } from "child_process";
import Events from "../Server/Events.js";
import { stamp, place } from "./home.js";
import SpawnLog from "./SpawnLog.js";
import Lineage from "./Lineage.js";

/* THE PROCESS MONITOR — every process on the machine, which of them are OURS,
 * and which task each of ours works for (process-monitor, 2026-09-30).
 *
 * The owner, 2026-09-30: "wherever we're listing currently running tasks, it
 * should be based on the claude.exe … we definitely want a summary of all of our
 * spawned memory … how much of that is associated with each task."
 *
 * Every 10 s ONE long-lived hidden PowerShell prints one line: every process's
 * pid, parent pid, name, working set, CPU seconds and start time, and the
 * command line of each process it has not printed before. Node turns CPU
 * seconds into CPU % (of the whole machine, as Task Manager shows it) and sorts
 * every process into a GROUP:
 *
 *   task <key>       an agent's claude.exe and everything under it, for the task
 *                    that agent (or its nearest ancestor agent) works for.
 *                    The PID comes from Agents.spawn_claude; the session id on
 *                    the command line is the fallback.
 *   front desk      the assistants, managers and sessions (agents/Agents.js STANDING)
 *   servex          Servex itself, its supervisor, and its other children
 *   session <pid>   a Claude Code session Servex did not start (a VS Code tab),
 *                   and everything under it
 *   dev servers     the detached servers Servex started (procs/*.json, gate.mjs) and a
 *                   parent-gone node of ours running the main site's run.js, a
 *                   worktree's server.js, or the gate — a REAL server, counted once
 *   tunnel          a parent-gone Tunnel.mjs or cloudflared (ext/remote's tunnel)
 *   whisper         a parent-gone whisper-server (ux/Dictate's local engine)
 *   browsers        a parent-gone Playwright chromium (ms-playwright cache, or a
 *                   Playwright --user-data-dir)
 *   leftover shells a parent-gone cmd/bash/powershell/conhost that is not a waiter
 *                   and wraps none of the above (ask: "count only real servers",
 *                   2026-11-09 — these used to inflate "dev servers")
 *   other of ours   anything else of ours whose parent is gone
 *   orphans         a leftover of ours: a waiter (bash, tail, grep, find, rg, du,
 *                   xargs, ls, sleep …) whose parent is gone and whose command line
 *                   points at this repo, Claude's own dirs, or Git for Windows' own
 *                   bin. Reaped once idle past `reap_after_ms` (10 min), OR, for a
 *                   search kind (grep/egrep/fgrep/find/rg/du/xargs/ls, or a `git
 *                   grep`/`git log -S` invocation), once it has averaged at least
 *                   `burn_core_pct` of one core over `burn_window_ms` — a runaway
 *                   recursive search left spinning a fan after its shell is gone
 *                   (runaway-search, 2026-11-09). Never node, never an app.
 *   (everything else is "other": the owner's apps, never touched)
 *
 * Kept: the latest snapshot (`this.now`), an hour of 10-second points
 * (`this.history`), and one line a minute on the `processes` log.
 *
 * The RAM squeeze (2026-10-01): a `session` group also gets `stale: true` and
 * `idle_h` once nothing in it — the claude.exe or any child shell — has used
 * CPU for `SERVEX_STALE_SESSION_H` hours (default 2); `sessions: {n, stale,
 * stale_mb, stale_h}` totals it. The snapshot also carries `idle_s` (seconds
 * since any keyboard/mouse input, GetLastInputInfo — Games.js's idle rule)
 * and the machine's commit charge, `commit_mb` / `commit_limit_mb` (RAM plus
 * whatever has spilled to the pagefile — free RAM alone can look fine while
 * that is nearly full). Games.js, started alongside this, closes a listed
 * game only when idle AND RAM is tight; see its own file for the rule. */

// Names that are ours when their parent chain leads to us.
const OUR_KINDS = /^(claude|node|bash|sh|tail|grep|egrep|fgrep|rg|du|xargs|ls|sleep|git|cmd|conhost|powershell|cat|head|sed|awk|timeout|find|python|whisper-server|npm|npx|cloudflared|chrome|chromium|pythonw|blender|ffmpeg|ffprobe)\.exe$/i;
// Leftovers that do nothing on their own: safe to end once their parent is gone.
const WAITERS = /^(bash|sh|tail|grep|egrep|fgrep|rg|du|xargs|ls|sleep|cat|head|sed|awk|timeout|find)\.exe$/i;
// A command line that points into this system: the repo, a worktree, Claude's temp dirs, shell snapshots, and Playwright's own cache.
const OUR_PATHS = /lew42|[\\/]\.claude[\\/]|[\\/]Temp[\\/]claude[\\/]|shell-snapshots|ms-playwright/i;
// Git for Windows' own tools (tail, grep, sleep …): nobody else starts these here, so one whose parent is gone is a leftover.
const GIT_TOOLS = /[\\/]Git[\\/](usr[\\/])?bin[\\/]/i;
const ours_cmd = p => OUR_PATHS.test(p.cmd) || (WAITERS.test(p.name ?? "") && GIT_TOOLS.test(p.cmd));

// A search-kind name (the "burning" rule, deliverable 1): a recursive or file-walking
// search, never node, never an app. Plain `git.exe` runs everything, so it only counts
// when the command line itself is a read-only search (`git grep`, `git log -S...`).
const SEARCH_KINDS = /^(grep|egrep|fgrep|find|rg|du|xargs|ls)\.exe$/i;
const GIT_SEARCH_CMD = /\bgit(\.exe)?\b[^|&;]*\b(grep\b|log\b[^|&;]*-S\b)/i;
const is_search = p => SEARCH_KINDS.test(p.name ?? "") || (/^git\.exe$/i.test(p.name ?? "") && GIT_SEARCH_CMD.test(p.cmd ?? ""));
const SESSION = /--(?:resume|session-id)[= ]"?([0-9a-f-]{36})/i;

// A real server: a node.exe running the main site's run.js, a worktree's own server.js, or the port-80 gate.
const SERVER_FILE = /[\\/]Server[\\/]run\.js\b|\bserver\.js\b|\bgate\.mjs\b/i;
const TUNNEL_CMD = /Tunnel\.mjs|cloudflared/i;
const WHISPER_CMD = /whisper-server/i;
const PLAYWRIGHT_CMD = /ms-playwright|--user-data-dir[= ].*playwright/i;
const SHELL_NAME = /^(cmd|bash|powershell|conhost)\.exe$/i;
// Never ended by the leftover reaper, whoever started them: the owner's own apps, a Claude session, a GUI Blender, a non-Playwright
// Chrome, and the servers and watchers Lifecycle owns (it ends those itself when their task closes).
const NEVER_REAP = p => /^(claude|code|figma|notion|explorer|msedge|firefox|slack|discord|whisper-server)\.exe$/i.test(p.name ?? "")
	|| (/^(chrome|chromium)\.exe$/i.test(p.name ?? "") && !PLAYWRIGHT_CMD.test(p.cmd ?? ""))
	|| (/^blender\.exe$/i.test(p.name ?? "") && !/\s(-b|--background)\b/.test(p.cmd ?? ""))
	|| /Servex[\\/]+(index|sustain)|[\\/]Server[\\/]run\.js\b|\bserver\.js\b|gate\.mjs|Tunnel\.mjs|health(-supervisor)?\.mjs|browser-watchdog/i.test(p.cmd ?? "");

/* A parent-gone process that is not a waiter: what kind it really is, by looking at
 * its whole subtree (members), not just its own name — a shell that only wraps a
 * real server still counts as that server (ask: "count only real servers"). */
function classify_leftover(members){
	if (members.some(m => /node\.exe$/i.test(m.name ?? "") && SERVER_FILE.test(m.cmd ?? "")))
		return { key: "dev servers", kind: "servers", label: "Dev servers" };
	if (members.some(m => TUNNEL_CMD.test(m.cmd ?? "")))
		return { key: "tunnel", kind: "tunnel", label: "Tunnel" };
	if (members.some(m => WHISPER_CMD.test(m.cmd ?? "")))
		return { key: "whisper", kind: "whisper", label: "Whisper" };
	if (members.some(m => /^(chrome|chromium)\.exe$/i.test(m.name ?? "") && PLAYWRIGHT_CMD.test(m.cmd ?? "")))
		return { key: "browsers", kind: "browsers", label: "Browsers (Playwright)" };
	if (members.some(m => SHELL_NAME.test(m.name ?? "")))
		return { key: "leftover shells", kind: "shells", label: "Leftover shells" };
	return { key: "other of ours", kind: "other-ours", label: "Other of ours" };
}

export default class Processes extends Events {

	initialize(){
		this.every ??= Number(process.env.SERVEX_PROCESSES_EVERY_MS) || 10000;
		this.keep ??= 360;                                   // one hour at 10 s
		this.reap_after_ms ??= Number(process.env.SERVEX_REAP_ORPHANS_MS) || 10 * 60000;
		this.burn_core_pct ??= Number(process.env.SERVEX_BURN_CORE_PCT) || 25;     // % of ONE core, averaged
		this.burn_window_ms ??= Number(process.env.SERVEX_BURN_WINDOW_MS) || 2 * 60000;
		this.burn_samples = Math.max(1, Math.round(this.burn_window_ms / this.every));
		this.reaping ??= process.env.SERVEX_REAP_ORPHANS !== "0";
		this.stale_h ??= Number(process.env.SERVEX_STALE_SESSION_H) || 2;
		this.procs = new Map();        // pid -> { pid, ppid, name, mb, cpu_s, born, cmd, cpu, idle_since }
		this.history = [];
		this.now = null;
		this.reaped = [];              // the last 50 reaps, newest last
		this.cores = os.cpus().length || 1;
		this.children = {};
		this.idle_s = null;             // seconds since any keyboard/mouse input (GetLastInputInfo), for Games.js and Relief.js's owner note
		this.commit_mb = null;          // the machine's commit charge (Win32_OperatingSystem: Total - Free virtual memory)
		this.commit_limit_mb = null;
		this.spin_ms ??= Number(process.env.SERVEX_SPIN_MS) || 5 * 60000;          // an idle agent must burn a core this long
		this.spin_core_pct ??= Number(process.env.SERVEX_SPIN_CORE_PCT) || 50;
		this.spin = new Map();         // agent id -> { pid, since }: idle and over spin_core_pct of a core, since then
		this.lineage = new Lineage();  // Lineage.js: start and end lines for processes SpawnLog cannot see (SERVEX_LINEAGE=0 turns it off)
		this.lineage_on ??= process.env.SERVEX_LINEAGE !== "0";
		/* THE LEFTOVER REAPER (memory-zombies, 2026-11-30): a parent-gone tree of ours that is not a server (node, python, blender -b,
		 * ffmpeg …) is ended with its whole tree once it has used no CPU for leftover_idle_ms, or once the agent that started it has
		 * stopped and it has been parent-gone for ownerless_ms. SERVEX_REAP_LEFTOVERS=0 only logs. Doc: doc/processes.md, "Leftovers". */
		this.leftover_idle_ms ??= Number(process.env.SERVEX_REAP_LEFTOVER_IDLE_MS) || 30 * 60000;
		this.ownerless_ms ??= Number(process.env.SERVEX_REAP_OWNERLESS_MS) || 15 * 60000;
		this.reaping_leftovers ??= process.env.SERVEX_REAP_LEFTOVERS !== "0";
		this.leftovers = [];           // this tick's parent-gone trees of ours that are not servers: { pid, key, members }
		this.parentless = new Map();   // pid -> { born, since }: when each leftover root was first seen without a parent
		this.flagged = new Set();      // "pid@born" already logged as "would reap" (SERVEX_REAP_LEFTOVERS=0)
	}

	start(){
		this.loop();
		this.writer = setInterval(() => this.write(), 60000);
		this.writer.unref();
		return this;
	}

	stop(){
		this.stopped = true;
		clearInterval(this.writer);
		for (const child of Object.values(this.children)) try { child.kill(); } catch {}
	}

	log(entry){ return this.servex?.log?.append("processes", entry).catch(() => {}); }

	/* ── the loop ─────────────────────────────────────────────────────── */

	loop(){
		if (this.stopped) return;
		const script = PS.replace("__PARENT__", String(process.pid)).replace("__EVERY__", String(this.every / 1000));
		const child = spawn("powershell.exe", ["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass",
			"-EncodedCommand", Buffer.from(script, "utf16le").toString("base64")], { windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
		this.children.ps = child;
		lines(child.stdout, line => { try { this.take(JSON.parse(line)); } catch (e) { this.error = e.message; } });
		child.stderr.on("data", () => {});
		child.on("error", e => this.log({ type: "monitor", msg: `process loop failed to start: ${e.message}` }));
		child.on("exit", code => {
			if (this.stopped) return;
			this.log({ type: "monitor", msg: `process loop exited (${code}); restarting in 10 s` });
			setTimeout(() => this.loop(), 10000).unref();
		});
	}

	/* One line from the loop: rows of [pid, ppid, name, mb, cpu_s, born, cmd?].
	 * `idle_s` (GetLastInputInfo) feeds Games.js's idle rule and holds Relief.js's owner note; `commit_mb` /
	 * `commit_limit_mb` (Win32_OperatingSystem's virtual memory) are the
	 * pagefile-backed charge, which shows pressure free RAM alone hides. */
	take({ rows = [], self, msys, idle_s, commit_mb, commit_limit_mb, pc = [] }){
		this.msys(msys);
		if (typeof idle_s === "number") this.idle_s = idle_s;
		if (typeof commit_mb === "number") this.commit_mb = commit_mb;
		if (typeof commit_limit_mb === "number") this.commit_limit_mb = commit_limit_mb;
		const at = Date.now(), dt = this.last_at ? (at - this.last_at) / 1000 : 0;
		this.last_at = at;
		const next = new Map();
		for (const [pid, ppid, name, mb, cpu_s, born, cmd] of rows){
			const prev = this.procs.get(pid);
			const same = prev && prev.born === born;
			const cpu = same && dt > 0 ? Math.max(0, round(100 * (cpu_s - prev.cpu_s) / dt / this.cores, 1)) : 0;
			const busy = !same || cpu_s - prev.cpu_s > 0.05;
			const cpu_hist = (same ? [...(prev.cpu_hist ?? []), cpu] : [cpu]).slice(-this.burn_samples);
			next.set(pid, { pid, ppid, name, mb, cpu_s, born, cpu,
				cmd: cmd ?? (same ? prev.cmd : null) ?? "",
				idle_since: busy ? at : prev.idle_since,
				cpu_hist });
		}
		for (const [pid, c] of pc ?? []){ const p = next.get(pid); if (p) p.commit = c; }   // private commit (PrivatePageCount), only listed over 20 MB
		this.procs = next;
		this.cost = typeof self === "number" ? self : null;
		this.now = this.sort(at);
		this.history.push(this.point(this.now));
		if (this.history.length > this.keep) this.history.splice(0, this.history.length - this.keep);
		if (this.reaping) this.reap();
		try { this.watch_spin(at); } catch (e) { this.error = e.message; }
		try { this.trace(at); } catch (e) { this.error = e.message; }
		this.emit("tick", this.now);
	}

	/* GIT BASH'S OWN PARENTS. A Git Bash tool starts by `exec`, so Windows names a
	 * parent that has already exited even while the pipeline is alive and read
	 * (a `tail -f | grep` under a live Claude session looks parentless). Git's
	 * own `ps -e` keeps the true tree: PID, PPID and the Windows pid of each.
	 * `this.real` maps a Windows pid to its true parent's Windows pid, or 0 when
	 * that parent is gone. A process at the top of Git Bash's tree (PPID 1)
	 * keeps its Windows parent. */
	msys(rows){
		if (!Array.isArray(rows) || !rows.length) return;
		const winpid = new Map(rows.map(([pid, , win]) => [pid, win]));
		this.real = new Map();
		for (const [, ppid, win] of rows) if (ppid !== 1) this.real.set(win, winpid.get(ppid) ?? 0);
	}

	/* The live parent of a process, or null. */
	up(p){
		if (this.real?.has(p.pid)){ const w = this.real.get(p.pid); return w ? this.procs.get(w) ?? null : null; }
		const q = this.procs.get(p.ppid); return q && (!q.born || !p.born || q.born <= p.born) ? q : null;
	}

	/* Start and end lines for the processes under an agent's claude.exe (or Servex) that SpawnLog did not start: Lineage.js diffs this sample
	 * against the last. The same Map this tick already built; no second query. */
	trace(at){
		if (!this.lineage_on || !this.servex) return;
		const host = this.servex.agents, owners = new Map();
		for (const a of this.agents()) if (a.pid) owners.set(a.pid, { agent: a.id, session: host?.live?.get(a.id)?.session_id ?? null, dir: SpawnLog.dir_for(host, a.id) });
		for (const { ctx, line } of this.lineage.tick({ procs: this.procs, up: p => this.up(p), owners, self: process.pid, now: at })) SpawnLog.put(SpawnLog.targets(ctx), line);
	}

	/* ── sorting every process into a group ───────────────────────────── */

	sort(at){
		const procs = this.procs, kids = new Map(), group = new Map(), groups = new Map(), leftovers = [];
		// a parent pid only counts if that process was born before the child (Windows reuses pids)
		const parent = p => this.up(p);
		for (const p of procs.values()){ const q = parent(p); if (q) (kids.get(q.pid) ?? kids.set(q.pid, []).get(q.pid)).push(p.pid); }
		const claim = (pid, key) => {
			for (const stack = [pid]; stack.length;){
				const x = stack.pop();
				if (group.has(x)) continue;
				group.set(x, key);
				stack.push(...(kids.get(x) ?? []));
			}
		};
		const meet = (key, info) => groups.get(key) ?? groups.set(key, { key, ...info, n: 0, mb: 0, cpu: 0, pids: [] }).get(key);

		// 1. every live agent's own claude.exe, for its task
		const agents = this.agents();
		for (const a of agents){
			const pid = a.pid && procs.get(a.pid)?.name?.toLowerCase() === "claude.exe" ? a.pid : null;
			if (!pid) continue;
			meet(a.group, { kind: a.kind, label: a.label, agents: [] }).agents.push({ id: a.id, pid, state: a.state });
			claim(pid, a.group);
		}
		// 2. Servex, the node that supervises it, and its other children
		meet("servex", { kind: "servex", label: "Servex" });
		for (let p = procs.get(process.pid); p && p.name?.toLowerCase() === "node.exe"; p = parent(p)) group.set(p.pid, "servex");
		group.delete(process.pid); claim(process.pid, "servex");
		// 3. Claude Code sessions Servex did not start
		for (const p of procs.values())
			if (p.name?.toLowerCase() === "claude.exe" && !group.has(p.pid) && parent(p)?.name?.toLowerCase() !== "claude.exe"){
				const key = `session ${p.pid}`;
				meet(key, { kind: "session", label: `Claude Code session (pid ${p.pid})`, parent: parent(p)?.name ?? null });
				claim(p.pid, key);
			}
		// 4. the detached servers Servex started
		// `servers` counts server TREES (one per root claimed here), `n` counts processes:
		// one server is a cmd, a conhost and two nodes, so n alone read 35 for 8 servers.
		const serve = pid => { if (group.has(pid)) return; const g = meet("dev servers", { kind: "servers", label: "Dev servers" }); g.servers = (g.servers ?? 0) + 1; claim(pid, "dev servers"); };
		for (const pid of this.detached()) if (procs.has(pid)) serve(pid);
		// 5. whatever is ours but whose parent is gone: a real server stays "dev servers",
		// everything else gets its own group by kind (classify_leftover, above) -- a
		// parent-gone cloudflared, chromium, whisper-server or bare shell is never counted
		// as a dev server just because its command line points at this repo.
		for (const p of procs.values()){
			// ours: Lineage logged it under one of our agents (whatever its command line says: `python peek.py` names no path), or its kind and path say so
			if (group.has(p.pid) || parent(p) || !(this.owner_of(p) || (OUR_KINDS.test(p.name ?? "") && ours_cmd(p)))) continue;
			const members = tree(p.pid, kids).map(x => procs.get(x)).filter(Boolean);
			const leaf = m => /^conhost.exe$/i.test(m.name ?? "") || WAITERS.test(m.name ?? "") || is_search(m);   // a console host ends with its process;
			const waiter = (WAITERS.test(p.name) || is_search(p)) && members.every(leaf);
			const info = waiter ? { key: "orphans", kind: "orphans", label: "Orphans (parent gone)" } : classify_leftover(members);
			if (info.key === "dev servers") { serve(p.pid); continue; }
			meet(info.key, { kind: info.kind, label: info.label });
			claim(p.pid, info.key);
			if (!["orphans", "tunnel", "whisper"].includes(info.key)) leftovers.push({ pid: p.pid, key: info.key, members });
		}
		this.leftovers = leftovers;
		for (const [pid, r] of this.parentless) if (procs.get(pid)?.born !== r.born) this.parentless.delete(pid);
		for (const l of leftovers) if (!this.parentless.has(l.pid)) this.parentless.set(l.pid, { born: procs.get(l.pid).born, since: at });

		const ours = { n: 0, mb: 0, cpu: 0 }, other = { n: 0, mb: 0, cpu: 0 }, names = new Map();
		for (const p of procs.values()){
			const key = group.get(p.pid);
			const g = key ? groups.get(key) ?? meet(key, { kind: "other", label: key }) : null;
			for (const t of g ? [g, ours] : [other]){ t.n++; t.mb += p.mb; t.cpu += p.cpu; t.commit = (t.commit ?? 0) + (p.commit ?? 0); }
			if (g) g.pids.push(p.pid);
			else if (p.pid){ const n = names.get(p.name) ?? names.set(p.name, { name: p.name, n: 0, mb: 0, cpu: 0 }).get(p.name); n.n++; n.mb += p.mb; n.cpu += p.cpu; n.commit = (n.commit ?? 0) + (p.commit ?? 0); }
		}
		/* Ask 3: a VS Code session is STALE once nothing in it — its claude.exe or
		 * any child shell — has used CPU for `stale_h` hours. `idle_since` per
		 * process already tracks "last seen busy"; the group's own last-busy time
		 * is the LATEST of its members' (one still-busy shell keeps the whole
		 * session fresh), so staleness is never claimed while anything under it
		 * is doing something. */
		const sessions = { n: 0, stale: 0, stale_mb: 0, stale_h: this.stale_h };
		for (const g of groups.values()){
			if (g.kind !== "session" || !g.n) continue;
			sessions.n++;
			const members = g.pids.map(pid => procs.get(pid)).filter(Boolean);
			const last_busy = Math.max(0, ...members.map(p => p.idle_since ?? 0));
			g.idle_h = round((at - last_busy) / 3600000, 1);
			g.stale = g.idle_h >= this.stale_h;
			if (g.stale){ sessions.stale++; sessions.stale_mb += g.mb; }
		}
		sessions.stale_mb = Math.round(sessions.stale_mb);

		const tidy = t => ({ ...t, mb: Math.round(t.mb), cpu: round(t.cpu, 1), commit: Math.round(t.commit ?? 0) });
		const list = [...groups.values()].filter(g => g.n).map(tidy).sort((a, b) => b.mb - a.mb);
		const orphans = (groups.get("orphans")?.pids ?? []).map(pid => this.row(procs.get(pid), at));
		const free_mb = Math.round(os.freemem() / 1024 ** 2), total_mb = Math.round(os.totalmem() / 1024 ** 2);
		return {
			at: stamp(), every_s: this.every / 1000,
			total_mb, free_mb, used_mb: total_mb - free_mb,
			ours: tidy(ours), other: tidy(other),
			groups: list,
			other_top: [...names.values()].map(tidy).sort((a, b) => b.mb - a.mb).slice(0, 8),
			/* WHO HOLDS THE COMMIT (memory-zombies, 2026-11-30): working set hides a paged-out process (whisper-server held 2.6 GB of commit
			 * with a 5 MB working set), and commit is what runs out. Our groups and everyone else's apps by exe name, biggest first. */
			commit_top: [...list.map(g => ({ name: g.label ?? g.key, commit: g.commit, ours: true })),
				...[...names.values()].map(tidy).map(n => ({ name: n.name, n: n.n, commit: n.commit, ours: false }))].sort((a, b) => b.commit - a.commit).slice(0, 8),
			orphans, reaped: this.reaped.slice(-10),
			sessions,
			idle_s: this.idle_s, commit_mb: this.commit_mb, commit_limit_mb: this.commit_limit_mb,
			running: agents.map(a => ({ id: a.id, state: a.state, group: a.group, pid: a.pid && procs.has(a.pid) ? a.pid : null,
				mb: a.pid ? procs.get(a.pid)?.mb ?? null : null, lost: (a.state === "working" || a.state === "idle") && !(a.pid && procs.has(a.pid)) })),
			monitor_cost_s: this.cost
		};
	}

	row(p, at = Date.now()){
		return p && { pid: p.pid, ppid: p.ppid, name: p.name, mb: p.mb, cpu: p.cpu, born: p.born,
			idle_min: p.idle_since ? Math.round((at - p.idle_since) / 60000) : null, cmd: String(p.cmd).slice(0, 300) };
	}

	/* Every live agent: its claude.exe's pid, and the group it counts for. */
	agents(){
		const host = this.servex?.agents, live = [...(host?.live?.values() ?? [])];
		const Agent = host?.constructor?.Agent;
		const by_session = new Map();
		for (const p of this.procs.values()){ const m = SESSION.exec(p.cmd ?? ""); if (m && p.name?.toLowerCase() === "claude.exe") by_session.set(m[1], p.pid); }
		const standing = /^(assistant-|manager-|master-assistant|session-|dispatcher$)/;
		const task_of = a => {
			for (let x = a, hops = 0; x && hops < 8; x = host?.live?.get(x.parent), hops++){
				const dir = x.task?.dir ?? host?.task_dir_of?.(x.id) ?? null;
				if (dir) return task_key(dir);
			}
			return null;
		};
		return live.filter(a => a.state !== "stopped" && (!Agent || a instanceof Agent)).map(a => {
			const pid = a.claude_pid && this.procs.has(a.claude_pid) ? a.claude_pid : by_session.get(a.session_id) ?? a.claude_pid ?? null;
			if (pid && pid !== a.claude_pid && this.procs.get(pid)){ a.claude_pid = pid; }   // learned from the command line
			const task = standing.test(a.id) ? null : task_of(a);
			return { id: a.id, state: a.state, pid,
				group: standing.test(a.id) ? "front desk" : task ? `task ${task}` : `agent ${a.id}`,
				kind: standing.test(a.id) ? "desk" : task ? "task" : "agent",
				label: standing.test(a.id) ? "Front desk" : task ?? a.id };
		});
	}

	/* A SPINNING IDLE AGENT (qf-2 20:17, qf-1 15:43, 2026-11-06): a claude.exe whose agent is `idle` but that uses over half a core for
	 * five minutes straight is stuck (it spun at 105% in a folder that had been emptied under it). Put it to sleep the agent's own way, so
	 * the next message wakes it; SERVEX_SPIN_DORMANT=0 only logs. Only Servex Agents are listed by agents(), so the owner's tabs are never
	 * touched, and a `working` agent never counts. Doc: doc/processes.md "A spinning idle agent". */
	watch_spin(at = Date.now()){
		const seen = new Set(), out = [];
		for (const a of this.agents()){
			const p = a.pid && this.procs.get(a.pid);
			if (a.state !== "idle" || !p || p.cpu * this.cores <= this.spin_core_pct) continue;
			seen.add(a.id);
			const hot = this.spin.get(a.id);
			if (!hot || hot.pid !== a.pid){ this.spin.set(a.id, { pid: a.pid, since: at }); continue; }
			if (at - hot.since < this.spin_ms) continue;
			const cpu = round(p.cpu * this.cores, 0), minutes = Math.round((at - hot.since) / 60000);
			let action = "logged";
			if (process.env.SERVEX_SPIN_DORMANT !== "0"){
				const agent = this.servex?.agents?.live?.get(a.id);
				action = agent?.sleep?.("spinning") ? "dormant" : "sleep-refused";
				if (action === "dormant") this.servex?.global?.mark_slept?.(agent, 0);
			}
			hot.since = at;   // one line per spin_ms, not per tick
			const entry = { type: "spinning-idle", id: a.id, pid: a.pid, cpu, minutes, action };
			out.push(entry);
			this.log(entry);
		}
		for (const id of [...this.spin.keys()]) if (!seen.has(id)) this.spin.delete(id);
		return out;
	}

	/* The detached servers: procs/*.json (Process.js) and the port-80 gate. */
	detached(){
		const out = [];
		try { for (const f of fs.readdirSync(place("procs"))) try { out.push(JSON.parse(fs.readFileSync(path.join(place("procs"), f), "utf8")).pid); } catch {} } catch {}
		for (const p of this.procs.values()) if (/gate\.mjs/i.test(p.cmd)) out.push(p.pid);
		return out.filter(Boolean);
	}

	/* ── orphans ──────────────────────────────────────────────────────── */

	/* End an orphan two ways (runaway-search, 2026-11-09): a waiter kind (never
	 * node, never an app), its parent gone, its command line ours, and either
	 * `idle_since` past `reap_after_ms` with no CPU at all (why: "idle", as
	 * before), OR a search kind (`is_search`, above) that has averaged at least
	 * `burn_core_pct` of one core over `burn_window_ms` (why: "burning") — a
	 * recursive search still walking the tree after its shell is gone. One line
	 * on the `processes` log for each, same shape either way. */
	reap(){
		const at = Date.now();
		for (const o of this.now?.orphans ?? []){
			const p = this.procs.get(o.pid);
			if (!p || !ours_cmd(p)) continue;
			if (WAITERS.test(p.name) && p.idle_since && at - p.idle_since >= this.reap_after_ms){
				this.kill(p, "idle", { idle_min: Math.round((at - p.idle_since) / 60000) });
				continue;
			}
			const cpu_avg = this.burn_avg(p);
			if (cpu_avg !== null && cpu_avg >= this.burn_core_pct) this.kill(p, "burning", { cpu_avg });
		}
		this.reap_leftovers(at);
	}

	/* The agent (Lineage's record) that started this process, or null: { agent, session, dir }; agent is null for Servex itself. */
	owner_of(p){
		const k = this.lineage?.known?.get(p.pid);
		return k && k.born === p.born ? k.ctx : null;
	}

	/* A leftover tree (this.leftovers, from sort) is ended whole when it has used no CPU for leftover_idle_ms, or when its agent
	 * has stopped and it has been parent-gone for ownerless_ms. A busy tree whose owner is unknown or still alive is only shown. */
	reap_leftovers(at = Date.now()){
		for (const l of this.leftovers ?? []){
			const p = this.procs.get(l.pid);
			if (!p || l.members.some(NEVER_REAP)) continue;
			const ctx = this.owner_of(p) ?? l.members.map(m => this.owner_of(m)).find(Boolean) ?? null;
			const a = ctx?.agent ? this.servex?.agents?.live?.get(ctx.agent) : null;
			const owner_gone = !!ctx?.agent && (!a || a.state === "stopped");
			const idle_ms = Math.min(...l.members.map(m => m.idle_since ? at - m.idle_since : 0));
			const alone_ms = at - (this.parentless.get(l.pid)?.since ?? at);
			const why = idle_ms >= this.leftover_idle_ms ? "idle-leftover" : owner_gone && alone_ms >= this.ownerless_ms ? "owner-gone" : null;
			if (!why) continue;
			const extra = { group: l.key, owner: ctx?.agent ?? null, owner_state: a?.state ?? (ctx?.agent ? "gone" : null),
				idle_min: Math.round(idle_ms / 60000), alone_min: Math.round(alone_ms / 60000), tree: l.members.length,
				commit: Math.round(l.members.reduce((n, m) => n + (m.commit ?? 0), 0)) };
			if (!this.reaping_leftovers){
				const key = p.pid + "@" + p.born;
				if (!this.flagged.has(key)){ this.flagged.add(key); this.log({ type: "leftover", at: stamp(), why, pid: p.pid, name: p.name, ...extra, cmd: SpawnLog.redact(String(p.cmd)).slice(0, 200), action: "logged" }); }
				continue;
			}
			this.kill(p, why, extra);
			for (const m of l.members) this.procs.delete(m.pid);
		}
	}

	/* AN AGENT'S WHOLE TREE ENDS WITH IT (memory-zombies, 2026-11-30). Agent.stop() and sleep() abort the claude.exe, and Node's
	 * abort ends that one process (TerminateProcess), not what it started. Called just BEFORE the abort: the processes under
	 * `root` are listed now, from the live table; after two samples (so the table is fresh), claude.exe itself if it survived and
	 * every listed process still running (same pid, same birth time) are ended with their trees. Servers and watchers Lifecycle
	 * owns, and the owner's apps, are left alone (NEVER_REAP). One `agent-tree` line on the `processes` log when anything was ended. */
	end_agent_tree(root, { agent = null, why = "stopped", wait_ms = 2 * this.every } = {}){
		const r = root && this.procs.get(root);
		if (!r) return 0;
		const kids = new Map();
		for (const p of this.procs.values()){ const q = this.up(p); if (q) (kids.get(q.pid) ?? kids.set(q.pid, []).get(q.pid)).push(p.pid); }
		const under = tree(root, kids).filter(pid => pid !== root).map(pid => this.procs.get(pid))
			.filter(p => p && !NEVER_REAP(p) && !/^conhost\.exe$/i.test(p.name ?? "")).map(p => ({ pid: p.pid, born: p.born, name: p.name }));
		const t = setTimeout(async () => {
			const ended = [], same = q => { const now = this.procs.get(q.pid); return now && now.born === q.born; };
			if (same(r) && await this.end_tree(root)) ended.push({ pid: root, name: r.name });
			for (const q of under) if (same(q) && await this.end_tree(q.pid)) ended.push(q);
			if (ended.length) this.log({ type: "agent-tree", at: stamp(), agent, why, root, ended: ended.map(e => `${e.name} ${e.pid}`) });
		}, wait_ms);
		t.unref?.();
		return under.length;
	}

	/* End a process AND everything under it (taskkill /T): a reaped bash used to take only itself, and a python or blender it
	 * ran lived on with no parent (memory-zombies, 2026-11-30). Resolves true when it is gone. Async, so a slow or hung
	 * taskkill never stalls Servex's event loop (the heartbeat, dispatch). */
	end_tree(pid){
		if (process.platform !== "win32"){ try { process.kill(pid); return Promise.resolve(true); } catch (e) { return Promise.resolve(e.code === "ESRCH"); } }
		return new Promise(done => execFile("taskkill", ["/PID", String(pid), "/T", "/F"], { windowsHide: true, timeout: 10000 }, err => {
			if (!err) return done(true);
			try { process.kill(pid, 0); done(false); } catch { done(true); }   // taskkill fails on a pid already gone: that is success
		}));
	}

	/* The average % of ONE core over the last `burn_samples` ticks (`burn_window_ms`), or
	 * null until a full window of samples has been seen — never on a process new this tick. */
	burn_avg(p){
		if (!is_search(p)) return null;
		const hist = p.cpu_hist ?? [];
		if (hist.length < this.burn_samples) return null;
		return round(hist.reduce((a, b) => a + b, 0) / hist.length * this.cores, 1);
	}

	/* The entry is recorded at once; `ok` and the log line follow when taskkill answers. */
	kill(p, why, extra = {}){
		const entry = { type: "reaped", at: stamp(), why, pid: p.pid, name: p.name, mb: p.mb, ...extra, cmd: SpawnLog.redact(String(p.cmd)).slice(0, 200), ok: null };
		this.reaped.push(entry);
		if (this.reaped.length > 50) this.reaped.shift();
		this.procs.delete(p.pid);
		Promise.resolve(this.end_tree(p.pid)).then(ok => { entry.ok = ok; this.log(entry); });
	}

	/* ── what is kept ─────────────────────────────────────────────────── */

	point(s){
		const cpu = round(s.ours.cpu + s.other.cpu, 1);
		return { at: s.at, cpu, ours_mb: s.ours.mb, ours_cpu: s.ours.cpu, other_mb: s.other.mb, free_mb: s.free_mb,
			groups: Object.fromEntries(s.groups.map(g => [g.key, [g.mb, g.cpu]])) };
	}

	write(){
		const s = this.now;
		if (!s) return;
		this.log({ type: "minute", free_mb: s.free_mb, used_mb: s.used_mb, ours: s.ours, other: s.other,
			groups: s.groups.map(({ key, n, mb, cpu }) => ({ key, n, mb, cpu })),
			orphans: s.orphans.length, other_top: s.other_top.slice(0, 5),
			commit_mb: s.commit_mb, commit_limit_mb: s.commit_limit_mb, commit_top: (s.commit_top ?? []).slice(0, 5) });
	}

	/* What `/api/processes` and `system_health` hand out. */
	summary({ history = true } = {}){
		return { ...(this.now ?? { at: null, groups: [], orphans: [] }),
			worktrees: this.servex?.worktrees?.summary() ?? null,     // Worktrees.js: the count, and what was removed
			games_closed: this.servex?.games?.summary()?.closed ?? [],   // Games.js: every close it made or would have made
			history: history ? this.history : undefined };
	}

	/* One line for system_health and the flag message. */
	line(){
		const s = this.now;
		if (!s) return "Processes: no sample yet (the first comes 10 s after Servex starts).";
		const gb = mb => (mb / 1024).toFixed(1);
		const dev = s.groups.find(g => g.key === "dev servers");
		const top = s.groups.filter(g => g.kind === "task").slice(0, 3).map(g => `${g.label} ${gb(g.mb)} GB`).join(", ");
		return `Ours ${gb(s.ours.mb)} GB in ${s.ours.n} processes, everything else ${gb(s.other.mb)} GB, ${gb(s.free_mb)} GB free.`
			+ (dev?.servers ? ` ${dev.servers} dev server${dev.servers === 1 ? "" : "s"} (${gb(dev.mb)} GB).` : "")
			+ (top ? ` Top tasks: ${top}.` : "")
			+ (s.orphans.length ? ` ${s.orphans.length} orphaned process${s.orphans.length === 1 ? "" : "es"}.` : "")
			+ (s.sessions?.stale ? ` ${s.sessions.stale} VS Code conversation${s.sessions.stale === 1 ? "" : "s"} idle over ${this.stale_h} h (${gb(s.sessions.stale_mb)} GB): close them in VS Code.` : "")
			+ (this.servex?.worktrees ? ` ${this.servex.worktrees.line()}` : "");
	}
}

const round = (n, places = 1) => Math.round(n * 10 ** places) / 10 ** places;

/** "…/public/framework/ai/sessions/2026/09/30/2976c23c-62af-4aa8-b898-5e56e1c025f8/process-monitor" -> "2026-09-30/process-monitor" */
export function task_key(dir){
	const parts = String(dir).split(/[\\/]+/), i = parts.lastIndexOf("ai");
	const day = i >= 0 ? parts.slice(i + 1).join("/").match(/^sessions\/(\d{4})\/(\d\d)\/(\d\d)\//) : null;
	if (day) return `${day[1]}-${day[2]}-${day[3]}/${parts.at(-1)}`;
	return i >= 0 ? parts.slice(i + 1).join("/") : parts.slice(-2).join("/");
}

function tree(pid, kids){
	const out = [];
	for (const stack = [pid]; stack.length;){ const x = stack.pop(); out.push(x); stack.push(...(kids.get(x) ?? [])); }
	return out;
}

function lines(stream, each){
	let rest = "";
	stream.setEncoding("utf8");
	stream.on("data", chunk => {
		const parts = (rest + chunk).split(/\r?\n/);
		rest = parts.pop();
		for (const part of parts) if (part.trim()) each(part.trim());
	});
}

/* The loop. One CIM query per round (about 0.2 s of CPU) and Git's `ps -e`; a
 * command line crosses the pipe only the first time a process is seen. Also
 * reads, each round: `idle_s` (GetLastInputInfo — how long since any keyboard
 * or mouse input, for Games.js's idle rule) and the machine's commit charge
 * (Win32_OperatingSystem's virtual memory: `commit_mb` used, `commit_limit_mb`
 * total — the pagefile is the overflow, so this shows pressure free RAM alone
 * hides, ask 5). Exits when Servex is gone. */
const PS = String.raw`
$ErrorActionPreference = 'SilentlyContinue'
$parent = __PARENT__
$every = __EVERY__
$seen = @{}
$msysps = $null
try { $d = Split-Path (Get-Command git.exe -ErrorAction Stop).Source; for ($i = 0; $i -lt 4 -and $d -and -not $msysps; $i++) { if (Test-Path "$d/usr/bin/ps.exe") { $msysps = "$d/usr/bin/ps.exe" }; $d = Split-Path $d } } catch {}
Add-Type -Namespace Lew42 -Name Idle -MemberDefinition '
  [StructLayout(LayoutKind.Sequential)] public struct LASTINPUTINFO { public uint cbSize; public uint dwTime; }
  [DllImport("user32.dll")] public static extern bool GetLastInputInfo(ref LASTINPUTINFO plii);
  public static double IdleSeconds() {
    LASTINPUTINFO li = new LASTINPUTINFO(); li.cbSize = (uint)Marshal.SizeOf(li);
    if (!GetLastInputInfo(ref li)) return -1;
    return ((double)(uint)Environment.TickCount - li.dwTime) / 1000.0;
  }
' -Using System.Runtime.InteropServices
while ($true) {
  if (-not (Get-Process -Id $parent -ErrorAction SilentlyContinue)) { exit }
  $now = @{}
  $rows = New-Object System.Collections.Generic.List[object]
  $pc = New-Object System.Collections.Generic.List[object]
  foreach ($p in Get-CimInstance Win32_Process -Property ProcessId,ParentProcessId,Name,WorkingSetSize,PrivatePageCount,CreationDate,KernelModeTime,UserModeTime,CommandLine) {
    $born = $null; if ($p.CreationDate) { $born = [DateTimeOffset]::new($p.CreationDate).ToUnixTimeMilliseconds() }
    $key = "$($p.ProcessId)|$born"; $now[$key] = 1
    $r = @($p.ProcessId, $p.ParentProcessId, $p.Name, [math]::Round($p.WorkingSetSize / 1MB, 1), [math]::Round(($p.KernelModeTime + $p.UserModeTime) / 1e7, 2), $born)
    if (-not $seen.ContainsKey($key)) { $r += ,[string]$p.CommandLine }
    $rows.Add($r)
    if ($p.PrivatePageCount -gt 20MB) { $pc.Add(@($p.ProcessId, [math]::Round($p.PrivatePageCount / 1MB))) }
  }
  $seen = $now
  $msys = New-Object System.Collections.Generic.List[object]
  if ($msysps) { foreach ($l in (& $msysps -e 2>$null | Select-Object -Skip 1)) { $f = -split $l; if ($f.Count -ge 4) { $msys.Add(@([int]$f[0], [int]$f[1], [int]$f[3])) } } }
  $me = Get-Process -Id $PID
  $os = Get-CimInstance Win32_OperatingSystem -Property TotalVirtualMemorySize,FreeVirtualMemory
  $idle = [math]::Round([Lew42.Idle]::IdleSeconds(), 1)
  $commit_mb = [math]::Round(($os.TotalVirtualMemorySize - $os.FreeVirtualMemory) / 1024, 1)
  $commit_limit_mb = [math]::Round($os.TotalVirtualMemorySize / 1024, 1)
  [Console]::Out.WriteLine((@{ rows = $rows; msys = $msys; self = [math]::Round($me.CPU, 2); idle_s = $idle; commit_mb = $commit_mb; commit_limit_mb = $commit_limit_mb; pc = $pc } | ConvertTo-Json -Compress -Depth 3))
  [Console]::Out.Flush()
  Start-Sleep -Seconds $every
}
`;
