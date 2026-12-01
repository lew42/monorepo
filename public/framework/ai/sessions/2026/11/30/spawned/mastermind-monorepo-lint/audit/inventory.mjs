// Build pages.json: the inventory of urls to lint. Read-only against the dev server + git log.
// node public/framework/ai/sessions/2026/11/30/spawned/mastermind-monorepo-lint/audit/inventory.mjs
import { execSync } from "child_process";
import fs from "fs";
import http from "http";
import path from "path";
import { fileURLToPath } from "url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SKIP_DIRS = new Set(["ai", "sandbox", "node_modules"]);
const SKIP_PREFIX = ["/framework/ai/sessions/", "/framework/ai/cards/", "/framework/ai/tasks/", "/framework/ai/queue/"];

// node's resolver does not special-case *.localhost on this machine (curl does); connect straight
// to 127.0.0.1 and set the Host header so the dev server's virtual-host routing still works.
function getJSON(urlPath){
	return new Promise((resolve, reject) => {
		const req = http.request({ host: "127.0.0.1", port: 80, path: urlPath, headers: { Host: "monorepo.localhost" } }, res => {
			let body = "";
			res.on("data", c => body += c);
			res.on("end", () => {
				if (res.statusCode !== 200) return reject(new Error(`${urlPath} -> ${res.statusCode}`));
				try { resolve(JSON.parse(body)); } catch (e) { reject(e); }
			});
		});
		req.on("error", reject);
		req.end();
	});
}

async function index(dir, depth){
	return getJSON(`/dev/page-index?dir=${encodeURIComponent(dir)}&depth=${depth}`);
}

function isPage(entry){ return entry.kind === "js" || entry.kind === "jsonl"; }
function skip(url){ return SKIP_PREFIX.some(p => url.startsWith(p)); }

const pages = new Map(); // url -> why

function add(url, why){
	if (skip(url)) return;
	if (!pages.has(url)) pages.set(url, why);
}

// 1. Root: the top-level sections themselves (depth 1 only — / , /framework/, /web/, /layouts/, …).
const root = await index("/", 1);
add("/", "root");
for (const [name, entry] of Object.entries(root.children)){
	if (SKIP_DIRS.has(name) || name.includes(".")) continue;
	const url = `/${name}/`;
	if (isPage(entry)) add(url, "root-section");
}

// 2. /framework/ down to depth ~3 (core/*, ext/*, ui/*, ux/*, styles/*, lew42/*, catalog, library, start, faq, versus…).
//    One page-index request per folder, depth=1 each time so we control recursion depth exactly.
async function walkFramework(dir, level){
	let data;
	try { data = await index(dir, 1); } catch { return; }
	for (const [name, entry] of Object.entries(data.children)){
		if (SKIP_DIRS.has(name) || name.includes(".")) continue; // skip leaf files like readme.md
		const curl = `${dir}${name}/`;
		if (isPage(entry)) add(curl, `framework-depth${level}`);
		if (entry.kind !== "file" && level < 2) await walkFramework(curl, level + 1);
	}
}
await walkFramework("/framework/", 1);

// 3. The 50 most recently edited pages (git log).
const REPO = path.resolve(HERE, "..", "..", "..", "..", "..", "..", "..", ".."); // walk up to repo root
function repoRoot(){
	let dir = HERE;
	for (let i = 0; i < 20; i++){
		if (fs.existsSync(path.join(dir, ".git"))) return dir;
		dir = path.dirname(dir);
	}
	throw new Error("repo root not found");
}
const root_dir = repoRoot();
const gitOut = execSync(
	`git log --name-only --format= -- "public/**/page.js" "public/**/page.jsonl"`,
	{ cwd: root_dir, maxBuffer: 64 * 1024 * 1024 }
).toString();
const seen = new Set();
const recent = [];
for (const line of gitOut.split("\n")){
	const l = line.trim();
	if (!l) continue;
	if (seen.has(l)) continue;
	seen.add(l);
	recent.push(l);
	if (recent.length >= 3000) break; // gather extra (most hits are session/card logs, filtered below)
}
let recentAdded = 0;
for (const file of recent){
	if (recentAdded >= 50) break;
	// file like public/framework/x/y/page.js -> url /framework/x/y/
	const m = file.match(/^public\/(.+?)\/page\.(?:js|jsonl)$/);
	if (!m) continue;
	const url = `/${m[1]}/`;
	if (skip(url)) continue;
	if (url.includes("/ai/sessions/") || url.includes("/ai/cards/") || url.includes("/ai/tasks/")) continue;
	if (pages.has(url)) continue; // already counted elsewhere, don't double count toward the 50
	add(url, "recently-edited");
	recentAdded++;
}

const bySource = {};
for (const why of pages.values()) bySource[why] = (bySource[why] ?? 0) + 1;

const out = [...pages.entries()].map(([url, why]) => ({ url, why }));
out.sort((a, b) => a.url.localeCompare(b.url));

fs.writeFileSync(path.join(HERE, "pages.json"), JSON.stringify(out, null, 2) + "\n");
console.log(`pages.json: ${out.length} urls`);
console.log("by source:", bySource);
