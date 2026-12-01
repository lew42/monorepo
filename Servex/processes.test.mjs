/* The process monitor's sorting, on made-up rows (no PowerShell, no Servex):
 *   node Servex/processes.test.mjs
 * Rows are [pid, ppid, name, mb, cpu_s, born, cmd]. */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import Processes, { task_key } from "./Processes.js";
process.env.SERVEX_LINEAGE = "0";   // its made-up agents name a real task dir; the 10 s lineage sample must not write start lines there
import { decide as decide_game } from "./Games.js";

let pass = 0;
const ok = (cond, what) => { assert.ok(cond, what); pass++; };

const GIT = "C:\\Program Files\\Git\\usr\\bin\\";
const me = process.pid;
const task = { dir: "C:/Code/lew42/monorepo/public/framework/ai/sessions/2026/09/30/2976c23c-62af-4aa8-b898-5e56e1c025f8/process-monitor" };
const agents = new Map([
	["task-mastermind-x", { id: "task-mastermind-x", state: "working", claude_pid: 100, task }],
	["minion-x", { id: "minion-x", state: "idle", parent: "task-mastermind-x", session_id: "11111111-2222-3333-4444-555555555555" }],
	["assistant-fast", { id: "assistant-fast", state: "idle", claude_pid: 300 }],
	["minion-lost", { id: "minion-lost", state: "working", claude_pid: 999, task }]
]);
const p = new Processes({ reaping: false, servex: { agents: { live: agents } } });
p.detached = () => [500];

const rows = [
	[me, 1, "node.exe", 200, 1, 1000, "node Servex/index.js"],
	[100, me, "claude.exe", 300, 1, 2000, "claude.exe --output-format stream-json"],
	[101, 100, "bash.exe", 6, 0, 2100, "bash -c source /c/Users/x/.claude/shell-snapshots/s.sh"],
	[200, me, "claude.exe", 250, 1, 2000, "claude.exe --session-id 11111111-2222-3333-4444-555555555555"],
	[300, me, "claude.exe", 150, 1, 2000, "claude.exe"],
	[400, 77, "claude.exe", 180, 1, 900, "c:\\Users\\x\\.vscode\\claude.exe"],   // a VS Code session: parent 77 is gone
	[401, 400, "bash.exe", 6, 0, 950, "bash -c source shell-snapshots"],
	[402, 9999, "tail.exe", 5, 0, 960, GIT + "tail.exe -f /c/Users/x/AppData/Local/Temp/claude/out"],   // exec'd: Windows parent gone, Git's parent is 401
	[500, 88, "cmd.exe", 5, 0, 800, "cmd /c node server.js"],
	[501, 500, "node.exe", 60, 5, 810, "node server.js"],
	[600, 55, "tail.exe", 5, 0, 700, GIT + "tail.exe -F c:/Code/lew42/monorepo/page.jsonl"],   // an orphan
	[601, 56, "grep.exe", 5, 0, 700, GIT + "grep.exe --line-buffered prompt"],                 // its partner, Git's parent gone too
	[602, 57, "node.exe", 50, 0, 700, "node C:\\Code\\lew42\\worktrees\\qf-4\\Server\\run.js"], // ours, parent gone, not a waiter
	[700, 1, "chrome.exe", 400, 9, 100, "chrome.exe"],
	[701, 1, "tail.exe", 5, 0, 100, "C:\\cygwin\\bin\\tail.exe -f C:\\other.log"],             // the owner's own: never ours
	[800, 950, "cloudflared.exe", 40, 1, 700, "C:\\Code\\lew42\\monorepo\\node_modules\\.bin\\cloudflared.exe tunnel run --token x"], // parent gone: a tunnel, not a dev server
	[801, 951, "whisper-server.exe", 90, 2, 700, "C:\\Users\\x\\AppData\\Local\\lew42\\whisper\\bin\\whisper-server.exe --port 8178"], // parent gone: whisper, not a dev server
	[802, 952, "chrome.exe", 300, 4, 700, "C:\\Users\\x\\AppData\\Local\\ms-playwright\\chromium-1148\\chrome-win\\chrome.exe --headless --user-data-dir=C:\\temp\\pw"], // parent gone: a Playwright browser, not a dev server
	[803, 953, "cmd.exe", 5, 0, 700, "cmd /c echo lew42 done"]                                 // parent gone: a leftover shell, not a dev server
];
const msys = [[10, 1, 401], [11, 10, 402], [20, 18, 600], [21, 19, 601]];   // Git: 402's parent is 401; 600/601's parents are gone

p.take({ rows, msys });
const s = p.now, by = key => s.groups.find(g => g.key === key), of = pid => s.groups.find(g => g.pids.includes(pid))?.key;

ok(task_key(task.dir) === "2026-09-30/process-monitor", "task_key cuts at ai/");
ok(of(100) === "task 2026-09-30/process-monitor" && of(101) === of(100), "an agent's claude.exe and its bash count for its task");
ok(of(200) === of(100), "a minion with no task counts for its parent's, found by its session id");
ok(agents.get("minion-x").claude_pid === 200, "the pid learned from the session id is kept on the agent");
ok(of(300) === "front desk", "the front desk is its own group");
ok(of(me) === "servex", "Servex itself");
ok(of(400) === "session 400" && of(401) === "session 400", "a VS Code Claude session and its shell");
ok(of(402) === "session 400", "a Git Bash tool whose Windows parent is gone stays with its session through Git's own tree");
ok(of(500) === "dev servers" && of(501) === "dev servers", "a detached dev server and its child");
ok(of(600) === "orphans" && of(601) === "orphans", "a tail|grep whose parents are gone is an orphan");
ok(of(602) === "dev servers", "a parentless node of ours is shown, never called an orphan");
ok(by("dev servers").servers === 2 && by("dev servers").n === 3, "dev servers counts server trees (2), not processes (3)");
ok(p.line().includes(" 2 dev servers ("), "the health line says the real server count");
ok(!of(700) && !of(701), "chrome and a stranger's tail are not ours");
ok(of(800) === "tunnel", "a parent-gone cloudflared is its own group, not a dev server");
ok(of(801) === "whisper", "a parent-gone whisper-server is its own group, not a dev server");
ok(of(802) === "browsers", "a parent-gone Playwright chromium is its own group, not a dev server");
ok(of(803) === "leftover shells", "a parent-gone cmd with no real server under it is its own group, not a dev server");
ok(s.orphans.map(o => o.pid).sort().join() === "600,601", "the orphan list");
ok(by("task 2026-09-30/process-monitor").mb === 556, "a task's RAM is the sum of its processes");
ok(s.ours.mb + s.other.mb === rows.reduce((t, r) => t + r[3], 0), "ours + other = everything");
ok(s.running.find(r => r.id === "minion-lost").lost === true, "a working agent with no live process is flagged lost");
ok(s.running.find(r => r.id === "task-mastermind-x").pid === 100 && !s.running.find(r => r.id === "task-mastermind-x").lost, "a working agent with its process");

// CPU: a second sample 10 s later, 2 s more CPU on chrome
p.last_at = Date.now() - 10000;
p.take({ rows: rows.map(r => r[0] === 700 ? [...r.slice(0, 4), r[4] + 2, ...r.slice(5)] : r), msys });
ok(p.procs.get(700).cpu === Math.round(1000 * 2 / 10 / p.cores) / 10, "CPU % is of the whole machine");

// reaping: only the waiters, only after the idle time, never the node
const killed = [];
const real = process.kill;
p.end_tree = pid => { killed.push(pid); return true; };
try {
	p.reaping = true; p.reap_after_ms = 60000;
	for (const q of p.procs.values()) q.idle_since = Date.now() - 120000;
	p.reap();
} finally { process.kill = real; }
await new Promise(r => setImmediate(r));   // kill() logs and sets `ok` when end_tree answers
ok(killed.sort().join() === "600,601", "reaps the idle orphaned waiters and nothing else");
ok(p.reaped.length === 2 && p.reaped[0].ok, "each reap is recorded");

// burning: a search orphan averaging over the threshold is reaped as "burning",
// a busy one under the window is kept, a node orphan is never reaped either way.
{
	const m = new Processes({ reaping: false, servex: { agents: { live: new Map() } } });
	m.cores = 1;   // keeps "% of one core" == the normalized cpu value, for a simple fixture
	const hot = Array(m.burn_samples).fill(30);          // averaged 30% > burn_core_pct (25) for a full window
	const warming = Array(Math.ceil(m.burn_samples / 2)).fill(90);   // hot, but not yet a full window
	m.procs = new Map([
		[700, { pid: 700, ppid: 1, name: "grep.exe", mb: 5, cmd: "C:\\Code\\lew42\\monorepo\\grep.exe -rn DayPromptsRefine .", cpu_hist: hot }],
		[701, { pid: 701, ppid: 1, name: "rg.exe", mb: 5, cmd: "C:\\Code\\lew42\\monorepo\\rg.exe pattern .", cpu_hist: warming }],
		[702, { pid: 702, ppid: 1, name: "node.exe", mb: 5, cmd: "C:\\Code\\lew42\\monorepo\\node.exe x.js", cpu_hist: hot }]
	]);
	m.now = { orphans: [700, 701, 702].map(pid => ({ pid })) };
	const burned = [];
	const real2 = process.kill;
	m.end_tree = pid => { burned.push(pid); return true; };
	try { m.reap(); } finally { process.kill = real2; }
	ok(burned.join() === "700", "only the search orphan with a full hot window is reaped");
	ok(m.reaped[0].why === "burning" && m.reaped[0].cpu_avg === 30, "the reaped line says why:\"burning\" and the averaged cpu");
	ok(m.procs.has(701) && m.procs.has(702), "a short window and a node orphan are both kept");
}

ok(p.history.length === 2 && typeof p.history[1].ours_mb === "number", "an hour of points is kept");
ok(/Ours .* GB/.test(p.line()), "one line for system_health");
console.log(`processes.test: ${pass} checks pass`);

// ── worktree clean-up: what counts as log noise, and forgetting a project ──
const { noise, default: Worktrees } = await import("./Worktrees.js");
const n = (code, path) => noise({ code, path });
ok(n(" M", "public/files.jsonl") && n(" M", ".claude/skills/clarity/flags.jsonl") && n("??", "public/framework/ai/2026/09/25/x/page.jsonl"), "logs anywhere are noise");
ok(n("??", "public/framework/ai/2026-09-25/x/shot.png") && !n("??", "public/framework/ai/2026-09-30/x/plan.md"), "a new screenshot under ai/ is noise; a new plan.md is not");
ok(!n(" M", "Server/layout-check.mjs") && !n("??", "undefined/a.png") && !n(" M", "public/framework/ai2/ai2.css"), "code is never noise");
ok(!n(" D", "public/files.jsonl") && !n("R ", "a.jsonl -> b.jsonl"), "a deletion or a rename is never noise");
const sx = { projects: [{ name: "gone-wt" }, { name: "monorepo" }], processes: new Map([["gone-wt", {}]]), ports: { ports: { "gone-wt": 3150, monorepo: 3104 }, save(){ this.saved = true; } } };
new Worktrees({ servex: sx }).forget("gone-wt");
ok(sx.projects.length === 1 && !sx.processes.has("gone-wt") && !("gone-wt" in sx.ports.ports) && sx.ports.saved, "a removed worktree's project, runner and port are forgotten");

// quiet_min: logs/HEAD's mtime lies when git gc touches it without appending — the LAST LINE's own
// timestamp is what counts. A fixture under a temp dir: logs/HEAD written (so its mtime is "now")
// but its last entry is 3 days old.
{
	const os = await import("node:os");
	const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "quiet-min-"));
	const gitdir = path.join(tmp, "worktrees", "fixture-wt");
	fs.mkdirSync(path.join(gitdir, "logs"), { recursive: true });
	const threeDaysAgo = Math.round(Date.now() / 1000) - 3 * 86400;
	fs.writeFileSync(path.join(gitdir, "logs", "HEAD"),
		`0000000000000000000000000000000000000000 1111111111111111111111111111111111111111 Someone <someone@example.com> ${threeDaysAgo} -0500\tcommit: old work\n`);
	fs.writeFileSync(path.join(gitdir, "HEAD"), "1111111111111111111111111111111111111111\n");
	fs.writeFileSync(path.join(gitdir, "index"), "fake index\n");
	// HEAD and index are old too, so only logs/HEAD's (mis-set) mtime would make this look fresh
	const old = new Date(Date.now() - 3 * 86400000);
	fs.utimesSync(path.join(gitdir, "HEAD"), old, old);
	fs.utimesSync(path.join(gitdir, "index"), old, old);
	const quiet = new Worktrees({ servex: sx });
	quiet.common = tmp;
	const min = quiet.quiet_min({ name: "fixture-wt" });
	ok(min !== null && min >= 3 * 24 * 60 - 5, "logs/HEAD touched now but last entry 3 days old still counts as quiet");
	fs.rmSync(tmp, { recursive: true, force: true });
}

// ask 1 (process-monitor, the RAM squeeze): stop_idle() stops a landed task's worktree server
// through Servex's own stop path, and never touches a qf-* pool slot.
{
	const norm2 = p => path.resolve(String(p)).replace(/\\/g, "/").replace(/\/+$/, "").toLowerCase();
	const landed_path = path.resolve("C:/Code/lew42/worktrees/landed-wt");
	const sx2 = {
		commands: [],
		processes: new Map([["landed-wt", { status: "online" }], ["qf-9", { status: "online" }]]),
		command: async (name, verb) => { sx2.commands.push({ name, verb }); },
		agents: { live: new Map() },   // no live agent anywhere: nothing is "actively working there right now"
		lifecycle: { open: () => [], close: async () => {} },
		log: { append: async () => ({ ok: true }) }
	};
	const wtr = new Worktrees({ servex: sx2 });
	const tasksMap = new Map([[norm2(landed_path), { key: "x/landed", landed: true, paused: false, agent: null, worktree: landed_path }]]);
	const items = [
		{ name: "landed-wt", path: landed_path, branch: "worktree/landed-wt", state: "open", why: "its branch holds unmerged commits" },
		{ name: "qf-9", path: path.resolve("C:/Code/lew42/worktrees/qf-9"), branch: "worktree/qf-9", state: "pool", why: "the quick-fix pool recycles it" }
	];
	const stopped = await wtr.stop_idle(items, tasksMap);
	ok(stopped === 1 && sx2.commands.length === 1 && sx2.commands[0].name === "landed-wt" && sx2.commands[0].verb === "stop",
		"a landed task's worktree server is stopped, through Servex's own stop path (command(name, \"stop\"))");
	ok(!sx2.commands.some(c => c.name === "qf-9"), "a qf-* pool slot's server is never touched, taken or not");
}
console.log(`processes.test (with worktrees): ${pass} checks pass`);

// ── idle: stale VS Code sessions (ask 3), and the games rule (ask 4) ──────
{
	// a session group is STALE once every member (the claude.exe plus any
	// child shell) has used no CPU for `stale_h` hours; `idle_since` is set
	// directly here rather than waited for, since it only moves forward once
	// a process stops being busy (see `take()`'s own comment on the field).
	const p2 = new Processes({ reaping: false, stale_h: 2, servex: { agents: { live: new Map() } } });
	const rows2 = [
		[me, 1, "node.exe", 50, 0, 1000, "node x"],                                       // Servex itself, for sort()'s own bookkeeping
		[900, 77, "claude.exe", 200, 1, 500, "c:\\Users\\x\\.vscode\\claude.exe"],          // idle 3 h below: stale
		[901, 55, "claude.exe", 200, 1, 500, "c:\\Users\\x\\.vscode\\claude.exe"]           // idle 1 h below: not stale
	];
	p2.take({ rows: rows2 });
	p2.procs.get(900).idle_since = Date.now() - 3 * 3600000;
	p2.procs.get(901).idle_since = Date.now() - 1 * 3600000;
	p2.now = p2.sort(Date.now());
	const by2 = key => p2.now.groups.find(g => g.key === key);
	ok(by2("session 900")?.stale === true, "a session idle 3 h is stale");
	ok(by2("session 901")?.stale === false, "a session idle 1 h is not stale");
	ok(p2.now.sessions.n === 2 && p2.now.sessions.stale === 1, "sessions{} counts n and stale, top level");
	ok(/VS Code conversation.*idle over 2 h/.test(p2.line()), "line() gets one clause naming the stale ones");
}

// the game rule, `decide()` from Games.js — pure, no PowerShell, no Servex:
// ALL three must hold (idle past the threshold, RAM tight, a listed game
// actually running), tested at the exact edges the brief names.
{
	const running = [{ pid: 4242, name: "StarCraft.exe" }];
	const cfg = { idle_min: 30, tight_mb: 6144 };
	ok(decide_game({ idle_min: 31, free_mb: 4000, running }, cfg)?.pid === 4242, "closes when idle > 30 min AND RAM is tight AND a game runs");
	ok(decide_game({ idle_min: 29, free_mb: 4000, running }, cfg) === null, "never at idle 29 (the owner's exact edge: not yet past 30)");
	ok(decide_game({ idle_min: 31, free_mb: 8000, running }, cfg) === null, "never with 8 GB free (RAM not tight)");
	ok(decide_game({ idle_min: 31, free_mb: 4000, running: [] }, cfg) === null, "never with no listed game running");
}
// a spinning idle agent (relief, 2026-11-06): idle + over half a core for spin_ms straight -> dormant, one log line
{
	const mk = (state, extra = {}) => { const slept = []; return { id: "x", state, claude_pid: 900, slept, sleep(why){ slept.push(why); this.state = "dormant"; return true; }, ...extra }; };
	const lines = [];
	const setup = (agent, cpu_pct_of_core, { cores = 4 } = {}) => {
		const live = new Map([[agent.id, agent]]);
		const m = new Processes({ reaping: false, spin_ms: 5 * 60000, servex: { agents: { live }, global: { mark_slept(){ lines.push("mark_slept"); } }, log: { append: (_n, e) => { lines.push(e); return Promise.resolve(); } } } });
		m.cores = cores;
		m.procs = new Map([[900, { pid: 900, name: "claude.exe", cpu: cpu_pct_of_core / cores, cmd: "claude.exe" }]]);
		return m;
	};
	const T = 1_000_000;
	let a = mk("idle"), m = setup(a, 105);
	ok(m.watch_spin(T).length === 0 && m.watch_spin(T + 4 * 60000).length === 0, "idle + 105% of a core is not acted on before 5 minutes");
	const hit = m.watch_spin(T + 5 * 60000);
	ok(hit.length === 1 && hit[0].type === "spinning-idle" && hit[0].id === "x" && hit[0].pid === 900 && hit[0].cpu === 105 && hit[0].minutes === 5 && hit[0].action === "dormant", "after 5 minutes: one spinning-idle line, action dormant");
	ok(a.slept.join() === "spinning" && a.state === "dormant" && lines.includes("mark_slept"), "the agent's own sleep() ran, and the dormant tally was told");
	ok(m.watch_spin(T + 6 * 60000).length === 0, "no second line a minute later");
	a = mk("idle"); m = setup(a, 105); m.watch_spin(T);
	m.procs.get(900).cpu = 10 / 4; m.watch_spin(T + 3 * 60000);
	ok(m.watch_spin(T + 5 * 60000).length === 0 && a.slept.length === 0, "a dip below 50% restarts the clock");
	a = mk("working"); m = setup(a, 300); m.watch_spin(T);
	ok(m.watch_spin(T + 20 * 60000).length === 0 && a.slept.length === 0, "a working agent is never touched, however hot");
	a = mk("idle"); m = setup(a, 49); m.watch_spin(T);
	ok(m.watch_spin(T + 20 * 60000).length === 0, "49% of a core is not a spin");
	process.env.SERVEX_SPIN_DORMANT = "0";
	a = mk("idle"); m = setup(a, 105); m.watch_spin(T);
	const logged = m.watch_spin(T + 5 * 60000);
	delete process.env.SERVEX_SPIN_DORMANT;
	ok(logged.length === 1 && logged[0].action === "logged" && a.slept.length === 0 && a.state === "idle", "SERVEX_SPIN_DORMANT=0 only logs");
	a = mk("idle", { sleep(){ return false; } }); m = setup(a, 105); m.watch_spin(T);
	ok(m.watch_spin(T + 5 * 60000)[0].action === "sleep-refused", "an agent that refuses to sleep is logged as such");
}
console.log(`processes.test (idle: stale sessions + games): ${pass} checks pass`);

// THE LEFTOVER REAPER (memory-zombies, 2026-11-30): a parent-gone tree of ours that is not a server is ended whole,
// through end_tree (taskkill /T), when idle 30 min or when its agent has stopped and it has been alone 15 min.
{
	const T = 50 * 3600000, MIN = 60000;
	const live = new Map([["minion-done", { id: "minion-done", state: "stopped" }], ["minion-busy", { id: "minion-busy", state: "working" }]]);
	const m = new Processes({ reaping: false, servex: { agents: { live } } });
	const row = (pid, name, cmd, idle_min, born = pid) => [pid, { pid, ppid: 1, name, mb: 50, commit: 400, born, cmd, idle_since: T - idle_min * MIN }];
	m.procs = new Map([
		row(800, "python.exe", "python peek.py a.png", 1),                     // busy, its agent stopped 20 min ago: owner-gone
		row(801, "blender.exe", "blender.exe -b scene.blend --python r.py", 1), // its child
		row(810, "node.exe", "node C:/Code/lew42/monorepo/x.mjs", 31),       // idle 31 min, no known owner: idle-leftover
		row(820, "python.exe", "python render.py", 1),                          // busy, its agent still working: kept
		row(830, "ffmpeg.exe", "ffmpeg -i a.mp4 b.mp4", 1),                    // busy, no known owner: kept
		row(840, "Figma.exe", "Figma.exe", 300),                                // the owner's app: never
		row(850, "blender.exe", "blender.exe scene.blend", 300)                 // a GUI Blender: never
	]);
	m.lineage.known.set(800, { born: 800, ctx: { agent: "minion-done" } });
	m.lineage.known.set(820, { born: 820, ctx: { agent: "minion-busy" } });
	const tree = (...pids) => pids.map(pid => m.procs.get(pid));
	m.leftovers = [{ pid: 800, key: "other of ours", members: tree(800, 801) }, { pid: 810, key: "other of ours", members: tree(810) },
		{ pid: 820, key: "other of ours", members: tree(820) }, { pid: 830, key: "other of ours", members: tree(830) },
		{ pid: 840, key: "other of ours", members: tree(840) }, { pid: 850, key: "other of ours", members: tree(850) }];
	for (const l of m.leftovers) m.parentless.set(l.pid, { born: l.pid, since: T - 20 * MIN });
	const ended = []; m.end_tree = pid => { ended.push(pid); return true; };
	m.reaping_leftovers = false; m.reap_leftovers(T);
	ok(ended.length === 0 && m.flagged.size === 2, "SERVEX_REAP_LEFTOVERS=0 only logs, once per process");
	m.reaping_leftovers = true; m.reap_leftovers(T);
	ok(ended.sort().join() === "800,810", "ends the stopped agent's tree and the idle one; keeps the busy, the unowned busy, Figma and a GUI Blender");
	ok(m.reaped.find(r => r.pid === 800).why === "owner-gone" && m.reaped.find(r => r.pid === 810).why === "idle-leftover", "each says why");
	ok(m.reaped.find(r => r.pid === 800).tree === 2 && m.reaped.find(r => r.pid === 800).commit === 800, "the line says how big the tree was and its commit");
	ok(!m.procs.has(801), "the tree's members are gone from the table");
	m.parentless.set(820, { born: 820, since: T - 20 * MIN }); live.get("minion-busy").state = "dormant"; ended.length = 0; m.reap_leftovers(T);
	ok(!ended.includes(820), "a dormant agent's busy child is kept (it may wake for it)");
}
console.log(`processes.test (leftovers): ${pass} checks pass`);

// AN AGENT'S WHOLE TREE ENDS WITH IT: listed before the abort, ended if still running after a fresh sample.
{
	const m = new Processes({ reaping: false, servex: { agents: { live: new Map() } } });
	const P = (pid, ppid, name, cmd = name) => [pid, { pid, ppid, name, cmd, born: pid * 10, mb: 10 }];
	m.procs = new Map([P(900, 1, "claude.exe"), P(901, 900, "bash.exe"), P(902, 901, "python.exe", "python peek.py"), P(903, 900, "node.exe", "node C:/x/Server/run.js"),
		P(904, 900, "conhost.exe"), P(905, 900, "blender.exe", "blender.exe -b a.blend")]);
	const lines = []; m.log = e => lines.push(e);
	const ended = []; m.end_tree = pid => { ended.push(pid); return true; };
	ok(m.end_agent_tree(900, { agent: "minion-z", why: "stopped", wait_ms: 0 }) === 3, "lists bash, python and blender -b under it; never the dev server or the console host");
	m.procs.delete(900); m.procs.delete(901);                       // the abort took claude.exe and its shell
	m.procs.set(905, { ...m.procs.get(905), born: 1 });             // pid 905 now belongs to a different process: never ended
	await new Promise(r => setTimeout(r, 20));
	ok(ended.join() === "902", "only the python still running is ended (claude.exe and bash already went; a reused pid is left alone)");
	ok(lines[0]?.type === "agent-tree" && lines[0].agent === "minion-z" && lines[0].ended[0] === "python.exe 902", "one agent-tree line names what was ended");
	ok(m.end_agent_tree(12345) === 0, "an unknown pid lists nothing");
}
console.log(`processes.test (agent tree): ${pass} checks pass`);
