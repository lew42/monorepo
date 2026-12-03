// Spike: can a plain node process hold the framework's real classes, open a page's record,
// call a real method (add an item to a list), let the instance save itself to page.jsonl,
// and have an open tab see it stream in? Report: ../spike.md (this repo's own ai/ session).
// Run from this worktree's root: `node spike/js-env.mjs`.
import { pathToFileURL } from "node:url";
import { register } from "node:module";
import fs from "node:fs";
import path from "node:path";

const HERE = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]):/, "$1:"));
const REPO = path.resolve(HERE, "..");
const PUBLIC = path.join(REPO, "public");
const PAGE_FILE = path.join(PUBLIC, "framework/ai/spike-js-env/page.jsonl");

const rss = () => `${(process.memoryUsage().rss / 1024 / 1024).toFixed(1)} MB`;
const t = () => performance.now();
const results = [];
async function record(name, fn){
	const t0 = t();
	try { const v = await fn(); results.push({ name, ok: true, ms: +(t() - t0).toFixed(2), rss: rss() }); return v; }
	catch (e){ results.push({ name, ok: false, ms: +(t() - t0).toFixed(2), rss: rss(), error: `${e.constructor.name}: ${e.message}\n${(e.stack || "").split("\n").slice(1, 4).join("\n")}` }); return null; }
}

console.log(`node ${process.version}, repo ${REPO}, rss at start: ${rss()}`);
const unhandled = [];
process.on("unhandledRejection", e => unhandled.push(`${e?.constructor?.name ?? typeof e}: ${e?.message ?? e}\n${(e?.stack || "").split("\n").slice(1, 4).join("\n")}`));

await record("register site-hooks", () => register(pathToFileURL(path.join(REPO, "Servex/agents/site-hooks.mjs")).href));
const { Page } = await record("import Page.class.js (cold)", () => import(pathToFileURL(path.join(PUBLIC, "framework/core/Page/Page.class.js")).href)).then(m => m ?? {});
const { PART_TYPES } = await import(pathToFileURL(path.join(PUBLIC, "framework/core/Page/parts/kinds.js")).href).catch(() => ({}));
if (PART_TYPES) Object.assign(Page, { PART_TYPES });   // same assignment page_tools.js does so "part-text" replays as its real class, not a bare Item
const { default: Item } = await import(pathToFileURL(path.join(PUBLIC, "framework/core/Item/Item.js")).href);

const { App } = await record("import App.js (cold)", () => import(pathToFileURL(path.join(PUBLIC, "framework/core/App/App.js")).href)).then(m => m ?? {});
if (App) await record("new App() (expect: doesn't throw sync, but render() -> document fails -> unhandled rejection)", async () => {
	new App();
	await new Promise(r => setTimeout(r, 100));
	return `${unhandled.length} unhandled rejection(s)`;
});

// Open the REAL page by reading + replaying its real file (root_from + set(), same as Store.attach/read do for a browser tab).
let page = null;
await record("open + replay the real page.jsonl through Page", () => {
	const lines = fs.readFileSync(PAGE_FILE, "utf8").split("\n").filter(Boolean).map(l => JSON.parse(l));
	const { host, rest } = Page.root_from(lines);
	for (const line of rest) host.set(line);
	page = host;
});

let added_plain, added_instance;
await record("page.content.add({type:'part-text', data}) — real List.add, in memory", () => {
	added_plain = page.content.add({ type: "part-text", data: { text: `plain object add @ ${new Date().toISOString()}` } });
});
await record("page.content.add(new Item(...)) — real instance, in memory", () => {
	added_instance = page.content.add(new Item({ data: { text: "real Item instance add" } }));
});

// (a) the instance writes the file directly: fs append, the same shape Servex/agents/page_tools.js's write_line() uses
// (Item.Store would NOT do this for us — see (b) below).
await record("fs.appendFileSync the two content.add lines (bypassing Item.Store)", () => {
	const l1 = { content: { add: { id: page.content.key(added_plain), type: "part-text", data: added_plain.data, by: "spike", ts: new Date().toISOString() } } };
	const l2 = { content: { add: { id: page.content.key(added_instance), data: added_instance.data, by: "spike", ts: new Date().toISOString() } } };
	fs.appendFileSync(PAGE_FILE, JSON.stringify(l1) + "\n" + JSON.stringify(l2) + "\n");
});

// (b) via Item.Store itself: Store.js:493-496 `get writable()` reads `globalThis.location?.hostname`, which is undefined in
// plain node, so it is always false here -> flush() no-ops with one console.warn (Store.js:440-446), confirmed live:
await record("Item.Store.append() path in THIS node process (expected: no-op, in-memory only)", () => {
	const Store = Item.Store;
	return { writable: Store.for("file:///x").writable, local: Store.local() };
});

await record("re-read PAGE_FILE from disk + replay fresh (prove the fs-written lines are valid, round-trip clean)", () => {
	const lines = fs.readFileSync(PAGE_FILE, "utf8").split("\n").filter(Boolean).map(l => JSON.parse(l));
	const { host, rest } = Page.root_from(lines);
	for (const line of rest) host.set(line);
	console.log("reloaded title:", host.title, "| content length:", host.content.length, "| last item class:", host.content.items.at(-1)?.constructor?.name);
});

console.log("\n--- RESULTS ---");
for (const r of results) console.log(`${r.ok ? "OK  " : "FAIL"} ${r.name} (${r.ms}ms, rss ${r.rss})${r.error ? "\n     " + r.error.replaceAll("\n", "\n     ") : ""}`);
if (unhandled.length) console.log("\n--- unhandled rejections (App() path) ---\n" + unhandled.join("\n---\n"));
console.log(`\nfinal rss: ${rss()}`);
