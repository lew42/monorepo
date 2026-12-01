/* node Servex/Heartbeat-revive.test.mjs — the heartbeat never revives a task whose log says complete or closed (2026-11-30).
 * Cause it guards: a pool slot a task used went to another agent, its commits made the task's recorded branch look unmerged,
 * Landed.of_file said "not landed", and the not-running triage queued a revive: a paid turn that only answered "done".
 * No real agent, no real Servex: a fake servex records what is sent; Landed.verdict is stubbed to "branch not merged". */
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const home = fs.mkdtempSync(path.join(os.tmpdir(), "heartbeat-revive-test-"));
process.env.SERVEX_HOME = home;
process.env.SERVEX_NO_BUDGET = "1";
const { default: Landed } = await import("./Landed.js");
const { default: Heartbeat } = await import("./Heartbeat.js");

const now = new Date().toISOString();
const plant = (name, ...lines) => {
	const dir = path.join(home, name); fs.mkdirSync(dir, { recursive: true });
	fs.writeFileSync(path.join(dir, "task.jsonl"), lines.map(l => JSON.stringify(l)).join("\n") + "\n");
	return dir;
};
const launch = name => ({ assign: { session_id: "s-" + name, agent: "helper-" + name, requested_at: now, now: "starting" } });
const text_of = dir => fs.readFileSync(path.join(dir, "task.jsonl"), "utf8");

const open = plant("open", launch("open"), { log: { at: now, msg: "working" } });
const complete = plant("complete", launch("complete"), { complete: { at: now, outcome: "done" } });
const closed = plant("closed", launch("closed"), { complete: { at: now, outcome: "done" } }, { assign: { closed_by: "helper-closed", closed_at: now } });
const late = plant("late", launch("late"), { log: { at: now, msg: "working" } });   // queued for a revive, THEN closed
const dirs = [open, complete, closed, late], listed = [open, complete, closed];   // `late` joins the task list only in step 2
const verdict = Landed.verdict.bind(Landed);
Landed.verdict = dir => dirs.includes(dir) ? { landed: false, via: "test: the recorded branch is another agent's now" } : verdict(dir);

const sent = [], reopened = [];
const servex = {
	say(){}, queue: [], inbox: { drop: () => ({ file: "x" }) },
	task_loop: {
		find_task_files: () => listed.map(d => path.join(d, "task.jsonl")),
		slug: f => path.basename(path.dirname(f)),
		write_line: async (f, line) => fs.appendFileSync(f, JSON.stringify(line) + "\n"),
	},
	agents: {   // nobody is running: every owner is "not running"
		live: new Map(), reg: () => ({ read: () => ({}) }), registry_list: () => [], successor: id => id,
		send: (id, text, note) => sent.push({ id, text, note }),
		reopen: spec => ({ send: (text, note) => { reopened.push(spec.id); sent.push({ id: spec.id, text, note }); } }),
		watch(){}, stop(){},
	},
};
const hb = new Heartbeat({ servex, silent_ms: 1 });
hb.booted = 0;

/* 1. the unmerged-but-closed task whose agent is not running: no revive is queued, none is sent */
await new Promise(r => setTimeout(r, 30));   // the heartbeat waits silent_ms after a file's last write
await hb.tick();
assert.deepEqual(sent.map(s => s.id), ["helper-open"], "only the open task's agent is revived; complete and closed ones never are");
assert.equal(hb.jobs().length, 0, "nothing is left in the revive queue");
for (const dir of [complete, closed]) assert.doesNotMatch(text_of(dir), /"heartbeat":"revive/, "no revive lines in " + path.basename(dir));
assert.match(text_of(complete), /status check not sent to helper-complete/, "the refusal is logged once instead");
console.log("ok  tick: a complete/closed task whose agent is not running is not revived (only the open one is)");

/* 2. a revive queued before the close is dropped, at the next tick and at the drain */
const lf = path.join(late, "task.jsonl");
listed.push(late);
hb.enqueue({ file: lf, owner: "helper-late", session_id: "s-late", why: "its agent is not running" });
assert.equal(hb.jobs().length, 1);
fs.appendFileSync(lf, JSON.stringify({ complete: { at: now, outcome: "done" } }) + "\n");
fs.appendFileSync(lf, JSON.stringify({ assign: { closed_by: "helper-late", closed_at: now } }) + "\n");
assert.equal(hb.prune_queue(), 1, "prune_queue drops the finished task's job");
assert.equal(hb.jobs().length, 0);
hb.enqueue({ file: lf, owner: "helper-late", session_id: "s-late", why: "its agent is not running" });
const before = sent.length;
hb.watch.set(lf, { owner: "helper-late" });
await hb.drain(Date.now() + 1e6);
assert.equal(sent.length, before, "drain re-reads the task and sends nothing for a finished one");
assert.equal(hb.jobs().length, 0, "and the job is consumed");
await hb.tick(); await hb.tick();
assert.equal(sent.length, before, "later ticks send nothing either");
console.log("ok  queue: a revive queued before the task closed is dropped (prune_queue and drain), never sent");

/* 3. triage itself refuses a logged task (any caller) */
const t = hb.read(path.join(complete, "task.jsonl"));
assert.equal(t.logged, true); assert.equal(t.done, false, "the setup: logged, but Landed.of_file says not landed");
await hb.triage(path.join(complete, "task.jsonl"), t, {}, "its agent is not running");
assert.equal(hb.jobs().filter(j => j.file === path.join(complete, "task.jsonl")).length, 0, "triage queues nothing for a logged task");
console.log("ok  triage: a logged task is never queued for a revive");

fs.rmSync(home, { recursive: true, force: true });
