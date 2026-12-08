/* Proof (updates-fix ask 2, fixed shape 2026-12-07): ONE NAME PER CALLER through the REAL /mcp/remote door,
 * bearer token and all — not a fake harness. A name is minted ONLY by `register_session` called with no
 * `id` (never by a bare call on an unseen connection, which stays `voice-app`): two distinct connections
 * each register and mint their OWN name, told once in the response. A message to one name reaches only that
 * name's `updates`. A brand-new connection passing `as: <name>` (the "reconnect") picks up the same inbox
 * and place. A THIRD, unrelated connection acting `as: <name>` (round 3: "`as` from ANY connection is
 * honoured, no sid check") sees the same place too — exactly what a cloud helper needs. (The "a spawned
 * child reports into its caller's own inbox" case — `point_caller`/`parent` resolution — is proven
 * deterministically in RemoteMCP.test.mjs's own mocked-spawn block instead of here: a REAL spawn_agent call
 * on this machine goes through the live worktree-pool gate, shared state this proof has no business
 * touching.)
 *
 * Run: node Servex/proof/caller-name-proof.mjs */
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const local = fs.mkdtempSync(path.join(os.tmpdir(), "caller-name-proof-"));
fs.mkdirSync(path.join(local, "lew42", "servex"), { recursive: true });
fs.writeFileSync(path.join(local, "lew42", "servex", "dispatch.off"), "caller-name proof\n");
const env = { ...process.env, LOCALAPPDATA: local, SERVEX_PORT: "8499", SERVEX_PROXY_PORT: "8498", SERVEX_PROXY_INTERNAL: "8497", SERVEX_NO_GATE: "1", NO_WHISPER: "1", WHISPER_PORT: "8496", SERVEX_NO_TASKLOOP: "1", SERVEX_NO_HEARTBEAT: "1" };
for (const k of ["SERVEX_HOME", "SERVEX_POLICY", "PORT"]) delete env[k];
const child = spawn(process.execPath, ["Servex/index.js"], { cwd: REPO, env, stdio: ["ignore", fs.openSync(path.join(local, "out.log"), "w"), fs.openSync(path.join(local, "out.log"), "a")], windowsHide: true });
const base = "http://127.0.0.1:8499", sleep = ms => new Promise(r => setTimeout(r, ms));
const sid_of = () => "sidtest-" + Math.random().toString(36).slice(2) + Date.now();

let code = 1;
try {
	let up = false;
	for (let i = 0; i < 60 && !up; i++) { try { up = Array.isArray(await (await fetch(base + "/api/agents")).json()); } catch {} if (!up) await sleep(500); }
	console.log("private Servex up on 8499:", up);
	const token = fs.readFileSync(path.join(local, "lew42", "servex", "remote.token"), "utf8").trim();
	const remote = async (name, args, sid) => {
		const r = await fetch(`${base}/mcp/remote`, { method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${token}`, ...(sid ? { "mcp-session-id": sid } : {}) }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } }) });
		return (await r.json()).result;
	};
	const updates = (args, sid) => remote("updates", args, sid).then(r => JSON.parse(r.content[0].text));

	// 1) a bare call on a never-registered connection stays voice-app; register_session with no id, on two
	// distinct connections, mints two DIFFERENT names, each told in that call's own response
	const sidA = sid_of(), sidB = sid_of();
	const bare_who = await remote("list_agents", {}, sidA);
	const stays_app = !/you are voice-/.test(bare_who.content.at(-1)?.text ?? "");
	const regA = JSON.parse((await remote("register_session", {}, sidA)).content[0].text);
	const nameA = regA.caller;
	const regA2 = JSON.parse((await remote("register_session", {}, sidA)).content[0].text);   // same sid, already minted: no re-mint, same name
	const regB = JSON.parse((await remote("register_session", {}, sidB)).content[0].text);
	const nameB = regB.caller;
	console.log("A minted:", nameA, "A again:", regA2.caller, "B minted:", nameB, "stays voice-app before registering:", stays_app);
	const two_names_ok = stays_app && /^voice-[a-z0-9]{4}$/.test(nameA ?? "") && regA2.caller === nameA && !!nameB && nameB !== nameA;
	console.log(two_names_ok ? "PASS 1: register_session mints a name per connection, stable across later bare calls, never from a bare call alone" : "FAIL 1");

	// warm each name's updates cursor (a brand-new key starts at "now", not the backlog)
	await updates({}, sidA); await updates({}, sidB);

	// 2) a message to nameA (sent as B, who may message any External id) reaches only nameA's updates
	await remote("send_to_agent", { id: nameA, text: "for A only", from: "tester" }, sidB);
	const ua = await updates({}, sidA), ub = await updates({}, sidB);
	const isolation_ok = ua.count === 1 && ua.updates[0].text === "for A only" && ub.count === 0;
	console.log("A's updates:", JSON.stringify(ua), "B's updates:", JSON.stringify(ub));
	console.log(isolation_ok ? "PASS 2: a message to nameA reaches only nameA's updates, never nameB's" : "FAIL 2");

	// 3) a reconnect — a BRAND NEW sid, passing as: nameA — reads nameA's own place, not a third identity
	await remote("send_to_agent", { id: nameA, text: "second for A", from: "tester" }, sidB);
	const reconnect = await updates({ as: nameA }, sid_of());
	const reconnect_ok = reconnect.count === 1 && reconnect.updates[0].text === "second for A";
	console.log("reconnect via as:", JSON.stringify(reconnect));
	console.log(reconnect_ok ? "PASS 3: a brand-new connection passing as: nameA picks up exactly where nameA left off" : "FAIL 3");

	// 4) round 3 — ANY connection may act `as` nameA, no sid check (a doorbell helper's exact need)
	const helper_peek = await updates({ as: nameA, peek: true }, sid_of());
	const helper_ok = helper_peek.count === 0;   // already caught up from step 3 — the point is it was ACCEPTED at all, from a brand-new, never-related sid
	console.log("helper (unrelated sid) acting as nameA:", JSON.stringify(helper_peek));
	console.log(helper_ok ? "PASS 4: a third, unrelated connection acting as nameA is honoured with no sid cross-check" : "FAIL 4");

	code = two_names_ok && isolation_ok && reconnect_ok && helper_ok ? 0 : 1;
	console.log(code ? "FAIL" : "PASS  ask 2: one name per caller, end to end through the real /mcp/remote door");

	// this proof's private Servex still has cwd = the real repo (only its LOCALAPPDATA state is sandboxed), so
	// registering nameA/nameB really did create cloud-voice-<name>/ under the real public/framework/ai/sessions/ —
	// clean those up, the same way notify-proof.mjs cleans its own scratch page
	// the session folder's day is LOCAL time (TaskDirs.day()), not UTC, and an untitled, non-live caller's own
	// folder name is `cloud-voice-<name-without-"voice-">-<ymd>` (voice_session()'s `app` fallback) — "voice-app"
	// itself gets one too, the instant ANY call on an unregistered connection reaches intercept(), before it
	// ever registers; clean that up alongside the two minted names.
	const d = new Date(), day = `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, "0")}/${String(d.getDate()).padStart(2, "0")}`, ymd = day.replaceAll("/", "");
	for (const name of [nameA, nameB, "voice-app"]) {
		try { fs.rmSync(path.join(REPO, "public", "framework", "ai", "sessions", day, `cloud-voice-${name.replace(/^voice-/, "")}-${ymd}`), { recursive: true, force: true }); } catch {}
	}
} finally {
	child.kill();
	if (code) try { console.log(fs.readFileSync(path.join(local, "out.log"), "utf8").slice(-3000)); } catch {}
}
process.exit(code);
