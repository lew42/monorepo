/* Proof (updates-fix ask 1, 2026-12-07): `updates({wait_s})` must not lose a line that arrives while a
 * caller's connection is already gone. Two scenarios, both against a PRIVATE Servex on scratch ports:
 *
 * (a) a long poll called WITH `after` (the ack token from a previous call), killed mid-wait by the
 *     client aborting its own fetch — the next call with that SAME `after` still gets the line that
 *     arrived during the killed call. (`after` never lets the stored cursor move past it at all, so
 *     this one is almost automatic — it is here to prove the shape end to end, not just read the code.)
 * (b) a long poll called with NO `after` (today's shape), aborted mid-wait the same way — the delivered
 *     line is NOT swallowed: a later ordinary call still sees it. Before the stopgap (`opts.gone`,
 *     External.js's `updates()`), the aborted call's own in-flight read would have advanced the stored
 *     cursor past that line the instant it landed, even though the dead connection could never
 *     deliver it to anyone — the exact loss measured on `lp-test`, 2026-12-07 23:34 UTC.
 *
 * Run: node Servex/proof/updates-ack-proof.mjs */
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const local = fs.mkdtempSync(path.join(os.tmpdir(), "updates-ack-proof-"));
fs.mkdirSync(path.join(local, "lew42", "servex"), { recursive: true });
fs.writeFileSync(path.join(local, "lew42", "servex", "dispatch.off"), "updates-ack proof\n");
const env = { ...process.env, LOCALAPPDATA: local, SERVEX_PORT: "8496", SERVEX_PROXY_PORT: "8495", SERVEX_PROXY_INTERNAL: "8494", SERVEX_NO_GATE: "1", NO_WHISPER: "1", WHISPER_PORT: "8493", SERVEX_NO_TASKLOOP: "1", SERVEX_NO_HEARTBEAT: "1" };
for (const k of ["SERVEX_HOME", "SERVEX_POLICY", "PORT"]) delete env[k];
const child = spawn(process.execPath, ["Servex/index.js"], { cwd: REPO, env, stdio: ["ignore", fs.openSync(path.join(local, "out.log"), "w"), fs.openSync(path.join(local, "out.log"), "a")], windowsHide: true });
const base = "http://127.0.0.1:8496", sleep = ms => new Promise(r => setTimeout(r, ms));
// `as=lp-test` on every call: ctx.caller is how MCP.js's /mcp door knows who is calling (Agents.door() gives every
// spawned agent the same `?as=<id>` shape); `updates` refuses with no caller at all.
const call = async (name, args = {}, signal) => {
	const res = await fetch(`${base}/mcp?as=lp-test`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } }), signal });
	return JSON.parse((await res.json()).result.content[0].text);
};

let code = 1;
try {
	let up = false;
	for (let i = 0; i < 60 && !up; i++) { try { up = Array.isArray(await (await fetch(base + "/api/agents")).json()); } catch {} if (!up) await sleep(500); }
	console.log("private Servex up on 8496:", up);

	await call("register_session", { id: "lp-test", session_id: "22222222-2222-2222-2222-222222222222" });

	// ── (a) WITH `after`: killed mid-wait, the next call with the same `after` still gets the line ──
	const primer_a = await call("updates", { conversation: "conv-a" });   // brand-new key: starts at "now", gives us next0
	const next0 = primer_a.next;
	console.log("(a) primer:", JSON.stringify({ count: primer_a.count, next: next0 }));

	const ac_a = new AbortController();
	const killed_a = call("updates", { conversation: "conv-a", after: next0, wait_s: 5 }, ac_a.signal).catch(e => ({ aborted: true, why: e.message }));
	await sleep(600);
	console.log("(a) aborting the long poll mid-wait...");
	ac_a.abort();
	const killed_a_result = await killed_a;
	console.log("(a) the killed call settled as:", JSON.stringify(killed_a_result));

	await call("send_to_agent", { id: "lp-test", text: "line-a", from: "tester" });
	await sleep(200);   // let deliver()'s wake() propagate, same as a real caller would see

	const retry_a = await call("updates", { conversation: "conv-a", after: next0 });
	console.log("(a) retry with the SAME after:", JSON.stringify(retry_a));
	const a_ok = retry_a.count >= 1 && retry_a.updates.some(u => u.text === "line-a");
	console.log(a_ok ? "(a) PASS — the line survived a killed long poll, delivered to the next call with the same `after`" : "(a) FAIL");

	// ── (b) WITHOUT `after`: killed mid-wait, a later ordinary call must still see the delivered line ──
	const primer_b = await call("updates", { conversation: "conv-b" });   // brand-new key: starts at "now" (past line-a already)
	console.log("(b) primer (starts at now, past line-a):", JSON.stringify({ count: primer_b.count }));

	const ac_b = new AbortController();
	const killed_b = call("updates", { conversation: "conv-b", wait_s: 5 }, ac_b.signal).catch(e => ({ aborted: true, why: e.message }));
	await sleep(600);
	console.log("(b) aborting the long poll mid-wait...");
	ac_b.abort();
	const killed_b_result = await killed_b;
	console.log("(b) the killed call settled as:", JSON.stringify(killed_b_result));

	await call("send_to_agent", { id: "lp-test", text: "line-b", from: "tester" });
	// give the killed call's own in-flight handler a moment to run its post-wait `read()` (or skip it, if the stopgap fired) —
	// this is exactly the window the old bug lost the line in
	await sleep(400);

	const retry_b = await call("updates", { conversation: "conv-b" });
	console.log("(b) a later ordinary call (no after):", JSON.stringify(retry_b));
	const b_ok = retry_b.count >= 1 && retry_b.updates.some(u => u.text === "line-b");
	console.log(b_ok ? "(b) PASS — the cursor did not move while the caller was gone; the line was not swallowed" : "(b) FAIL");

	code = a_ok && b_ok ? 0 : 1;
	console.log(code ? "FAIL" : "PASS  updates(): a line is never lost to a killed long poll, with `after` or without it");
} finally {
	child.kill();
	if (code) try { console.log(fs.readFileSync(path.join(local, "out.log"), "utf8").slice(-2000)); } catch {}
}
process.exit(code);
