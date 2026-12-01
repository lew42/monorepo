/* node Servex/Heartbeat-busy.test.mjs — an agent that keeps working after a status check is not triaged or revived (2026-12-01).
 * Cause it guards: only a turn's end ("result") counted as answering the check, so an agent mid-way through a long turn was
 * "revived" (sent more messages) twice and escalated (minion-polish-web 2026-11-30, mastermind-recipes-p1 2026-12-01).
 * No real agent, no real Servex: a fake servex records what is sent. */
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const home = fs.mkdtempSync(path.join(os.tmpdir(), "heartbeat-busy-test-"));
process.env.SERVEX_HOME = home;
process.env.SERVEX_NO_BUDGET = "1";
const { default: Heartbeat } = await import("./Heartbeat.js");

const now = new Date().toISOString();
const plant = name => {
	const dir = path.join(home, name); fs.mkdirSync(dir, { recursive: true });
	const lines = [{ assign: { session_id: "s-" + name, agent: "helper-" + name, requested_at: now, now: "starting" } }, { log: { at: now, msg: "working" } }];
	fs.writeFileSync(path.join(dir, "task.jsonl"), lines.map(l => JSON.stringify(l)).join("\n") + "\n");
	return path.join(dir, "task.jsonl");
};
const busy = plant("busy"), hung = plant("hung");
const sent = [];
const agent = id => ({ id, state: "working" });
const live = new Map([["helper-busy", agent("helper-busy")], ["helper-hung", agent("helper-hung")]]);
const servex = {
	say(){}, queue: [], inbox: { drop: () => ({ file: "x" }) },
	task_loop: { find_task_files: () => [busy, hung], slug: f => path.basename(path.dirname(f)), write_line: async (f, line) => fs.appendFileSync(f, JSON.stringify(line) + "\n") },
	agents: { live, reg: () => ({ read: () => ({}) }), registry_list: () => [], successor: id => id, send: (id, text) => { sent.push(id); hb.saw({ type: "agent_msg" }, live.get(id)); }, watch(){}, stop(){} },
};
const hb = new Heartbeat({ servex, silent_ms: 20 });
hb.booted = 0;
const wait = ms => new Promise(r => setTimeout(r, ms));
const kinds = f => fs.readFileSync(f, "utf8").split("\n").filter(Boolean).map(l => JSON.parse(l).log?.heartbeat).filter(Boolean);

/* 1. both agents went quiet: each gets one status check */
for (const id of live.keys()) hb.saw({ type: "tool" }, live.get(id));
hb.seen.get("helper-busy").tool_at = hb.seen.get("helper-hung").tool_at = null;   // a finished tool, not one still running
await wait(50);
await hb.tick();
assert.deepEqual(sent.sort(), ["helper-busy", "helper-hung"], "a status check to each quiet agent");

/* 2. busy writes output after the check (its turn has not ended); hung writes nothing */
await wait(5);
hb.saw({ type: "transcript" }, live.get("helper-busy")); hb.seen.get("helper-busy").tool_at = null;
await wait(50);
sent.length = 0;
await hb.tick();
assert.ok(!kinds(busy).includes("revive-queued") && !kinds(busy).includes("revive"), "the working agent is not revived");
assert.ok(kinds(busy).includes("busy"), "one busy line instead");
assert.ok(kinds(hung).includes("revive-queued"), "the silent agent is still triaged");
assert.deepEqual(sent, ["helper-hung"], "only the silent agent is sent a revive");
console.log("ok  an agent that kept working after the status check is left alone; a silent one is still revived");

fs.rmSync(home, { recursive: true, force: true });
