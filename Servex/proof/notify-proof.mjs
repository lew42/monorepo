/* Proof (door-notify, 2026-12-07): POST /api/notify delivers to an External agent's inbox, and an unknown
 * `to` answers {ok:false, why} rather than a 500; a headless (Playwright-style) UA on POST /api/item stamps
 * the written line's `by` as "headless", not "owner", while an ordinary browser UA still stamps "owner".
 * Private Servex, scratch ports/LOCALAPPDATA, no ticking. Run: node Servex/proof/notify-proof.mjs
 * Doc: Servex/doc/notify.md, Servex/doc/item-tool.md */
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const local = fs.mkdtempSync(path.join(os.tmpdir(), "notify-proof-"));
fs.mkdirSync(path.join(local, "lew42", "servex"), { recursive: true });
fs.writeFileSync(path.join(local, "lew42", "servex", "dispatch.off"), "notify proof\n");
const env = { ...process.env, LOCALAPPDATA: local, SERVEX_PORT: "8490", SERVEX_PROXY_PORT: "8489", SERVEX_PROXY_INTERNAL: "8488", SERVEX_NO_GATE: "1", NO_WHISPER: "1", WHISPER_PORT: "8487", SERVEX_NO_TASKLOOP: "1", SERVEX_NO_HEARTBEAT: "1" };
for (const k of ["SERVEX_HOME", "SERVEX_POLICY", "PORT"]) delete env[k];
const child = spawn(process.execPath, ["Servex/index.js"], { cwd: REPO, env, stdio: ["ignore", fs.openSync(path.join(local, "out.log"), "w"), fs.openSync(path.join(local, "out.log"), "a")], windowsHide: true });
const base = "http://127.0.0.1:8490", sleep = ms => new Promise(r => setTimeout(r, ms));
const call = async (name, args = {}) => JSON.parse(await (await fetch(`${base}/mcp`, { method: "POST", headers: { "content-type": "application/json", accept: "application/json, text/event-stream" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } }) })).text());
const HEADLESS_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/131.0.0.0 Safari/537.36";
const BROWSER_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

let code = 1;
const proof_dir = path.join(REPO, "public", "framework", "ai", "sessions", "2026", "12", "07", "spawned", "mastermind-system-architect", "door-notify", "proof-scratch");
try {
	let up = false;
	for (let i = 0; i < 60 && !up; i++) { try { up = Array.isArray(await (await fetch(base + "/api/agents")).json()); } catch {} if (!up) await sleep(500); }
	console.log("private Servex up on 8490:", up);

	// 1) register an External id, notify it, read its inbox file back.
	const session_id = "11111111-1111-1111-1111-111111111111";
	await call("register_session", { id: "notify-proof-agent", session_id });
	const notify = await (await fetch(base + "/api/notify", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ to: "notify-proof-agent", text: "a star landed", title: "Generations" }) })).json();
	console.log("notify:", JSON.stringify(notify));
	const inbox_lines = fs.readFileSync(path.join(local, "lew42", "servex", "logs", "inbox", "notify-proof-agent.jsonl"), "utf8").trim().split("\n").map(l => JSON.parse(l));
	const inbox_line = inbox_lines.at(-1);
	console.log("inbox line:", JSON.stringify(inbox_line));
	const delivered_ok = notify.ok === true && notify.state === "external" && inbox_line.text === "Generations: a star landed";

	// 2) an unknown `to` answers {ok:false, why}, 200, never a 500.
	const unknown_res = await fetch(base + "/api/notify", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ to: "nobody-home-xyz", text: "hi" }) });
	const unknown_body = await unknown_res.json();
	console.log("unknown to:", unknown_res.status, JSON.stringify(unknown_body));
	const unknown_ok = unknown_res.status === 200 && unknown_body.ok === false && typeof unknown_body.why === "string";

	// 3) a headless UA on POST /api/item stamps caller "headless"; a real browser UA still stamps "owner".
	fs.mkdirSync(proof_dir, { recursive: true });
	fs.writeFileSync(path.join(proof_dir, "page.jsonl"), JSON.stringify({ title: "notify proof scratch" }) + "\n");
	const rel = "/" + path.relative(path.join(REPO, "public"), proof_dir).split(path.sep).join("/") + "/";
	const write_card = async ua => {
		await fetch(base + "/api/item", { method: "POST", headers: { "content-type": "application/json", "user-agent": ua }, body: JSON.stringify({ path: rel, delta: { content: { add: { text: `written by ${ua.includes("Headless") ? "headless" : "browser"}` } } } }) }).then(r => r.json());
		const lines = fs.readFileSync(path.join(proof_dir, "page.jsonl"), "utf8").trim().split("\n").map(l => JSON.parse(l));
		return lines.at(-1);
	};
	const headless_line = await write_card(HEADLESS_UA);
	console.log("headless write, last line:", JSON.stringify(headless_line));
	const owner_line = await write_card(BROWSER_UA);
	console.log("browser write, last line:", JSON.stringify(owner_line));
	const headless_ok = headless_line?.by === "headless", owner_ok = owner_line?.by === "owner";

	code = delivered_ok && unknown_ok && headless_ok && owner_ok ? 0 : 1;
	console.log(code ? "FAIL" : "PASS  notify delivers to an External inbox + unknown `to` is {ok:false}, not a 500 + a headless UA on /api/item stamps by:\"headless\" + a real browser UA still stamps by:\"owner\"");
} finally {
	child.kill();
	try { fs.rmSync(proof_dir, { recursive: true, force: true }); } catch {}
	if (code) try { console.log(fs.readFileSync(path.join(local, "out.log"), "utf8").slice(-2000)); } catch {}
}
process.exit(code);
