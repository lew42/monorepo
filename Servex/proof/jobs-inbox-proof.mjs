/* Proof (updates-fix ask 4, 2026-12-07): a job started through the REAL /mcp/remote door, by a named
 * caller (ask 2), delivers its result into THAT caller's own inbox with no extra `from` argument —
 * tools.js's `caller_is_from` wrapper already defaults `from` to `ctx.caller`, and RemoteMCP already
 * resolves `ctx.caller` to the per-connection name (voice-xxxx, or voice-app). The doorbell path: a
 * ticket at once (`start_job`'s `{job_id}`), the result lands in the inbox, a later `updates({as, after})`
 * sees it — the same shape a cloud helper would be watching with `wait_s`.
 *
 * Run: node Servex/proof/jobs-inbox-proof.mjs */
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const local = fs.mkdtempSync(path.join(os.tmpdir(), "jobs-inbox-proof-"));
fs.mkdirSync(path.join(local, "lew42", "servex"), { recursive: true });
fs.writeFileSync(path.join(local, "lew42", "servex", "dispatch.off"), "jobs-inbox proof\n");
const env = { ...process.env, LOCALAPPDATA: local, SERVEX_PORT: "8481", SERVEX_PROXY_PORT: "8480", SERVEX_PROXY_INTERNAL: "8479", SERVEX_NO_GATE: "1", NO_WHISPER: "1", WHISPER_PORT: "8478", SERVEX_NO_TASKLOOP: "1", SERVEX_NO_HEARTBEAT: "1" };
for (const k of ["SERVEX_HOME", "SERVEX_POLICY", "PORT"]) delete env[k];
const child = spawn(process.execPath, ["Servex/index.js"], { cwd: REPO, env, stdio: ["ignore", fs.openSync(path.join(local, "out.log"), "w"), fs.openSync(path.join(local, "out.log"), "a")], windowsHide: true });
const base = "http://127.0.0.1:8481", sleep = ms => new Promise(r => setTimeout(r, ms));

let code = 1, sid;
try {
	let up = false;
	for (let i = 0; i < 60 && !up; i++) { try { up = Array.isArray(await (await fetch(base + "/api/agents")).json()); } catch {} if (!up) await sleep(500); }
	console.log("private Servex up on 8481:", up);
	const token = fs.readFileSync(path.join(local, "lew42", "servex", "remote.token"), "utf8").trim();
	sid = "sidtest-" + Math.random().toString(36).slice(2) + Date.now();
	const remote = async (name, args) => {
		const r = await fetch(`${base}/mcp/remote`, { method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${token}`, "mcp-session-id": sid }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } }) });
		return JSON.parse((await r.json()).result.content[0].text);
	};

	const reg = await remote("register_session", {});
	const caller = reg.caller;
	console.log("registered as:", caller);
	await remote("updates", { as: caller });   // warm the cursor first: a brand-new key starts at "now", not the backlog

	const started = await remote("start_job", { kind: "check", args: { files: [fileURLToPath(import.meta.url)] } });
	console.log("job started:", JSON.stringify(started));
	const ticket_ok = /^job-\d+$/.test(started.job_id ?? "");

	let got = null;
	for (let i = 0; i < 20; i++) {
		await sleep(250);
		const up = await remote("updates", { as: caller });
		const line = up.updates?.find(u => u.text?.startsWith("done:") && u.from === started.job_id);
		if (line) { got = line; break; }
	}
	console.log("inbox line:", JSON.stringify(got));
	const delivered_ok = !!got && /done: check: .* pass node --check/.test(got.text);

	code = ticket_ok && delivered_ok ? 0 : 1;
	console.log(code ? "FAIL" : "PASS  ask 4: a job started through /mcp/remote delivers into its caller's own inbox, no `from` needed");

	// this proof's private Servex has cwd = the real repo (only LOCALAPPDATA is sandboxed), so registering
	// `caller` really did create cloud-voice-<name>/ under the real public/framework/ai/sessions/ — clean it up
	// the session folder's day is LOCAL time, not UTC, and its name is `cloud-voice-<name-without-"voice-">-<ymd>`
	// (voice_session()'s `app` fallback for an untitled, non-live caller) — see caller-name-proof.mjs for the same note
	const d = new Date(), day = `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, "0")}/${String(d.getDate()).padStart(2, "0")}`, ymd = day.replaceAll("/", "");
	try { fs.rmSync(path.join(REPO, "public", "framework", "ai", "sessions", day, `cloud-voice-${caller.replace(/^voice-/, "")}-${ymd}`), { recursive: true, force: true }); } catch {}
} finally {
	child.kill();
	if (code) try { console.log(fs.readFileSync(path.join(local, "out.log"), "utf8").slice(-3000)); } catch {}
}
process.exit(code);
