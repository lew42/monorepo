// The item tool on another site's pages: `design.localhost/x/` writes into that project's public/ (page_tools.js, SITE PATHS).
// `node Servex/agents/item-sites.test.mjs`. A scratch site in the temp folder stands in for the design repo; nothing real is written.
import assert from "node:assert";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { run_item, sites } from "./page_tools.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const SITE = fs.mkdtempSync(path.join(os.tmpdir(), "item-sites-")), PUB = path.join(SITE, "public"), AWAY = path.join(SITE, "away");
fs.mkdirSync(PUB, { recursive: true }); fs.mkdirSync(AWAY);
fs.writeFileSync(path.join(PUB, "page.jsonl"), JSON.stringify({ title: "Scratch" }) + "\n");
let linked = true; try { fs.symlinkSync(AWAY, path.join(PUB, "framework"), "junction"); } catch { linked = false; }   // like design's public/framework
const REL = "public/framework/ai/sessions/2026/10/16/.item-sites-test-" + process.pid, MONO = path.join(ROOT, REL);
fs.mkdirSync(MONO, { recursive: true });
fs.writeFileSync(path.join(MONO, "page.jsonl"), JSON.stringify({ title: "Fixture" }) + "\n");
sites.list = () => [{ name: "scratch", public: PUB }, { name: "monorepo", public: path.join(ROOT, "public") }];

let n = 0;
const ok = (c, m) => { assert.ok(c, m); n++; };
const item = args => run_item(args, { caller: "item-sites-test" });
const last = f => JSON.parse(fs.readFileSync(f, "utf8").trim().split("\n").pop());

try {
	let r = await item({ path: "scratch.localhost/", call: "content.add", args: { type: "part-card", title: "Hello" } });
	ok(r.ok && last(path.join(PUB, "page.jsonl")).content?.add?.title === "Hello", "scratch.localhost/ writes the site's own public/page.jsonl");
	r = await item({ path: "http://scratch.localhost:80/", call: "content.add", args: { type: "part-card", title: "Via url" } });
	ok(r.ok && last(path.join(PUB, "page.jsonl")).content?.add?.title === "Via url", "a full http url with a port names the same page");
	r = await item({ path: "scratch.localhost/" });
	ok(JSON.stringify(r).includes("Via url"), "a read of the site page sees the card");

	r = await item({ path: "scratch.localhost/", call: "pages.add", args: { name: "notes", title: "Notes" } });
	ok(r.ok && fs.existsSync(path.join(PUB, "notes", "page.jsonl")), "pages.add makes the sub-page folder in the site");
	r = await item({ path: "scratch.localhost/notes/", call: "content.add", args: { type: "part-card", title: "Sub" } });
	ok(r.ok && last(path.join(PUB, "notes", "page.jsonl")).content?.add?.title === "Sub", "a sub-page of the site takes a card");

	const stray = path.join(ROOT, "public", "nosuch.localhost");
	for (const p of ["nosuch.localhost/", "/nosuch.localhost/", "http://nosuch.localhost/x/"]){
		r = await item({ path: p, call: "content.add", args: { type: "part-card", title: "x" } });
		ok(!r.ok && /not a site Servex runs/.test(r.why), `an unknown host is refused (${p})`);
	}
	ok(!fs.existsSync(stray), "an unknown host makes no folder in the monorepo's public/");
	r = await item({ path: "scratch.localhost/notes/../../away/", call: "content.add", args: { type: "part-card", title: "x" } });
	ok(!r.ok && /"\.\."/.test(r.why) && !fs.existsSync(path.join(AWAY, "page.jsonl")), "a `..` is refused");
	r = await item({ path: "scratch.localhost/missing/", call: "content.add", args: { type: "part-card", title: "x" } });
	ok(!r.ok && /not on disk/.test(r.why) && !fs.existsSync(path.join(PUB, "missing")), "a folder that is not there is not made");
	if (linked){
		r = await item({ path: "scratch.localhost/framework/", call: "content.add", args: { type: "part-card", title: "x" } });
		ok(!r.ok && /outside/.test(r.why) && !fs.existsSync(path.join(AWAY, "page.jsonl")), "a junction out of the site's public/ is refused");
	}

	const url = "/" + REL.slice("public/".length) + "/";
	r = await item({ path: "monorepo.localhost" + url, call: "content.add", args: { type: "part-card", title: "Mono" } });
	ok(r.ok && last(path.join(MONO, "page.jsonl")).content?.add?.title === "Mono", "monorepo.localhost/x/ is the plain /x/");
	r = await item({ path: url, call: "content.add", args: { type: "part-card", title: "Plain" } });
	ok(r.ok && last(path.join(MONO, "page.jsonl")).content?.add?.title === "Plain", "a plain monorepo path still writes as before");

	sites.list = null;   // Servex not wired (a bare node caller): every host is unknown, nothing is written
	r = await item({ path: "scratch.localhost/", call: "content.add", args: { type: "part-card", title: "x" } });
	ok(!r.ok && /none registered/.test(r.why), "with no site list, a host path is refused");
} finally {
	fs.rmSync(SITE, { recursive: true, force: true, maxRetries: 5 });
	fs.rmSync(MONO, { recursive: true, force: true, maxRetries: 5 });
}
console.log(`item-sites: ${n} checks passed`);
