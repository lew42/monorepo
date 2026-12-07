/* node Servex/agents/External.wait.test.mjs — the long-poll: updates({wait_s}) holds the call open when
 * there is nothing new, and returns the moment deliver() wakes it — well under wait_s, and well under
 * the timeout path too. Fakes only what External.js touches (no real Agents/Cards — External.test.mjs
 * already covers those through the real Agents host). */
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "external-wait-test-"));
process.env.SERVEX_HOME = dir;   // home.js's place() reads this BEFORE External.js is ever imported — same rule as External.test.mjs
const { default: External } = await import("./External.js");

let rows = {};
const registry = { read: () => rows, save: v => { rows = v; } };
const servex = { agents: { reg: () => registry }, cards: { on(){ return () => {}; } }, mcp: { tool(){} } };
const external = new External({ servex }).install();
external.register({ id: "voice-app", session_id: "s-voice" });

// ── nothing new: times out at wait_s, not before, and the result is the same empty shape as wait_s:0 ──
{
	const t0 = Date.now();
	const r = await external.updates("voice-app", { wait_s: 0.2 });
	const ms = Date.now() - t0;
	assert.equal(r.count, 0);
	assert.ok(ms >= 190, `waited out the full 200ms (took ${ms}ms)`);
	assert.ok(ms < 1000, `did not overrun (took ${ms}ms)`);
}

// ── a line delivered 200ms into the wait wakes it at once, well under wait_s and well under 1s ──
{
	const t0 = Date.now();
	const waiting = external.updates("voice-app", { wait_s: 45 });
	setTimeout(() => external.deliver("voice-app", "hello", { from: "mastermind-x" }), 200);
	const r = await waiting;
	const ms = Date.now() - t0;
	assert.equal(r.count, 1, "the delivered line is in this very call's result — no second updates() needed");
	assert.equal(r.digest[0].from, "mastermind-x");
	assert.ok(ms < 1000, `woke well before the 45s cap (took ${ms}ms)`);
	assert.ok(ms >= 190, `did not return before the line actually landed (took ${ms}ms)`);
}

// ── already something new: returns at once, never waits ──
{
	external.deliver("voice-app", "second", { from: "mastermind-x" });
	const t0 = Date.now();
	const r = await external.updates("voice-app", { wait_s: 45 });
	assert.equal(r.count, 1);
	assert.ok(Date.now() - t0 < 100, "no wait when there is already something to return");
}

// ── peek never waits, even with wait_s set, and wait_s is capped at 45 ──
{
	const t0 = Date.now();
	await external.updates("voice-app", { peek: true, wait_s: 45 });
	assert.ok(Date.now() - t0 < 100, "a peek returns at once regardless of wait_s");
	assert.equal(External.MAX_WAIT_S, 45);
}

console.log("PASS External long-poll: waits out an empty call, wakes at once on deliver(), never waits when something is already there or on a peek");
fs.rmSync(dir, { recursive: true, force: true });
delete process.env.SERVEX_HOME;
