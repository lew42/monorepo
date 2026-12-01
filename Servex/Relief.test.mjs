/* node Servex/Relief.test.mjs — the memory alarm and early relief, on commit headroom (memory-zombies, 2026-11-30). Doc: Servex/doc/processes.md
 * Pure rule first, then runs with fake agents, lifecycle, worktrees and monitor: the order of the steps, who may sleep,
 * the alarm (at once under 10 GB, repeated every 10 minutes, cleared over 11 GB), and that nothing in `other` is ever ended. */
import assert from "node:assert/strict";
import Relief, { decide } from "./Relief.js";
import Alarm from "./Alarm.js";

let checks = 0;
const check = async (name, fn) => { await fn(); checks++; };
const MIN = 60000, NOW = 10 * 3600000, GB = 1024;

await check("decide: under 10 GB alarms and runs; at or over does neither; clear only past 11 GB", () => {
    assert.deepEqual(decide({ headroom_mb: 9.9 * GB, now: NOW }), { alarm: true, run: true, clear: false });
    assert.deepEqual(decide({ headroom_mb: 10 * GB, now: NOW }), { alarm: false, run: false, clear: false });
    assert.equal(decide({ headroom_mb: 10.9 * GB, now: NOW }).clear, false, "between 10 and 11 GB the episode stays open");
    assert.equal(decide({ headroom_mb: 11 * GB, now: NOW }).clear, true);
    assert.equal(decide({ headroom_mb: 15 * GB, now: NOW, line_mb: 20 * GB }).alarm, true, "SERVEX_RELIEF_HEADROOM_MB moves the line");
});
await check("decide: the run at most once per 15 minutes, the alarm every tick (Alarm.js throttles it)", () => {
    assert.deepEqual(decide({ headroom_mb: 5 * GB, last_run: NOW - 14 * MIN, now: NOW }), { alarm: true, run: false, clear: false });
    assert.equal(decide({ headroom_mb: 5 * GB, last_run: NOW - 15 * MIN, now: NOW }).run, true);
    assert.deepEqual(decide({ headroom_mb: null, now: NOW }), { alarm: false, run: false, clear: false }, "no reading: nothing");
});

function world(headroom_gb = 8){
    const LIMIT = 64 * GB;
    const calls = [], logged = [], notes = [];
    const agent = (id, extra = {}) => ({ id, state: "idle", rss_mb: 200, sleep(why){ calls.push(`sleep:${this.id}`); this.state = "dormant"; return true; }, ...extra });
    const agents = [
        agent("minion-old"), agent("minion-fresh"), agent("minion-working", { state: "working" }),
        agent("assistant-front"), agent("session-smart-1"), agent("fixer-1"), agent("master-held", { dormant_after: "session" }), agent("minion-child-busy")
    ];
    const idle_since = { "minion-fresh": 2 * MIN };      // everyone else has been idle for 30 minutes
    const other_proc = { kill_called: false };
    const sv = {
        procmon: {
            commit_mb: LIMIT - headroom_gb * GB, commit_limit_mb: LIMIT,
            reaped: [{ at: new Date(Date.now() - MIN).toISOString(), mb: 40 }],
            now: { commit_top: [{ name: "Figma.exe", commit: 5120, ours: false }, { name: "Agents", commit: 4096, ours: true }, { name: "chrome.exe", commit: 3072, ours: false },
                { name: "a", commit: 900 }, { name: "b", commit: 800 }, { name: "c", commit: 700 }, { name: "Spotify.exe", commit: 600 }] },
            kill(){ other_proc.kill_called = true; }
        },
        log: { append: async (name, line) => { logged.push({ name, ...line }); } },
        lifecycle: { sweep: async () => { calls.push("sweep"); return { close: [{ kind: "agent", id: "x", mb: 100 }, { kind: "server", id: "y", mb: 50 }], gone: [], kept: [{}, {}] }; } },
        worktrees: {
            last: { items: [{ name: "wt-a", state: "finished" }, { name: "wt-b", state: "open" }] },
            tasks: () => new Map(),
            stop_idle: async items => { calls.push(`servers:${items.map(i => i.name)}`); return items.length; }
        },
        global: {
            wait_ms: a => (a.dormant_after === "session" || /^session-/.test(a.id) ? Infinity : 600000),
            has_working_child: id => id === "minion-child-busy",
            last_active: a => Date.now() - (idle_since[a.id] ?? 30 * MIN),
            mark_slept: a => calls.push(`marked:${a.id}`)
        },
        agents: { live: new Map(agents.map(a => [a.id, a])) },
        cards: { owner_note: n => { notes.push(n); return Promise.resolve(); } },
        queue: [{ spec: { id: "minion-x" }, at: new Date(NOW - 3 * MIN).toISOString(), reason: "r" }]
    };
    sv.alarm = new Alarm({ servex: sv, to: "" });
    return { sv, calls, logged, notes, other_proc, agents };
}

await check("a run goes sweep, then servers, then sleeping, then the reaped count; sleeps only who may", async () => {
    const w = world(8);
    const relief = new Relief({ servex: w.sv });
    const entry = await relief.tick(Date.now());
    assert.ok(entry, "it ran");
    const order = w.calls.filter(c => !c.startsWith("marked"));
    assert.deepEqual(order[0], "sweep");
    assert.deepEqual(order[1], "servers:wt-a", "only the finished worktree is offered");
    assert.deepEqual(order.slice(2), ["sleep:minion-old"], "fresh, working, front desk, voice, fixer, session-holder and busy-parent all stay");
    assert.deepEqual(w.logged.filter(l => l.type === "relief-step").map(l => l.step), ["sweep", "servers", "dormant", "reaped"]);
    const line = w.logged.find(l => l.type === "relief");
    assert.equal(line.name, "processes");
    assert.equal(line.commit_pct, 87.5);
    assert.equal(line.headroom_mb, 8 * GB);
    assert.deepEqual(line.dormant, ["minion-old"]);
    assert.deepEqual(line.closed, ["agent:x", "server:y", "servers:1 worktree"]);
    assert.equal(line.reaped, 1);
    assert.equal(line.freed_mb_estimate, 100 + 50 + 200 + 40);
});

await check("under 10 GB: the alarm posts at once, naming what is left, the biggest holders and the queue", async () => {
    const w = world(8);
    await new Relief({ servex: w.sv }).tick(NOW);
    assert.equal(w.notes.length, 1);
    const n = w.notes[0];
    assert.equal(n.kind, "risk");
    assert.ok(n.title.includes("8.0 GB of commit headroom"), n.title);
    assert.ok(n.text.includes("56.0 of 64.0 GB"), n.text);
    assert.ok(n.text.includes("Figma.exe 5.0 GB, Agents (Servex) 4.0 GB, chrome.exe 3.0 GB"), n.text);
    assert.ok(!n.text.includes("Spotify"), "six names at most");
    assert.ok(n.text.includes("1 agent waiting to start: minion-x ("), n.text);
});

await check("the alarm repeats every 10 minutes while it lasts, and the next episode posts at once", async () => {
    const w = world(8);
    const relief = new Relief({ servex: w.sv });
    await relief.tick(NOW);
    await relief.tick(NOW + 5 * MIN);
    assert.equal(w.notes.length, 1, "not again inside 10 minutes");
    await relief.tick(NOW + 10 * MIN);
    assert.equal(w.notes.length, 2, "again at 10 minutes");
    w.sv.procmon.commit_mb = 64 * GB - 12 * GB;           // 12 GB free: the episode ends
    await relief.tick(NOW + 11 * MIN);
    assert.ok(w.logged.some(l => l.type === "relief-clear"));
    w.sv.procmon.commit_mb = 64 * GB - 9 * GB;
    await relief.tick(NOW + 12 * MIN);
    assert.equal(w.notes.length, 3, "a new episode posts at once");
});

await check("with headroom to spare there is no alarm and no run", async () => {
    const w = world(20);
    assert.equal(await new Relief({ servex: w.sv }).tick(NOW), null);
    assert.equal(w.notes.length, 0);
});

await check("nothing in `other` is ever ended, and a missing worktrees/lifecycle does not stop the run", async () => {
    const w = world(8);
    delete w.sv.worktrees; delete w.sv.lifecycle;
    const entry = await new Relief({ servex: w.sv }).tick(Date.now());
    assert.ok(entry, "still ran");
    assert.equal(w.other_proc.kill_called, false);
    assert.ok(w.logged.some(l => l.step === "sweep" && l.error), "the failed step is logged, not thrown");
    assert.deepEqual(entry.dormant, ["minion-old"]);
});

console.log(`Relief.test: ${checks} checks pass`);
