import fs from "node:fs";
import SessionRecord from "../../Server/SessionRecord.mjs";
import OpenItems from "../OpenItems.js";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import Subpages from "./Subpages.js";
import Promote from "./Promote.js";
import TaskHomes from "../../Server/TaskHomes.mjs";
import Task from "../../public/framework/core/Task/Task.js";
import Item from "../../public/framework/core/Item/Item.js";
import List from "../../public/framework/core/List/List.js";
import RecordWriter from "../../public/framework/core/Item/RecordWriter.js";
import ChatWriter from "./ChatWriter.js";
import LogLine from "../../Server/LogLine.mjs";
import { note_view } from "../../public/framework/ext/Chat/v3/placement.js";
import Registry from "./Registry.js";
import SessionFolders from "../../public/framework/core/Session/SessionFolders.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..", "..");
const PUBLIC = process.env.SERVEX_PUBLIC ? path.resolve(process.env.SERVEX_PUBLIC) : path.join(ROOT, "public");   // SERVEX_PUBLIC: a test points the records at a scratch tree

/* SIX TOOLS over `Item.Store` (core/Item/Store.js), so an agent writes a LIVE page the
 * same small way a browser tab would — one line at a time, through the SAME file every
 * tab already tails (ext/JSONL/live.js → Server/plugins/SocketServer/Tail.js). This runs
 * IN Servex (node), never in a browser, so there is no Store object to call: the line is
 * built here and appended straight to disk, exactly the shape `Item.Store.flush()` would
 * have sent to `Append.js` (core/Item/Store.js, Server/plugins/SocketServer/Append.js) —
 * the dev server's own file watcher picks up the write and tails it to every open tab, no
 * different from any other change to the file.
 *
 * The owner, 2026-10-02 (CLAUDE.md, "Pages are live"): "if an agent creates a page, we
 * want the agent to be able to update that page via the page.jsonl in real time… a
 * toolset… we don't want to bloat our toolset with thousands of cross-domain tools."
 *
 * WIRE FORMAT (2026-10-03, the owner via vscode-mastermind — "no `at`, no dots: the path
 * is the NESTING"): a line nests one hop per level, each hop a property name or a child's
 * id — `{"k2": {"answers": {"add": {...}}}}` means "k2 → its answers list → add". There is
 * no wrapper key for a LIST'S OWN property name in the nesting (`Item.get()`, core/Item/
 * Item.js, finds a child by scanning every list the current node owns) — so a top-level
 * content item is addressed by `["content"]` (the page's own `content` property, found as
 * a NAME before anything is ever tried as an id), and an EXISTING item is addressed by its
 * bare id, `[id]`, found by `get()`'s cross-list id scan. Verified live against the real
 * replay engine (not just read from the design doc) — see doc/jsonl.md, "Agent tools".
 * `page_call`/`page_set` build this; `page_add` is sugar for the single most common call
 * (`page_call` with target `["content"]`, method `"add"`). */

// A dynamic import with a safe fallback — the same reasoning as Append.js: a broken
// checker degrades validation, never the whole tool. check() also reads page.jsonl's
// schema as `open: true` (.claude/hooks/jsonl-schema.mjs), so a nesting key nobody has
// named a verb for is simply data no verb claims, never a refusal.
let check = () => null;
try { ({ check } = await import("../../.claude/hooks/jsonl-schema.mjs")); } catch {}

/* SITE PATHS (2026-11-30): a path that starts with a host, `design.localhost/notes/` or `http://design.localhost/notes/`, names a page
 * of ANOTHER site Servex runs. The host's name is a Servex project (the list the proxy routes by); its pages sit in that project's
 * public/. Servex sets `sites.list` (() => [{name, public}]); a host not on it is refused, never made into a folder. `monorepo.localhost/x/`
 * is this checkout's own public/, so it reads exactly as `/x/`. A site path never holds a `..`, and never lands outside its public/,
 * even through a link (design's public/framework is a junction into this repo). Doc: Servex/doc/item-tool.md. */
export const sites = { list: null };
const SITE = /^(?:https?:\/\/|\/+)?([a-z0-9][a-z0-9-]*)\.localhost(?::\d+)?(?=[/?#]|$)(.*)$/i;
const site_hosts = new Map();   // a site's public/ -> "design.localhost", filled as site paths resolve, so a file there reads back as its url
const same_path = (a, b) => path.resolve(a).toLowerCase() === path.resolve(b).toLowerCase();

function site(url){
	const hit = SITE.exec(String(url ?? "").trim());
	if (!hit) return null;
	const name = hit[1].toLowerCase(), host = name + ".localhost", rest = hit[2].replace(/[?#].*$/, "") || "/";
	let list = []; try { list = sites.list?.() ?? []; } catch {}
	const found = list.find(s => s.name.toLowerCase() === name);
	if (!found) return { why: `"${host}" is not a site Servex runs, so nothing was written (the item tool writes only into a registered project's public/). Sites: ${list.map(s => s.name + ".localhost").join(", ") || "none registered"}.` };
	if (same_path(found.public, PUBLIC)) return { root: PUBLIC, rest, host, own: true };
	if (rest.split(/[\\/]/).includes("..")) return { why: `"${url}" holds a "..", and a site path may not climb out of its folder; nothing was written.` };
	const root = path.resolve(found.public);
	site_hosts.set(root, host);
	return { root, rest, host };
}

// The real folder (links followed) is inside the real root: the deepest part of `dir` that exists is what a link could redirect.
function real_inside(dir, root){
	let at = dir;
	while (!fs.existsSync(at) && path.dirname(at) !== at) at = path.dirname(at);
	try { const real = fs.realpathSync(at), top = fs.realpathSync(root); return real.toLowerCase() === top.toLowerCase() || real.toLowerCase().startsWith(top.toLowerCase() + path.sep); } catch { return false; }
}

/* A BARE PATH FROM ANOTHER SITE'S TAB (2026-12-07): a page on design.localhost that posts "/results/x/" means design's results/, not
 * this checkout's. `origin` is the request's Origin (or Referer); when it names a registered site other than this checkout and the
 * path's first folder is that site's own (not a link out of its public/, as design's `framework` is), the path gets the site's host.
 * Anything else stays bare, so a design page still writes "/framework/ai/sessions/…" into this repo. Doc: Servex/doc/item-tool.md. */
export function origin_path(url, origin){
	if (typeof url !== "string" || typeof origin !== "string" || !/^\/(?!\/)/.test(url) || SITE.test(url)) return url;
	let host; try { host = new URL(origin).hostname.toLowerCase(); } catch { return url; }
	const hit = /^([a-z0-9][a-z0-9-]*)\.localhost$/.exec(host);
	if (!hit) return url;
	const s = site(`${host}/`);
	if (!s || s.why || s.own) return url;
	const first = url.replace(/^\/+/, "").split("/")[0];
	if (!first || first === ".." || !real_inside(path.resolve(s.root, first), s.root)) return url;
	return host + url;
}

// A file's url as the tool names it: "/x/page.jsonl" in this checkout, "design.localhost/x/page.jsonl" on another site.
function file_url(p){
	for (const [root, host] of site_hosts) if (p.toLowerCase().startsWith(root.toLowerCase() + path.sep)) return host + "/" + path.relative(root, p).split(path.sep).join("/");
	return "/" + path.relative(PUBLIC, p).split(path.sep).join("/");
}

/* `url` is a page's address ("/framework/ai/sessions/2026/10/02/page-tools/demo/"); its page.jsonl
 * sits one join away. Refuses anything that resolves outside public/ — the same gate
 * Append.js and Tail.js keep on the browser's own writes. A site path (above) resolves the same way inside its own public/. */
function resolve_file(url, item = false){
	const s = site(url);
	if (s?.why) return null;
	const root = s?.root ?? PUBLIC;
	let pathname = String(s ? s.rest : url ?? "").replace(/^[\\/]+/, "");
	const named = /\.jsonl$/.test(pathname) ? path.basename(pathname) : null;   // a url may name the log itself
	if (named) pathname = path.dirname(pathname);
	const dir = path.resolve(root, pathname);
	if (dir !== root && !dir.startsWith(root + path.sep)) return null;
	if (s && !s.own && !real_inside(dir, root)) return null;
	// One folder per session (ai/sessions/doc/one-folder.md): a flat sessions/<uuid>/ folder is never a write target; the dated folder is.
	if (FLAT_SESSION.test(path.relative(PUBLIC, dir).split(path.sep).join("/"))) return null;
	if (named) return path.join(dir, named);
	// Item tool only: task.jsonl beside a page.jsonl means a TASK folder (the page is its view); then session.jsonl; else the page.
	// A folder with a task.jsonl and no page.jsonl is a task for EVERY page tool (page_set, page_call, page_log): never a stray page.jsonl beside it.
	if (item || !fs.existsSync(path.join(dir, "page.jsonl"))) for (const name of ["task.jsonl", "session.jsonl"]) if (fs.existsSync(path.join(dir, name))) return path.join(dir, name);
	return path.join(dir, "page.jsonl");
}

/* ROUTE PATHS (2026-10-09, the page tool): an agent names the page it SEES, and this finds
 * the file behind it, even when none exists yet. Today one family of routes keeps its file
 * somewhere else: a session page (its dated folder; the bare `/framework/ai/sessions/<id>/` form is still accepted here as input only), is drawn by a template
 * (ai/AISession/AISessionDetail.js) and its page.jsonl lives in the session's own dated
 * folder, `sessions/YYYY/MM/DD/<slug>/` (Session.create(), the one creator, makes one for a session that has
 * none). `<id>` is a session uuid or a Servex agent id (its registry row holds the uuid). A
 * deeper path, `<session folder>/notes/`, is a tab built from a line in that same
 * file, so its segments go on the front of the target: ["notes", ...target]. Anything else
 * resolves the plain way above. Returns { file, target } or null. */
const SESSION_ROUTE = /^\/?framework\/ai\/sessions\/([^/]+)\/(.*)$/;
const SESSION_QUERIES = ["progress", "cost", "total_cost", "duration", "children", "summary", "completion", "rates", "unread"];   // Task.queries: answered from the record, never written
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const FLAT_SESSION = /^framework\/ai\/sessions\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}(\/|$)/;

/* TYPO-PROOF SESSION PATHS (2026-10-24, core/Session/doc/identity.md "A typed id that drifts"): a session folder is made only by the
 * SessionStart hook, TaskDirs or a spawn, never because a path was typed. A session id or agent name this tool cannot find, and a
 * dated session folder that is not on disk, come back as { why } and nothing is written: an id that drifted by one character in an
 * agent's context would otherwise start a new folder. The answer names the nearest real id. Omitting `path` (your own page) types no id. */
const DATED_SESSION = /^\/?framework\/ai\/sessions\/(\d{4}\/\d{2}\/\d{2}\/[^/]+)(\/.*)?$/;
const OMIT = "Omit `path` to mean your own page.";

async function resolve(url, target = [], item = false, { create = true } = {}){
	// No path and no agent id (a VS Code tab): "your own page" has no meaning, and the site's root page is never the answer.
	if (url == null || url === "") return { why: "no `path` was given and this caller has no Servex agent id, so there is no \"own page\" to write to; nothing was written. A VS Code tab passes its session folder, the dated path the SessionStart hook printed: /framework/ai/sessions/YYYY/MM/DD/<folder>/." };
	const s = site(url);
	if (s?.why) return s;
	if (s?.own) url = s.rest;   // this checkout's own host: exactly the plain path
	else if (s){
		const file = resolve_file(url, item);
		if (!file) return { why: `"${url}" lands outside ${s.host}'s public/ folder (through a link: design's public/framework is the monorepo's own, so write that as /framework/...); nothing was written.` };
		if (!fs.existsSync(path.dirname(file))) return { why: `"${url}" is not on disk, so nothing was created: a page folder on ${s.host} is made by pages.add on its parent page (item({path: "${s.host}/", call: "pages.add", args: {name: "<name>", title: "<title>"}})).` };
		return { file, target: target ?? [] };
	}
	const hit = SESSION_ROUTE.exec(String(url ?? ""));
	// A real folder under sessions/ that is not a session (sessions/tasks/<task>/, a task's own home) is a plain path: only a typed name with nothing on disk is refused.
	// A uuid never counts: a stray flat sessions/<uuid>/ folder must not keep catching writes (one folder per session).
	const plain = hit && !UUID.test(hit[1]) && fs.existsSync(path.resolve(PUBLIC, "framework/ai/sessions", hit[1]));
	if (hit && !/^\d{4}$/.test(hit[1])){
		const file = await session_file(hit[1], { create });
		if (file?.why && !plain) return file;
		if (!file && !plain) return { why: `no session or Servex agent is called "${hit[1]}", so nothing was created. ${OMIT}` };
		if (file && !file.why){
			// A real subpage folder (made by pages.add) wins; a segment with no folder is still a tab target.
			let dir = path.dirname(file), rest = hit[2].split("/").filter(Boolean), at = file;
			while (rest.length && fs.existsSync(path.join(dir, rest[0], "page.jsonl"))){ dir = path.join(dir, rest[0]); at = path.join(dir, "page.jsonl"); rest = rest.slice(1); }
			return { file: at, target: [...rest, ...(target ?? [])] };
		}
	}
	const dated = DATED_SESSION.exec(String(url ?? "").replace(/\/[^/]+\.jsonl$/, "/"));
	if (dated){
		// The session folder must exist, and so must any folder inside it that is named (a subpage is made by pages.add, a task by tasks.add).
		const dir = path.resolve(PUBLIC, "framework/ai/sessions", dated[1], (dated[2] ?? "").replace(/^\/+/, ""));
		if (!fs.existsSync(dir)){
			const own = fs.existsSync(path.resolve(PUBLIC, "framework/ai/sessions", dated[1]));
			return { why: `"${url}" is not on disk, so nothing was created: a session folder is made only by the SessionStart hook, TaskDirs or a spawn, and a folder inside it by pages.add or tasks.add. Check the path for a typo${own ? "." : near_folder(dated[1])}` };
		}
	}
	const file = resolve_file(url, item);
	return file ? { file, target: target ?? [] } : null;
}

/* The record file behind a url that names a task or session: a session ROUTE (/framework/ai/sessions/<uuid or agent id>/) goes through
 * SessionFolders.record_of (the one finder, nested record folders included), so the dated folder is found wherever it sits; every other
 * url is the plain path. A handoff's `from` is the spawner's session route, which resolve_file alone cannot read (it looked for a folder
 * named for the uuid and found none). Sync, so spawn() can read a task's origin before the move. */
export function record_file(url){
	const hit = SESSION_ROUTE.exec(String(url ?? ""));
	if (hit && !/^\d{4}$/.test(hit[1]) && !fs.existsSync(path.resolve(PUBLIC, "framework/ai/sessions", hit[1]))){
		let uuid = UUID.test(hit[1]) ? hit[1] : null;
		if (!uuid) try { uuid = new Registry().read()[hit[1]]?.session_id ?? null; } catch {}
		const dir = uuid && SessionFolders.at(path.join(PUBLIC, "framework/ai/sessions")).record_of(uuid);
		return dir ? resolve_file(app_path(dir), true) : null;
	}
	return resolve_file(url, true);
}

// The nearest real name to a typed one, as "; did you mean …?" or ".". A one-character drift is distance 1.
function distance(a, b){
	const d = Array.from({ length: b.length + 1 }, (_, j) => j);
	for (let i = 1; i <= a.length; i++){ let prev = d[0]; d[0] = i; for (let j = 1; j <= b.length; j++){ const t = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = t; } }
	return d[b.length];
}
function nearest(typed, names){
	let best = null, bd = Infinity;
	for (const n of names){ const d = distance(typed, n); if (d < bd){ bd = d; best = n; } }
	return best && bd <= Math.max(2, Math.floor(typed.length / 6)) ? `; did you mean "${best}"?` : ".";
}
function near_folder(rel){
	const [y, m, d, name] = rel.split("/");
	let names = []; try { names = fs.readdirSync(path.join(PUBLIC, "framework/ai/sessions", y, m, d), { withFileTypes: true }).filter(e => e.isDirectory()).map(e => e.name); } catch {}
	return nearest(name, names);
}

// A transcript on this machine (~/.claude/projects/<dir>/<uuid> plus .jsonl): a session that has one is real even before its folder exists.
function has_transcript(uuid){
	const root = path.join(process.env.USERPROFILE || process.env.HOME || "", ".claude", "projects");
	try { return fs.readdirSync(root).some(d => fs.existsSync(path.join(root, d, uuid + ".jsonl"))); } catch { return false; }
}

/* A READ NEVER WRITES (2026-11-10): `create` is false for a read or a query (resolve's caller says which), so viewing a session page
 * (AICost's summary query) finds the folder that is there and makes none. A session id that is not a uuid (a cloud voice record,
 * "cloud-voice-app-20261110") is found by SessionFolders.named and never made here: SessionFolders.create takes only a uuid, and threw (a 500). */
async function session_file(id, { create = true } = {}){
	// A folder made here is named for the agent (its Servex id), not left as session-<id8> (brief: "sessions get a name").
	let uuid = UUID.test(id) ? id : null, name = uuid ? null : id, agents = {};
	try {
		const { default: Registry } = await import("./Registry.js"); agents = new Registry().read();
		if (!uuid) uuid = agents[id]?.session_id ?? null;
		else name = Object.entries(agents).find(([, a]) => a?.session_id === uuid)?.[0] ?? null;
	} catch {}
	if (!uuid && !create) uuid = id;   // a read may name a non-uuid session record directly (cloud-voice-app-20261106)
	if (!uuid) return { why: `no session or Servex agent is called "${id}", so nothing was created${nearest(id, Object.keys(agents))} ${OMIT}` };
	if (!UUID.test(uuid)){
		// SessionFolders.of holds uuids only; a non-uuid record (a cloud voice session) is its named() day folder, line 1 naming the id.
		const dir = SessionFolders.at(path.join(PUBLIC, "framework/ai/sessions")).named(uuid);
		if (dir) return path.join(dir, "page.jsonl");
		return { why: `"${id}" names session "${uuid}", which has no folder; a session that is not a uuid is never given one here, so nothing was created. ${OMIT}` };
	}
	// A spawned agent's record sits inside its parent's folder (SessionFolders.claim): that folder, not the thin day-level one, is where its tasks and log live.
	const folders = SessionFolders.at(path.join(PUBLIC, "framework/ai/sessions")), rec = folders.record_of(uuid);
	if (rec && rec !== folders.of(uuid) && ["session.jsonl", "task.jsonl"].some(f => fs.existsSync(path.join(rec, f)))) return path.join(rec, "page.jsonl");
	if (!create){
		const dir = folders.of(uuid);
		return dir ? path.join(dir, "page.jsonl") : { why: `session ${uuid} has no folder yet, and a read never makes one. ${OMIT}` };
	}
	const slug = /^[a-z0-9][a-z0-9-]{2,60}$/.test(name ?? "") ? `${name}-${uuid.slice(0, 8)}` : undefined;
	const { default: AISession } = await import("../../public/framework/ai/AISession/AISession.js");
	if (!AISession.days.has(uuid)) AISession.scanned = false;   // a long-lived Servex: a folder made since the last scan must be found, never doubled
	await AISession.scan();
	// A uuid with no folder, no Servex agent and no transcript is not a session: refuse rather than make a folder for it.
	if (!AISession.days.has(uuid) && !name && !has_transcript(uuid))
		return { why: `no session ${uuid}: it has no folder, no transcript and no Servex agent, so nothing was created. Was the id typed${nearest(uuid, [...AISession.days.keys()]).replace(/^; d/, "? D").replace(/^\.$/, "?")} ${OMIT}` };
	// The one creator (core/Session/SessionFolders.mjs create): its folder if it has one, else a new one made with line 1 saying whose it is,
	// so every later writer finds it (never a second folder).
	// `first` only for a brand-new folder: an old one holding just a page.jsonl is someone's (maybe a tab's), so it gets no `kind: "agent"` line.
	const fresh = !folders.of(uuid);
	const dir = await AISession.create({ id: uuid, name: slug, first: fresh ? { session: { id: uuid, kind: "agent", agent: name ?? undefined, at: new Date().toISOString() } } : null });
	// The page itself: a folder is a page only with a page.js or page.jsonl, and its first line names whose page it is.
	const file = path.join(dir, "page.jsonl");
	if (!fs.existsSync(file)) fs.appendFileSync(file, JSON.stringify({ session: uuid, ts: new Date().toISOString() }) + "\n");
	return file;
}

// "This page" when an agent names none: its own session page. Servex passes the caller's
// agent id; a VS Code tab has none here, so it is told its path instead (the prompt hook).
// A spawned agent with a task folder gets that folder (its session.jsonl, where its tasks count); one without gets the session page for its id.
function own_page(ctx, resolve_log){
	const who = ctx?.caller;
	if (!who || who === "owner") return null;
	let log = null; try { log = (ctx.resolve_log ?? resolve_log)?.(who) ?? null; } catch {}
	if (log && !path.relative(PUBLIC, log).startsWith("..")) return app_path(path.dirname(log));
	return `/framework/ai/sessions/${who}/`;
}

// Nests `payload` one level per step in `target`, innermost (the payload itself) last —
// `nest(["k2","answers"], {add: {...}})` → `{k2: {answers: {add: {...}}}}`. `nest([], x)`
// is `x` itself, flat — the exact same helper Store.js's own `wrap()` is, kept separate
// so this file never imports a browser module (core/Item/Store.js touches `location`).
function nest(target, payload){
	const path = [...(target ?? [])];
	return path.length === 0 ? payload : { [path[0]]: nest(path.slice(1), payload) };
}

/* ONE line, validated then appended — the same two steps Append.js takes for a browser's
 * line, so a page written by an agent and a page written by a live tab are written
 * identically. Throws with the refusal reason; the tool handlers turn that into
 * `{ok:false, why}` rather than letting the SDK wrap a raw exception. */
function write_line(file, line, own_check = false){
	let why = null;
	// own_check: the item tool already validated this line against its class (the task.jsonl schema is one-verb-per-line and has no by/ts).
	if (!own_check) try { why = check(file, line); } catch (e) { console.error("page_tools: check() threw, writing anyway:", e.message); }
	if (why) throw new Error(`refused: ${why}`);

	fs.mkdirSync(path.dirname(file), { recursive: true });
	// Fix 1 (fixes.md: a newline guard before every append; review, chat-model step 1 finding 2): shared with
	// RecordWriter.append_once and Append.js, so a torn last line never glues onto what this call appends next.
	fs.appendFileSync(file, RecordWriter.guard_newline(fs, file) + JSON.stringify(line) + "\n");
	if (OpenItems.after_write(file, line).length){   // a close under 100% filed its waiting task: the cached live root lacks it, so it replays next time
		const st = Item.Store?.instances?.get(file_url(file));
		if (st) st.host = null;
	}
	return size_of(file);
}

/* SIZE FEEDBACK (the owner, 2026-10-09 18:25): every write answers with the log's new size,
 * so the writer sees it growing. Past LARGE the answer says so; compaction is designed in
 * core/Page/doc/architecture.md ("Log growth"). */
const LARGE = 1024 * 1024;
function size_of(file){
	const buf = fs.readFileSync(file);
	let lines = 0;
	for (let i = 0; i < buf.length; i++) if (buf[i] === 10) lines++;
	return { file: path.relative(ROOT, file).replaceAll("\\", "/"), bytes: buf.length, lines, ...(buf.length > LARGE ? { large: true } : {}) };
}

/* DEFAULT ID = SLUG OF THE TITLE (the owner, 2026-11-06, /live/ task ox5xlkmz; this replaces the random default of
 * core/Session/tasks/data-shapes/ids-and-paths.md §5 for anything with a title): an add with a `title` and no `id` gets
 * Task.slug(title), then -2, -3 … on a clash among its siblings; no title keeps the short random id; old ids are untouched.
 * §5's caveat still holds and is accepted: the id is minted once and never follows a rename (the title is what a reader
 * sees, the id is an address). A slug that is a field name (TASK_KEYS: "tasks", "title" …) is suffixed too, so a dotted
 * path never reads a field where a child was meant. Returns null when there is no title. */
function title_id(title, taken){
	if (typeof title !== "string" || !title.trim()) return null;
	const base = Task.slug(title);
	for (let n = 1; ; n++){ const id = n === 1 ? base : `${base}-${n}`; if (!TASK_KEYS.includes(id) && !taken(id)) return id; }
}

/* Every `add` in a delta, at any depth, gets an id if it brought none — the agent never
 * invents ids (the owner, 2026-10-09: "the tool stamps those"). `scope` is the live node the
 * delta lands on (null when unknown), walked alongside it so an add sees its siblings. */
function stamp_ids(value, ids, scope = null, minted = new Set()){
	if (Array.isArray(value)) return value.map(v => stamp_ids(v, ids, scope, minted));
	if (!is_plain(value)) return value;
	const out = {};
	for (const [key, v] of Object.entries(value)){
		if (key === "add" && is_plain(v)){
			const id = v.id ?? title_id(v.title, id => minted.has(id) || !!scope?.find?.(id)) ?? Item.short_id();
			minted.add(id); ids?.push(id);
			out[key] = { id, ...stamp_ids(v, ids, null, minted) };
		} else out[key] = stamp_ids(v, ids, scope == null ? null : hop(scope, key) ?? null, minted);
	}
	return out;
}

/* A delta carries exactly what changed, at any depth: a nested plain object merges into the old one
 * key by key instead of replacing it (core/Page/doc/subpages.md, "Deep deltas"). Arrays and scalars replace. */
export function deep_merge(old, delta){
	if (!is_plain(old) || !is_plain(delta)) return delta;
	const out = { ...old };
	for (const [k, v] of Object.entries(delta)){
		if (k === "__proto__" || k === "constructor") continue;
		out[k] = is_plain(v) && is_plain(old[k]) ? deep_merge(old[k], v) : v;
	}
	return out;
}

const now = () => new Date().toISOString();
const is_plain = v => !!v && typeof v === "object" && !Array.isArray(v);

const tool = (name, description, properties, required, handler) =>
	({ name, description, inputSchema: { type: "object", required, properties }, handler });

const PAGE_PATH = { type: "string", description: "The page's url as the browser shows it, e.g. \"/framework/core/Page/tool/\" or a session's one dated folder \"/framework/ai/sessions/YYYY/MM/DD/<folder>/\". Omit it to mean YOUR OWN page (your session's one dated folder)." };
const TARGET = { type: "array", items: { type: "string" }, description: "The path to the target, as a list of hops — each one a property name (\"content\") or a child's id, never a slash; a hop may be a dotted path (\"tasks.ui.tasks.c3\" is four hops, each level looking up the next with its own get). [] (or omit) targets the PAGE itself. [\"content\"] targets its content list. [\"k2\"] targets the existing item with id \"k2\", wherever it lives. [\"k2\",\"answers\"] walks into k2's own \"answers\" list." };

/* ---------- page_read's COMPUTED state (deliverable 2) ----------
 * No second copy of the page is ever stored: every call re-reads page.jsonl from disk and
 * replays it fresh, the same rule Item.Store.read() follows in the browser. This is a small,
 * deliberately partial replay — just enough to answer "what does this page say right now"
 * (title, content items one level deep, the log line), never the whole rendering engine
 * (core never needs the DOM to answer this). It understands both wire shapes: the current
 * nested one, and the old `{"at": "content", ...}` one (one release of compat, matching
 * core/Item/Item.js's own `apply()`), so a page that has lines from before 2026-10-03 still
 * reads correctly. */
function parse_lines(file){
	let text;
	try { text = fs.readFileSync(file, "utf8"); } catch { return []; }
	return text.split("\n").filter(line => line.trim()).flatMap(line => {
		try { return [JSON.parse(line)]; } catch { return []; }
	});
}

function replay(lines){
	const page = { title: undefined, icon: undefined, description: undefined, log: undefined };
	const items = new Map();   // id -> item data (one level deep — a nested sub-list is kept as raw data)
	let order = [];            // ids, in order

	const insert_after = (id, after) => {
		order = order.filter(x => x !== id);
		if (after === null || (after === undefined && !order.length)) return void order.unshift(id);
		if (after === undefined) return void order.push(id);
		const at = order.indexOf(after);
		order.splice(at === -1 ? order.length : at + 1, 0, id);
	};

	const content_verbs = rest => {
		if (rest.add){
			const { after, ...data } = rest.add;
			items.set(data.id, { ...items.get(data.id), ...data });
			insert_after(data.id, after);
		}
		if (typeof rest.remove === "string"){ items.delete(rest.remove); order = order.filter(x => x !== rest.remove); }
		if (rest.clear){ items.clear(); order = []; }
		if (rest.move){ insert_after(rest.move.id, rest.move.after); }
		if (Array.isArray(rest.order)){
			const listed = rest.order.filter(id => items.has(id));
			order = [...listed, ...order.filter(id => !listed.includes(id))];
		}
	};

	// One line is "a key naming a method" (add/remove/move/order on `content`, or the special
	// `log`/`note` data fields) OR "a child's id" (merge into that item) OR plain page data —
	// Item.get()'s own order, replayed here without a live object to call `.get()` on.
	const apply_top = obj => {
		for (const key in obj){
			if (key === "constructor" || key === "__proto__" || key.startsWith("_")) continue;
			const value = obj[key];

			if (key === "content" && is_plain(value)){ content_verbs(value); continue; }
			if (key === "tab" && is_plain(value) && value.name){ (page.tabs ??= {})[value.name] = { ...page.tabs?.[value.name], ...value }; continue; }
			if (page.tabs?.[key] && is_plain(value)){ const t = page.tabs[key]; if (is_plain(value.content?.add)) (t.items ??= []).push(value.content.add); continue; }
			if (key === "by" || key === "ts") continue;
			if (items.has(key) && is_plain(value)){ items.set(key, deep_merge(items.get(key), value)); continue; }
			page[key] = value;
		}
	};

	for (const raw of lines){
		const line = Array.isArray(raw) ? raw : [raw];
		for (const entry of line){
			if (!entry || typeof entry !== "object") continue;

			// ⚠ compat only, one release (2026-10-03) — an old line routed its REST to
			// whatever `at` named; never written any more, only read.
			if ("at" in entry){
				const { at, ...rest } = entry;
				if (at === "content") content_verbs(rest);
				else if (typeof at === "string" && at.startsWith("content/")){
					const id = at.slice("content/".length);
					if (items.has(id)) items.set(id, { ...items.get(id), ...rest });
				}
				continue;
			}

			apply_top(entry);
		}
	}

	return { page, items: order.map(id => items.get(id)).filter(Boolean) };
}

// A registered-type item with `text` (+ optional `answer`) reads as a question card. Anything
// else falls back to its title, then its text, then its bare data — one line each.
function render_item(item){
	if (item.type === "Question" || ("text" in item && "answer" in item))
		return `Q: ${item.text} / A: ${item.answer ?? "…"}`;
	if (item.title) return item.title;
	if (item.text) return item.text;
	const { id, by, ts, after, type, ...data } = item;
	return Object.keys(data).length ? JSON.stringify(data) : "(empty)";
}

function render_markdown({ page, items }, subpages){
	const lines = [];
	lines.push(`# ${page.title ?? "(untitled)"}`);
	if (page.description) lines.push(page.description);
	if (page.log?.text) lines.push(`_doing: ${page.log.text}_`);
	const words = ["navigation", "width", "arrangement", "surface", "background", "type_size"].filter(w => page[w]).map(w => `${w}: ${page[w]}`);
	if (words.length) lines.push(`_layout: ${words.join(", ")}_`);
	for (const [name, t] of Object.entries(page.tabs ?? {})) lines.push(`- tab [${name}] ${t.title ?? name}${t.items?.length ? ` (${t.items.length} items)` : ""}`);

	lines.push("");
	lines.push("## Content");
	if (!items.length) lines.push("(empty)");
	else for (const item of items) lines.push(`- [${item.id}] (${item.type ?? "item"}) ${render_item(item)}`);

	if (subpages?.length){
		lines.push("", "## Subpages");
		for (const { name, url } of subpages) lines.push(`- ${name} ${url}`);
	}

	return lines.join("\n");
}

const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

// Q/A as a small definition list; everything else as plain text — both escaped, both
// carrying the item's id as a data attribute, the one thing an agent needs to target it
// with a later page_set.
function render_item_html(item){
	const body = (item.type === "Question" || ("text" in item && "answer" in item))
		? `<dl><dt>Q</dt><dd>${esc(item.text)}</dd><dt>A</dt><dd>${esc(item.answer ?? "…")}</dd></dl>`
		: `<p>${esc(render_item(item))}</p>`;
	return `<li data-id="${esc(item.id)}" data-type="${esc(item.type ?? "item")}">${body}</li>`;
}

// The page's own CONTENT, as HTML — no nav, no tab strip, no sidebar: this never drew any
// chrome to begin with, so "without navigation chrome" costs nothing extra here. Structure
// an agent can parse (an id per `<li>`), not a styled page.
function render_html({ page, items }, subpages){
	const lines = [`<h1>${esc(page.title ?? "(untitled)")}</h1>`];
	if (page.description) lines.push(`<p>${esc(page.description)}</p>`);
	if (page.log?.text) lines.push(`<p class="muted">doing: ${esc(page.log.text)}</p>`);

	lines.push(items.length ? `<ul>${items.map(render_item_html).join("")}</ul>` : "<p>(empty)</p>");
	if (subpages?.length) lines.push(`<ul class="subpages">${subpages.map(s => `<li><a href="${esc(s.url)}">${esc(s.name)}</a></li>`).join("")}</ul>`);
	return lines.join("\n");
}

/* `{"pages":{"add":{name,title,icon,description}, "rename":{name,to}, "remove":"name"}}`:
 * folders sit beside the page's own page.jsonl, so a session page's subpage goes in the
 * session's own folder. Only on the page itself (no target): a subpage is a folder. */
const PAGES_VERBS = new Set(["add", "rename", "remove", "promote"]);
function apply_pages(at, pages, url){
	if (at.target.length) return { why: "`pages` works on the page itself, not inside a target" };
	if (!is_plain(pages)) return { why: "`pages` must be {add|rename|remove|promote: …}" };
	// `pages` is a reserved top-level key (this function), never a card id — a mistaken {"pages":{"text":…}} used to fall
	// through with none of its keys matching add/rename/remove/promote, so nothing ran, `done` stayed empty, and the
	// caller (run_item_now) read "nothing to write" and silently dropped the whole delta: ok:true, line:null, no why
	// (mastermind-page-design, 2026-11-06). An unknown key here is refused by name instead.
	const unknown = Object.keys(pages).filter(k => !PAGES_VERBS.has(k));
	if (unknown.length) return { why: `"pages" takes add, rename, remove or promote — not ${unknown.map(k => `"${k}"`).join(", ")}. A card id never collides with "pages": name a real subpage verb, or use "content" for a card.` };
	const subs = new Subpages(path.dirname(at.file)), base = String(url ?? "").replace(/\/?$/, "/"), done = [];
	try {
		for (const spec of [].concat(pages.add ?? [])){ subs.add(spec); done.push({ added: spec.name, url: base + spec.name + "/" }); }
		for (const spec of [].concat(pages.rename ?? [])){ subs.rename(spec); done.push({ renamed: spec.name, to: spec.to, url: base + spec.to + "/" }); }
		for (const name of [].concat(pages.remove ?? [])){ subs.remove(name); done.push({ removed: name }); }
		for (const spec of [].concat(pages.promote ?? [])){ new Promote(subs).promote(spec); done.push({ promoted: spec.id, url: base + spec.name + "/" }); }
	} catch (e){ return { why: e.message, done }; }
	return { done };
}

/* ---------- the item tool (plan section 4): page_set generalised to any Item class ----------
 * A delta is ONE log line, the object Item.set() takes; the file is replayed through the same
 * class code a browser would use. Only Task can be imported in node (Page touches the DOM,
 * Page touches the DOM), so Task and Session get the key refusals. */
const ITEM_PATH = { type: "string", description: "The item's url, e.g. a task folder \"/framework/ai/sessions/…/<slug>/\" (task.jsonl there wins over page.jsonl) or a page. Another site Servex runs is named by its host: \"design.localhost/\" or \"design.localhost/notes/\" (that project's public/). Omit = your own session page." };
const ITEM_DESCRIPTION = "THE ITEM TOOL: `item({path, get | set | call})`. Prefer the verbs: `get` reads a dotted path, `set` changes fields (`{\"title\":\"Plans\"}`), `call` runs a method (`call:\"tasks.add\", args:{title:\"x\"}`); `delta` and `read` still work, below."
	+ " `item({path, delta})`: `delta` is ONE log line, the exact object Item.set(delta) takes: a key naming a method calls it with the value as its arguments (`{\"start\":{}}`, `{\"wait\":{\"on\":\"owner\"}}`), a key naming a child walks into it (`{\"tasks\":{\"add\":{\"title\":\"x\"}}}`), any other key assigns. `\"a.b\": v` is shorthand for `{a:{b:v}}`. A read-only method name (get, find, toJSON, walk, root, contains, member, locate) as a key is refused: use `read` instead. No `delta` = the current state. `item({path, read:\"a.b.c\"})` reads one dotted path with NO write (never with `delta`); see the `read` parameter. The first call per class also returns `instructions`; `{\"help\":{}}` returns them again.";

// improvements.jsonl: a folder's proposed fixes and moves, one nested Task each (Servex/agents/roles/mastermind.md, "Improvements").
const FILE_CLASS = { "task.jsonl": "Task", "session.jsonl": "Session", "page.jsonl": "Page", "improvements.jsonl": "Improvements" };
const LOADERS = {
	Task: async () => (await import("../../public/framework/core/Task/Task.js")).default,
	Session: async () => (await import("../../public/framework/core/Session/Session.js")).default,
	Process: async () => (await import("../../public/framework/core/Task/processes/index.js")).default,
	Improvements: async () => (await import("../../public/framework/core/Task/Improvements.js")).default,
};
/* The real Page, for the page files (LOADERS has only the Task family: Class.replay there means "a task"). The resolve hook lets Page.class.js
 * import in node (site-absolute imports map to public/); parts/kinds.js registers the part types, the ONE list the browser also imports. */
let page_loaded = null;
const page_class = () => page_loaded ??= (async () => {
	const { register } = await import("node:module");
	register(pathToFileURL(path.join(HERE, "site-hooks.mjs")).href);
	const { default: Page } = await import("../../public/framework/core/Page/Page.class.js");
	const { PART_TYPES } = await import("../../public/framework/core/Page/parts/kinds.js");
	return Object.assign(Page, { PART_TYPES });
})().catch(e => { console.warn(`item tool: Page.class.js did not import in node, so page lines are written unchecked (${e.message})`); return null; });
// Loaded once, at import time (not only on first item() call), so record_lines below — called SYNCHRONOUSLY by
// LogLine.append (Server/LogLine.mjs), for a browser tab's own page.jsonl post and append.mjs — can run the
// same structural refusal (bad_page_delta) the item() tool's write path runs, without awaiting it per line.
const PAGE_PRELOADED = await page_class();
/* A page.jsonl's own class (line 1's "class": "./LivePage.js", class_of below): resolved against the FILE'S FOLDER and
 * imported, so a page replays as what it says it is (LivePage's methods, LivePage's own `kinds`) instead of plain Page.
 * Used only when it extends the real Page (else a mistyped or unrelated module would silently become "the page class").
 * Cached per absolute module path — an edit to the class file needs a Servex restart, since node's import cache never
 * drops it. A broken or non-Page module degrades to plain Page, with one console.warn, never a thrown refusal. */
const page_subclasses = new Map();
async function resolve_page_class(file, spec){
	const Page = await page_class();
	if (!Page) return null;
	// A site-absolute spec ("/live/LivePage.js", a sub-page's own class) resolves against public/, the same mapping
	// site-hooks.mjs gives a browser-style import; "./" or "../" (or a bare relative name) resolves against the file's folder.
	const site_root = [...site_hosts.keys()].find(r => file.toLowerCase().startsWith(r.toLowerCase() + path.sep));   // a site page's "/x.js" is that site's
	const abs = spec.startsWith("/") ? path.resolve(site_root ?? PUBLIC, spec.replace(/^\/+/, "")) : path.resolve(path.dirname(file), spec);
	if (page_subclasses.has(abs)) return page_subclasses.get(abs);
	let Class = Page;
	try {
		const mod = await import(pathToFileURL(abs).href);
		const cand = mod.default;
		if (typeof cand === "function" && (cand === Page || cand.prototype instanceof Page)) Class = cand;
		else console.warn(`item tool: ${spec} (${app_path(path.dirname(file))}) does not extend Page, so it is read as plain Page`);
	} catch (e){
		console.warn(`item tool: ${spec} (${app_path(path.dirname(file))}) did not import in node (${e.message}), so it is read as plain Page`);
	}
	page_subclasses.set(abs, Class);
	return Class;
}
// The class for a kind: the Task family and Page by their loaders, a page's own module path (resolve_page_class, when `file`
// is given), else any class Item.types registers once those have loaded. null = none.
async function class_for(kind, file){
	if (kind === "Page") return page_class();
	if (LOADERS[kind]) return LOADERS[kind]().catch(() => null);
	if (file && typeof kind === "string" && /\.m?js$/.test(kind)) return resolve_page_class(file, kind);
	await Promise.all([page_class(), ...Object.values(LOADERS).map(load => load().catch(() => null))]);
	const Class = Item.types.get(kind);
	return typeof Class?.replay === "function" ? Class : null;
}

/* A page's picture from its LIVE root: the page's data and layout words, and its content items flattened to {id, type, ...data},
 * the shape render_markdown and render_html draw. Measured on the 1167 page.jsonl files in git (2026-10-28): 1137 draw the same as the
 * old text replay; 19 differ (an untyped item said "item", a nested data card is flattened, a title set by a line now shows, one order);
 * 11 need a browser to replay at all, and those fall back to the text replay for reading (their writes were already refused). */
function page_picture(page){
	const out = { ...page.data };
	for (const w of ["navigation", "width", "arrangement", "surface", "background", "type_size"]) out[w] ??= page[w] ?? undefined;
	const items = [...page.content].filter(i => !i.transient).map(i => { const type = i.wire?.(); return { ...i.data, id: i.id, ...(type && type !== "Item" ? { type } : {}) }; });
	return { page: out, items };
}
// The page as text (or html): from the live root when there is one, else (no Page class, or a page node cannot replay) the text replay.
function page_text(root, file, url, format = "markdown"){
	let picture = null;
	if (root) try { picture = page_picture(root()); } catch {}
	picture ??= replay(parse_lines(file));
	const base = String(url ?? "").replace(/\/?$/, "/"), subpages = Subpages.listed(file).map(name => ({ name, url: base + name + "/" }));
	return format === "html" ? render_html(picture, subpages) : render_markdown(picture, subpages);
}
const CLASS_SOURCES = { Task: ["core/Task/Task.js", "core/Item/Item.js"], Session: ["core/Session/Session.js", "core/Item/Item.js"], Process: ["core/Task/Process.js", "core/Task/processes/index.js", "core/Task/Task.js", "core/Item/Item.js"], Improvements: ["core/Task/Improvements.js", "core/Task/Task.js", "core/Item/Item.js"] };
// Fields a Session line may carry: its identity, a title, and its tasks.
const SESSION_KEYS = ["id", "session", "title", "description", "module", "now", "tasks", "task", "by", "ts", "class", "place", "summary", "messages", "sentences", "refined"];   // "place" and "summary": the voice assistant's lines (one per sentence; one per card of 2+ sentences) (ux/Dictate/doc/voice-assistant.md)

// Fields a Task line may carry beyond its getters (plan section 2) and the legacy line keys Task.replay reads.
const TASK_KEYS = ["id", "now", "title", "description", "state", "expected", "complete", "completion", "priority", "commits", "session", "session_id", "module", "tags", "tasks", "task", "path", "parent", "content", "mode", "waiting_on", "outcome", "why", "steps", "step", "checked_by", "verdict", "brief", "assign", "at", "log", "decision", "review", "note", "by", "ts"];

// A Process adds its own line-1 field and the lines only ProcessRunner writes (core/Task/doc/process.md).
const PROMPT_KEYS = [...TASK_KEYS, "raw", "paragraphs", "replies", "subject", "parts", "process", "handled", "text", "from"];   // core/Task/Prompt.js
const KEYS = { Task: TASK_KEYS, Improvements: TASK_KEYS, Session: SESSION_KEYS, Prompt: PROMPT_KEYS, Question: [...TASK_KEYS, "text", "from", "answer"], Process: [...TASK_KEYS, "process", "class", "spawn", "queue", "pulse", "measure"] };

const told = new Map();   // `${caller}|${class}` -> true once its instructions went out

// "a.b": v -> {a: {b: v}}, the only dot handling there is.
function expand_dots(delta){
	const out = {};
	for (const [key, value] of Object.entries(delta)){
		const parts = key.split(".");
		if (parts.length < 2 || parts.some(p => !p)){ out[key] = value; continue; }
		let at = out;
		for (const p of parts.slice(0, -1)) at = at[p] = is_plain(at[p]) ? at[p] : {};
		at[parts.at(-1)] = value;
	}
	return out;
}

function class_of(file){
	const first = parse_lines(file)[0];
	// A record that opens with {"session":{id,…}} is a session (a VS Code tab, a voice agent): Session, not Task, so it gets its cost and children.
	return (is_plain(first) && typeof first.class === "string" ? first.class : null) ?? (is_plain(first?.session) ? "Session" : null) ?? (SessionRecord.log_file(path.dirname(file)) === file ? "Task" : null) ?? FILE_CLASS[path.basename(file)] ?? listed_class(file) ?? "Page";
}
// page.items: a loose sibling .jsonl with no class of its own, listed by its folder's page.jsonl as {"items":{"add":{"file":…}}},
// is read as that page's class (a LivePage folder's thing.jsonl is a LivePage). Not listed: plain Page, as before (core/Page/doc/jsonl.md, "page.items").
function listed_class(file){
	const page = path.join(path.dirname(file), "page.jsonl"), name = path.basename(file);
	if (name === "page.jsonl" || !fs.existsSync(page)) return null;
	return parse_lines(page).some(l => l?.items?.add?.file === name && !l.items.add.path) ? class_of(page) : null;
}

// The methods a delta may call on `Class`, as [{name, doc}]. Walk up the chain: a class with its own `static callable` ({name: "doc"}) is
// listed by that declaration and the walk stops there (what sits above it is plumbing); a class without one is listed by its own methods.
// Page (~150 methods with Item and Events) shrinks to its declared few; a class that declares nothing still shows what it defines itself.
export function surface_of(Class){
	const out = new Map();
	for (let C = Class; typeof C === "function" && C !== Function.prototype; C = Object.getPrototypeOf(C)){
		if (Object.hasOwn(C, "callable") && C.callable){
			for (const [name, doc] of Object.entries(C.callable)) if (!out.has(name)) out.set(name, { name, doc: String(doc) });
			break;
		}
		for (const name of Object.getOwnPropertyNames(C.prototype ?? {})){
			if (name === "constructor" || name.startsWith("_") || out.has(name)) continue;
			if (typeof Object.getOwnPropertyDescriptor(C.prototype, name).value === "function") out.set(name, { name, doc: "" });
		}
	}
	return [...out.values()];
}

// describe() with only the callable surface (surface_of), each method's doc filled: its declared doc, else the first `//` line of the comment block above it, from the class's source.
function describe_class(Class){
	const d = Class.describe();
	d.methods = surface_of(Class);
	const text = (CLASS_SOURCES[d.class] ?? []).map(f => { try { return fs.readFileSync(path.join(PUBLIC, "framework", f), "utf8"); } catch { return ""; } }).join("\n");
	const lines = text.split("\n");
	for (const m of d.methods){
		if (m.doc) continue;
		const at = lines.findIndex(l => new RegExp(`^\\s*(static\\s+)?(async\\s+)?${m.name}\\s*\\(`).test(l));
		let top = at;
		while (top > 0 && /^\s*\/\//.test(lines[top - 1])) top--;
		if (at > 0 && top < at) m.doc = lines[top].replace(/^\s*\/\/\s?/, "");
	}
	return d;
}

const GRAMMAR = "delta = one log line. A key naming a method calls it with the value as arguments; a key naming a child item walks into it; any other key assigns. Keys starting with _ are refused.";

async function instructions_for(kind, Class){
	if (!Class) return { class: kind, grammar: GRAMMAR };
	const d = describe_class(Class);
	if (!Class.card_types) return { ...d, task_keys: KEYS[kind], grammar: GRAMMAR, rules: RULES };
	// A page: its own fields (not every getter), the verbs of its `content` list and the card types it draws, each by its `static example`.
	await import("../../public/framework/core/Page/parts/kinds.js");
	const { List } = await import("../../public/framework/core/List/List.js");
	const types = {};
	for (const name of Class.card_types){
		const T = Item.types.get(name);
		if (!T?.example) continue;
		const calls = surface_of(T).filter(m => !(m.name in Item.callable));
		types[name] = calls.length ? { ...T.example, calls: Object.fromEntries(calls.map(m => [m.name, m.doc])) } : T.example;
	}
	return { class: d.class, fields: [...(Class.fields ?? []), ...(Class.data_keys ?? [])], methods: d.methods,
		content: { verbs: Object.fromEntries(Object.entries(List.callable)), edit: "{\"content\": {\"<id>\": {\"text\": \"…\"}}} sets one card's fields.", types },
		pages: "{\"pages\": {\"add\": {name, title}}} makes a sub-page; write it at path <url><name>/.", grammar: GRAMMAR };
}

// The owner's grouping rules (Servex/doc/item-tool.md), returned beside describe() on the first call.
export const RULES = [
	"A refinement of an existing task goes into that task: add to its `tasks`, or set its fields. It does not become a new task.",
	"New tasks are only for new asks.",
	"A task stays in the session that files it (nested in that session's log). Tag the module with `module` so the module page can find it; give `home: \"<module>\"` only when the owner asked for a module home.",
	"An idea to keep beside a module while designing is a note, not a task.",
	"The tool files the session reference; never write it by hand.",
];


/* ---------- task homes (plan step 14a) ----------
 * `tasks.add` on a parent makes the child its own folder + task.jsonl and writes ONE reference line `{"task": "<app path>"}`
 * on the parent; replay resolves the reference (Task.from_ref). Home: <module>/tasks/<slug>/ when public/framework/<module>/
 * already exists (never created here), else <parent folder>/<slug>/. ctx.module_root overrides the module root (tests). */
const FRAMEWORK = path.join(PUBLIC, "framework");
const MODULE_NAME = /^[A-Za-z0-9_-]+(\/[A-Za-z0-9_-]+)*$/;
const app_path = dir => { const u = file_url(dir); return u.endsWith("/") ? u : u + "/"; };   // a site folder reads "design.localhost/x/" (SITE PATHS)
// The class a new subtask is written as: a known task class it names (session-is-a-task: a Project, a Process, a child Session), else Task.
const task_type = a => ["Project", "Process", "Session", "Prompt", "Question"].includes(a?.type) ? a.type : "Task";
export const slug_of = text => Task.slug(text);   // one slug rule, Task's: a folder name only (ids are Item.short_id, never a slug)

// Which folder a new module task lives in, and its slug. Never suffixes: `taken` is true when the folder exists, and the caller refuses (offering `free`).
// A task stays where it is filed: nested in the filing session's (or parent's) task.jsonl. It gets a module folder ONLY when the add carries an explicit
// `home: "<module>"` (the owner asked for a module home, 2026-10-26). The call's path never picks one; `module` is just a tag a module page finds it by.
function task_home(parent_dir, add, root = FRAMEWORK, from_path = ""){
	const mod = typeof add.home === "string" ? add.home.replace(/^\/+|\/+$/g, "") : "";
	const mod_dir = MODULE_NAME.test(mod) ? path.join(root, mod) : null;
	if (!(mod_dir && fs.existsSync(mod_dir) && fs.statSync(mod_dir).isDirectory())) return null;
	const base = path.join(mod_dir, "tasks"), slug = slug_of(add.id ?? add.title);
	let free = slug;
	for (let n = 2; fs.existsSync(path.join(base, free)); n++) free = `${slug}-${n}`.replace(/^(.{0,40})(-\d+)$/, (_, a, b) => a.slice(0, 40 - b.length) + b);
	return { slug, free, taken: free !== slug, dir: path.join(base, slug), list: { dir: base, module: mod } };
}

export const PAGE_JS = ['import { TaskPage } from "/framework/core/Task/TaskPage.js";', "export default new TaskPage({ meta: import.meta });", ""].join(String.fromCharCode(10));

// Who asked, for line 1 of a new task: an explicit ctx.source (voice-app | vscode | dictate), else the calling agent. Node fills it; an agent never types it.
const SOURCES = ["voice-app", "vscode", "dictate"];
const source_of = ctx => { const who = ctx?.caller && ctx.caller !== "owner" ? ctx.caller : process.env.SERVEX_AGENT; return ctx?.source ?? (SOURCES.includes(who) ? who : who ? `servex:${who}` : undefined); };

// One add -> child folder with line 1, returns { id, path }. Fields come from the add (a legacy `data` object is flattened).
function make_child(parent_dir, add, ctx, home){
	const { type: _t, id: _i, after: _a, home: _h, data, ...fields } = add;
	const { slug, dir, list } = home;
	const child = path.join(dir, "task.jsonl"), url = app_path(dir);
	if (fs.existsSync(child)) throw new Error(`refused: ${app_path(dir)} already holds a task`);   // never overwrite
	const source = source_of(ctx), sess = ctx.caller && ctx.caller !== "owner" ? [{ id: ctx.caller, task: url }] : undefined;
	write_line(child, { id: slug, path: url, parent: app_path(parent_dir), ...(source ? { source } : {}), ...(sess ? { sessions: sess } : {}), ...data, ...fields, by: ctx.caller ?? "agent", ts: now() }, true);
	// Step 14b: the child's folder routes (TaskPage), and the module's list task holds a second reference to it.
	fs.writeFileSync(path.join(dir, "page.js"), PAGE_JS);
	if (list){
		const file = path.join(list.dir, "task.jsonl");
		if (!fs.existsSync(file)){
			write_line(file, { id: "tasks", path: app_path(list.dir), title: `${list.module} tasks`, mode: "parallel" }, true);
			TaskHomes.add(app_path(list.dir), ctx.caller ?? "agent");   // the new home joins /tasks/ (Server/TaskHomes.mjs)
		}
		write_line(file, { task: url, by: ctx.caller ?? "agent", ts: now() }, true);
	}
	return { id: slug, path: url };
}

/* A process (core/Task/doc/process.md) always gets its own folder inside the caller's folder, never a module home: line 1 and one
 * add per step come from the Process template (core/Task/processes/), and ProcessRunner starts it (hooks.changed). Refused: an unknown process, a taken slug. */
async function process_home(parent_dir, add){
	const Process = await LOADERS.Process();
	if (!Process.template(add.process) && !Process.from_steps(add.steps)) return { why: add.steps
		? "`steps` must be a non-empty list of {title, do, session?} with distinct titles (an id that is a line key or verb, like file or improve, gets -step added)"
		: `no process "${add.process}"; the processes are: ${Process.names().join(", ")}, or give your own \`steps\`` };
	const slug = slug_of(add.id ?? add.title), dir = path.join(parent_dir, slug);
	// A folder that only holds a brief is fine (write the brief, then start the process in it); one with a log is taken.
	if (["task.jsonl", "session.jsonl"].some(f => fs.existsSync(path.join(dir, f)))) return { why: `"${slug}" already holds a task in this folder; nothing was written. Give the process another id or title.` };
	return { slug, dir, list: null, process: Process };
}
function make_process(parent_dir, add, ctx, home){
	const [first, ...adds] = home.process.lines(add);
	const h = make_child(parent_dir, first, ctx, home), file = path.join(home.dir, "task.jsonl");
	for (const line of adds) write_line(file, { ...line, by: ctx.caller ?? "agent", ts: now() }, true);
	return { ...h, process: first.process, file };
}

/* DRAFT IN THE SESSION, THEN MOVE HOME (core/Task/doc/owner-2026-10-20-projects-and-completion.md §6). A task folder (a process once its
 * plan is approved) moves to <module>/tasks/<slug>/: git mv when tracked, else a rename. Then one line on each side:
 * - the task records its new path;
 * - the old parent and the module list reference the new path (a later reference with the same id replaces the earlier one, Task.js);
 * - the move is one {at, kind: "task", from, to, session} line in ai/sessions/task-moves.jsonl, the ledger Server/TaskMove.mjs keeps,
 *   so Server/TaskDirs.mjs redirects the old path and the move can be undone by hand.
 * Returns {from, to, file} or {why}. ProcessRunner calls it; the dated store's move_project is the same idea for project.jsonl folders. */
export const ledgers = { task_moves: path.join(PUBLIC, "framework", "ai", "sessions", "task-moves.jsonl") };   // a test points it at a scratch file
export async function move_home(file, module, by = "ProcessRunner"){
	const dir = path.dirname(path.resolve(file)), slug = path.basename(dir);
	const home = task_home(path.dirname(dir), { id: slug, home: module }, FRAMEWORK, "");
	if (!home) return { why: `no module folder public/framework/${module}` };
	if (path.resolve(home.dir) === dir) return { why: "already home" };
	if (fs.existsSync(home.dir)) return { why: `${app_path(home.dir)} already exists; the task stays in its session` };
	const from = app_path(dir), to = app_path(home.dir), rel = p => path.relative(ROOT, p).split(path.sep).join("/");
	const lines = fs.readFileSync(file, "utf8").split("\n").filter(Boolean);
	const parent = (() => { try { return JSON.parse(lines[0]).parent; } catch { return null; } })();
	fs.mkdirSync(path.dirname(home.dir), { recursive: true });
	const { execFileSync } = await import("node:child_process");
	const git = (...a) => execFileSync("git", a, { cwd: ROOT, encoding: "utf8", windowsHide: true, stdio: ["ignore", "pipe", "pipe"] }).trim();
	let tracked = false; try { tracked = !!git("ls-files", "--", rel(dir)); } catch {}
	if (tracked) git("mv", rel(dir), rel(home.dir)); else fs.renameSync(dir, home.dir);
	const nf = path.join(home.dir, "task.jsonl"), at = now();
	write_line(nf, { set: { path: to, parent: app_path(home.list.dir), moved_from: from }, by, ts: at }, true);
	const pf = parent ? resolve_file(parent, true) : null;
	if (pf && fs.existsSync(pf)) write_line(pf, { task: to, moved_from: from, by, ts: at }, true);
	const list = path.join(home.list.dir, "task.jsonl");
	if (!fs.existsSync(list)){
		write_line(list, { id: "tasks", path: app_path(home.list.dir), title: `${home.list.module} tasks`, mode: "parallel" }, true);
		TaskHomes.add(app_path(home.list.dir), by);
	}
	write_line(list, { task: to, by, ts: at }, true);
	record_new_folder(home.list.dir, slug);
	fs.appendFileSync(ledgers.task_moves, JSON.stringify({ at, kind: "task", from: rel(dir), to: rel(home.dir), session: parent ?? null, module, by, git: tracked }) + "\n");
	return { from, to, file: nf };
}

/* MOVE A TASK FOLDER INTO A SESSION (the owner, 2026-10-26: a task stays in the session that files it). The reverse of move_home: the folder
 * <module>/tasks/<slug>/ moves to <session folder>/<slug>/ (git mv when tracked), keeping id and history. Then one line on each side:
 * the task records its new path, parent and module tag; the session log and the old module list reference the new path (same id replaces
 * the old reference, Task.js), and the move is one line in task-moves.jsonl. dry = report only. Returns {from, to, file} or {why}. */
export async function move_to_session(file, session_url, by = "move_to_session", dry = false){
	const dir = path.dirname(path.resolve(file)), slug = path.basename(dir);
	const sfile = resolve_file(session_url, true), sdir = sfile && path.dirname(sfile);
	if (!sdir || !fs.existsSync(sfile)) return { why: `no session record at ${session_url}` };
	const to_dir = path.join(sdir, slug), mod = path.relative(FRAMEWORK, path.dirname(path.dirname(dir))).split(path.sep).join("/");
	if (path.basename(path.dirname(dir)) !== "tasks") return { why: "not in a <module>/tasks/ folder" };
	if (fs.existsSync(to_dir)) return { why: `${app_path(to_dir)} already exists` };
	const from = app_path(dir), to = app_path(to_dir), rel = p => path.relative(ROOT, p).split(path.sep).join("/");
	if (dry) return { from, to, dry: true };
	const { execFileSync } = await import("node:child_process");
	const git = (...a) => execFileSync("git", a, { cwd: ROOT, encoding: "utf8", windowsHide: true, stdio: ["ignore", "pipe", "pipe"] }).trim();
	let tracked = false; try { tracked = !!git("ls-files", "--", rel(dir)); } catch {}
	if (tracked) git("mv", rel(dir), rel(to_dir)); else fs.renameSync(dir, to_dir);
	const nf = path.join(to_dir, "task.jsonl"), at = now();
	write_line(nf, { set: { path: to, parent: session_url, module: mod, moved_from: from }, by, ts: at }, true);
	write_line(sfile, { task: to, by, ts: at }, true);
	const list = path.join(path.dirname(dir), "task.jsonl");
	if (fs.existsSync(list)) write_line(list, { task: to, moved_from: from, by, ts: at }, true);
	fs.appendFileSync(ledgers.task_moves, JSON.stringify({ at, kind: "task", from: rel(dir), to: rel(to_dir), session: session_url, module: mod, by, git: tracked }) + String.fromCharCode(10));
	await record_new_folder(sdir, slug);
	return { from, to, file: nf };
}

/* MOVE A NESTED TASK HOME (owner prompts become tasks, 2026-10-22): a proposal drafted as lines in a session's record
 * (`{"tasks":{"add":…}}` in session.jsonl), once approved, gets its own folder <module>/tasks/<slug>/: line 1 carries its data,
 * the session gets a same-id `{task}` reference (which replaces the nested child, core/Session/Session.js), the module list
 * references it, and task-moves.jsonl records the move. Same steps as move_home above, for a task that had no folder yet.
 * Returns {from, to, file} or {why}. PromptTasks.sweep() calls it. */
export async function move_nested_home(record, id, module, by = "PromptTasks"){
	const file = path.resolve(record);
	const { default: Session } = await import("../../public/framework/core/Session/Session.js");
	const kid = Session.replay(parse_lines(file))._tasks?.find(id);
	if (!kid) return { why: `"${id}" is not a task in ${app_path(path.dirname(file))}` };
	if (kid.data.path) return { why: "already has its own folder" };
	const home = task_home(path.dirname(file), { id, home: module }, FRAMEWORK, "");
	if (!home) return { why: `no module folder public/framework/${module}` };
	if (fs.existsSync(home.dir)) return { why: `${app_path(home.dir)} already exists; the task stays in its session` };
	const moved = await move_item({ from: app_path(path.dirname(file)), id, to: app_path(home.dir), by, module });   // the one mover: history, reference, ledger
	if (moved.why) return moved;
	const at = now(), to = moved.to;
	const list = path.join(home.list.dir, "task.jsonl");
	if (!fs.existsSync(list)){
		write_line(list, { id: "tasks", path: app_path(home.list.dir), title: `${home.list.module} tasks`, mode: "parallel" }, true);
		TaskHomes.add(app_path(home.list.dir), by);
	}
	write_line(list, { task: to, by, ts: at }, true);
	record_new_folder(home.list.dir, home.slug);
	return moved;
}

/* MOVE AN ITEM TO A NEW HOME (core/Item/tasks/item-move/design.md): a subtask written as lines in a parent's log moves to the folder
 * `to` (a url) with its id, its whole history (each line keeps its by/ts) and ONE reference left behind:
 * {"task": to, "as": id, "moved_from": "<from>#<id>"}, which Task/Session replay swap for the nested child (same id), then the
 * forward item.move_to leaves on it ({"tasks": {"<id>": {"moved_to": {url: to, path: ""}}}}) for any Ref to the old place.
 * Order: check everything, then write the new file, the old-home reference and the ledger line. A refusal writes nothing.
 * Returns {from, to, file} or {why}. Callers: the item tool's `move` key, open_task (handoff), move_nested_home. */
// `entry` ({type, spawn}, a spawn's handoff): the reference left behind is the Session entry, so the subtask is upgraded in place.
export async function move_item({ from, id, to, by = "agent", module, entry = null } = {}){
	const pf = record_file(from), dir = typeof to === "string" ? path.resolve(PUBLIC, to.replace(/^[\\/]+/, "")) : null;
	if (!pf || !fs.existsSync(pf)) return { why: `no record at ${from}` };
	if (!dir || !dir.startsWith(PUBLIC + path.sep)) return { why: `"${to}" is not a folder under public/` };
	const kind = path.basename(pf) === "session.jsonl" ? "Session" : class_of(pf);   // Session, not Task: it reads the owner's {decide} lines, which change a child without naming it
	const Class = LOADERS[kind] ? await LOADERS[kind]().catch(() => null) : null;
	if (!Class?.replay) return { why: `${from} is not a Task or Session record` };
	link_refs(await LOADERS.Task());
	const Task = await LOADERS.Task(), plines = parse_lines(pf), kid = Class.replay(plines)._tasks?.find(id);
	if (!kid) return { why: `"${id}" is not a task in ${from}` };
	if (kid._own_file) return { why: `"${id}" already lives in its own file (${kid._own_file})` };
	if (path.resolve(path.dirname(pf)) === dir) return { why: "already home" };
	// 2. The history: every line that addresses the child, in order, each with its own by/ts.
	const hist = [], parent_url = app_path(path.dirname(pf)), moved_from = `${parent_url}#${id}`, url = app_path(dir);
	for (const l of plines){
		const { by: b, ts, ...body } = l, stamp = { ...(b !== undefined ? { by: b } : {}), ...(ts !== undefined ? { ts } : {}) };
		const adds = is_plain(body.tasks) ? [].concat(body.tasks.add ?? []).filter(a => is_plain(a) && a.id === id) : [];
		for (const a of adds){
			const { type: _t, id: _i, after: _a, data, ...fields } = a;
			hist.push({ id, path: url, parent: parent_url, set: { ...data, ...fields }, moved_from, ...stamp });
		}
		if (is_plain(body.tasks) && is_plain(body.tasks[id])) hist.push({ ...body.tasks[id], ...stamp });
		if (is_plain(body[id])) hist.push({ ...body[id], ...stamp });
	}
	if (!hist.length) return { why: `no lines address "${id}" in ${from}` };
	// 3. Check before writing: replay the history alone and compare with the live child; a snapshot closes any gap.
	const SKIP = new Set(["path", "parent", "moved_from"]), plain = d => Object.fromEntries(Object.entries(d).filter(([k]) => !SKIP.has(k)));   // (two replays stamp `started_at` etc. from the clock, so *_at keys are compared by presence only)
	const same = (a, b) => { const A = plain(a), B = plain(b), keys = new Set([...Object.keys(A), ...Object.keys(B)]); return [...keys].every(k => /_at$/.test(k) ? (k in A) === (k in B) : JSON.stringify(A[k]) === JSON.stringify(B[k])); };
	const back = Task.replay(hist);
	if (!same(back.data, kid.data) || back.state !== kid.state){
		const set = { ...plain(kid.data), ...(back.state !== kid.state ? { state: kid.state } : {}) };
		hist.push({ set, snapshot: true, by, ts: now() });
	}
	// 4. The new home, written BEFORE the reference: if the reference write failed, the task would show in both places (never lost). A folder with a log already (open_task's assign line) gets the history after it.
	const nf = SessionRecord.start_file(dir, hist[0]), rel = p => path.relative(ROOT, p).split(path.sep).join("/");
	fs.mkdirSync(dir, { recursive: true });
	fs.appendFileSync(nf, hist.map(l => JSON.stringify(l) + "\n").join(""));
	if (!fs.existsSync(path.join(dir, "page.js"))) fs.writeFileSync(path.join(dir, "page.js"), PAGE_JS);
	// 5. The old home: one reference, with the id it had here. 6. The ledger.
	const at = now();
	write_line(pf, { task: url, as: id, ...(entry?.type ? { type: entry.type } : {}), ...(entry?.spawn ? { spawn: entry.spawn } : {}), moved_from, by, ts: at }, true);
	// 5b. The forward (item.move_to, the one verb): what stays at the old place says where the task went, so a Ref to its old
	// path (a parent's session page, SessionTasks.child_refs) follows it to the new file's root instead of showing "gone".
	write_line(pf, { tasks: { [id]: kid.move_to({ url, path: "" }) }, by, ts: at }, true);   // under tasks: a list hop is Item.set, which keeps any field (a bare {"<id>":…} line goes to Task.replay_line, which keeps only FIELDS)
	fs.mkdirSync(path.dirname(ledgers.task_moves), { recursive: true });
	fs.appendFileSync(ledgers.task_moves, JSON.stringify({ at, kind: "task", from: `${rel(pf)}#${id}`, to: rel(dir), session: parent_url, ...(module ? { module } : {}), by, git: false }) + "\n");
	return { from: moved_from, to: url, file: nf };
}

/* ASK 1 (ask1-origin, 2026-11-03): a task's `from` (who or what asked, here `{prompt, sentence}` for a voice-filed task) and `text`
 * (the raw words), read straight off disk — never through Task.FIELDS, so a plain task's `text` need not be a recognized field to
 * travel. Scans every line that addresses `id` (a `tasks.add`, a bare `{"tasks":{id:…}}`, or a bare `{"id":…}`) and keeps the last
 * value of each key written, the same "last line wins" rule replay uses. Returns {from, text} (either may be undefined), or null
 * when `id` is never addressed. Called before a handoff moves the task (Agents.js spawn()), so Servex's own first-turn line can
 * quote the owner's words instead of only a path. */
export function task_origin(from, id){
	const pf = record_file(from);
	if (!pf || !fs.existsSync(pf)) return null;
	let out = null;
	for (const l of parse_lines(pf)){
		const adds = is_plain(l.tasks) ? [].concat(l.tasks.add ?? []).filter(a => is_plain(a) && a.id === id) : [];
		const bodies = [...adds, ...(is_plain(l.tasks) && is_plain(l.tasks[id]) ? [l.tasks[id]] : []), ...(is_plain(l[id]) ? [l[id]] : [])];
		for (const b of bodies){
			if (b.from === undefined && b.text === undefined) continue;
			out = { ...out, ...(b.from !== undefined ? { from: b.from } : {}), ...(b.text !== undefined ? { text: b.text } : {}) };
		}
	}
	return out;
}

/* Requests are logged items (Servex/agents/doc/messaging.md). After a write: each new request goes to its receiver, and each
 * request this write completed goes back to whoever asked (`from`), with its outcome. A completion is a `complete` line on a nested
 * child ({"<id>": {"complete": …}}, or a target of [<id>]), or on a request that has its own folder (the file's own root). */
function notify_requests(live, at, body, requests, by){
	for (const r of requests) if (hooks.requested && r.to) Promise.resolve(hooks.requested(r)).catch(() => {});   // a log with no agent (a VS Code tab's session) has nobody to tell
	if (!hooks.answered) return;
	const done = [];
	if (at.target.length && body.complete !== undefined) done.push(walk(live, at.target));
	else if (!at.target.length){
		if (body.complete !== undefined) done.push(live);
		for (const [k, v] of Object.entries(body)) if (is_plain(v) && v.complete !== undefined) done.push(live._tasks?.find(k));
	}
	for (const t of done){
		const from = t?.get_one("from");
		// `from` is overloaded (ask1-origin, 2026-11-03): the asker's agent id for a request (always a string), but also a plain
		// object ({prompt, sentence}) on a voice-filed task. Only a string can ever be a "who asked" — an object is never the asker,
		// never a notice target, and must never reach hooks.answered as `to` (it would fail silently or notify the wrong thing).
		if (typeof from !== "string" || from === by || from === "owner" || t.state !== "complete") continue;   // the owner sees it on the page
		Promise.resolve(hooks.answered({ to: from, by, id: t.id, title: t.get_one("title") ?? t.id, outcome: t.get_one("outcome") ?? null, path: t === live ? (live.get_one("path") ?? app_path(path.dirname(at.file))) : app_path(path.dirname(at.file)) })).catch(() => {});
	}
}

// Node's resolver for Task.from_ref: an app path -> that folder's parsed task.jsonl, or null. While a root is being replayed, `collect` gathers every child file it read.
let collect = null;
const sig = file => { try { const st = fs.statSync(file); return `${st.size}:${st.mtimeMs}`; } catch { return "none"; } };
/* RECOMPUTE ONLY WHAT CHANGED: a child record's parsed lines are kept by file and reused while the file keeps the same size and mtime, so
 * reading a session re-reads and re-parses only the child files that changed. Each replay still builds fresh task objects from those lines
 * (a cached object would get the parent's lines addressed to it applied again), and every total is computed on read. */
const parsed = new Map();
function lines_of(file){
	const s = sig(file), hit = parsed.get(file);
	if (hit && hit.sig === s) return hit.lines;
	const lines = parse_lines(file);
	if (parsed.size > 4000) parsed.clear();   // bounded: a long-lived Servex never holds every child file it ever read
	parsed.set(file, { sig: s, lines });
	return lines;
}
export function link_refs(Task){
	Task.session_resolver ??= ref => { const dir = path.resolve(PUBLIC, String(ref ?? "").replace(/^[\/]+/, "")); return dir.startsWith(PUBLIC + path.sep) && path.basename(SessionRecord.file(dir) ?? "") === "session.jsonl"; };   // Task.children: does this folder hold a session record
	Task.resolver ??= ref => {
		const dir = path.resolve(PUBLIC, String(ref).replace(/^[\/]+/, ""));
		if (!dir.startsWith(PUBLIC + path.sep)) return null;
		const file = SessionRecord.log_file(dir) ?? path.join(dir, "task.jsonl");
		collect?.push([file, sig(file)]);
		return fs.existsSync(file) ? lines_of(file) : null;
	};
}

/* ONE LIVE INSTANCE PER FILE (plan, Amendments 4): the root is replayed once into `Item.Store.for(url)` and every later call on the
 * path reaches that same object. It is advanced with the line the tool just wrote (the same replay_line a browser's Store.read runs),
 * never re-read, unless the file (or a child file it replayed) changed on disk from outside: size/mtime differ -> replay again. */
const LIVE_CAP = 1000;   // live roots kept at once: now that every page gets one, a long-lived Servex would otherwise keep every page it ever wrote
function live_root(Class, file){
	const url = file_url(file), all = Class.Store.instances, store = Class.Store.for(url);
	if (all){ all.delete(url); all.set(url, store); }   // most recently used last
	if (all?.size > LIVE_CAP) for (const [k] of all){ if (all.size <= LIVE_CAP * 0.9) break; all.delete(k); }   // the least recently used go cold: a later call replays
	if (store.host && store.sig === sig(file) && store.deps.every(([f, s]) => sig(f) === s)) return store.host;
	const deps = [];
	collect = deps;
	let root;
	try { root = Class.replay(parse_lines(file)); } finally { collect = null; }
	Object.assign(store, { host: root, sig: sig(file), deps, file, replaying: true });   // replaying: in node a root only ever replays lines (a page's {"file"} line then imports nothing, Jsonl.js)
	root.store = store;
	root.at_path = app_path(path.dirname(file));   // a session record has no `path` field: its cost is looked up by its folder
	return root;
}

// The line was appended; move the cached root forward with it and re-stamp the file's signature.
function advance(root, line){
	collect = root.store.deps;   // a {task} / {file} line reads a child file: watch it too
	try { root.replay_line(line); } catch (e) { root.store.host = null; throw e; } finally { collect = null; }
	root.store.sig = sig(root.store.file);
}

/* A line that would break replay is refused BEFORE it is written (a getter-only field in a child add, e.g. `commits`, once made a log
 * unreadable). The line is replayed on the live root first; a throw drops the cached root (it is half-changed) and the file never sees the line. */
class Refused extends Error {}
function try_line(root, line){
	collect = root.store.deps;
	try { root.replay_line(line); } catch (e) { root.store.host = null; throw new Refused(`this line would not replay (${e.message})`); } finally { collect = null; }
}

/* A row per child task: its state, and (2026-10-23, the session snapshot) what it cost and how long it ran, both computed from the
 * records (Task.cost reads the agents' logs through Task.cost_resolver; duration from the lines' own times). */
function row_of(t){
	const cost = Number(t.cost) || 0, ran_ms = typeof t.duration === "function" ? t.duration() : 0;
	return { id: t.id, title: t.get_one("title"), state: t.state, ...(cost ? { cost: Math.round(cost * 100) / 100 } : {}), ...(ran_ms > 0 ? { ran_ms } : {}),
		...(t.data?.completed_at ? { completed_at: t.data.completed_at } : {}), ...(t.state === "stopped" && t.data?.why ? { why: String(t.data.why).slice(0, 80) } : {}) };
}

// Every task in a tree, each once (a session's cost sums each task's own agents once, so nothing counts twice).
function every_task(list, out = []){ for (const t of list ?? []){ out.push(t); every_task(t._tasks, out); } return out; }

/* A repeated question links to its existing card instead of making a second one (ux/Dictate/doc/principles.md). This
 * mutates `node` IN PLACE: a nested `tasks.add` of type "Question" whose text normalizes to one already in `seen`
 * (pre-seeded with every Question already in the file, as `{id, from}`) is removed from the add list — never written
 * as a second card — and reported in `out` as `{id, existing, from}`, so the caller can both (1) tell the seat which
 * card to use and (2) write the actual link (`also_from`) onto the existing Question, for a view to draw a reference
 * back to it under the repeating Prompt. Everything else in the delta is untouched and still gets written normally.
 * SELF-LINK GUARD: a match is skipped (kept, written as a real card, never linked) when it is the same Prompt asking
 * itself again (`a.from === prior.from`) or the very same id (an idempotent retry, `a.id === prior.id`) — either way
 * linking would point a Question's `also_from` at the Prompt that already holds it, and a view would draw a
 * reference to the card on the very card that already shows it. A second, GENUINE repeat of the same text later in
 * the very same write still links to the first (kept entries are added to `seen` too), never both landing. */
function strip_duplicate_questions(node, seen, out = []){
	if (Array.isArray(node)) { for (const n of node) strip_duplicate_questions(n, seen, out); return out; }
	if (!is_plain(node)) return out;
	if (is_plain(node.tasks) && node.tasks.add !== undefined){
		const was_array = Array.isArray(node.tasks.add), list = [].concat(node.tasks.add), kept = [];
		for (const a of list){
			const text = is_plain(a) && task_type(a) === "Question" && typeof a.text === "string" ? norm_question(a.text) : null;
			const prior = text && seen.get(text);
			const self_link = prior && (prior.id === a.id || prior.from === (a.from ?? null));
			if (prior && !self_link){ out.push({ id: a.id, existing: prior.id, from: a.from }); continue; }
			if (text && !prior) seen.set(text, { id: a.id, from: a.from ?? null });
			kept.push(a);
		}
		if (kept.length !== list.length){
			if (!kept.length) { delete node.tasks.add; if (!Object.keys(node.tasks).length) delete node.tasks; }
			else node.tasks.add = was_array ? kept : kept[0];
		}
	}
	// An add that was only a repeat leaves its wrapper empty (e.g. `{"p-2":{}}` once `tasks` is gone): prune it here,
	// bottom-up — but ONLY a wrapper this pass itself just hollowed out (`out` grew while walking it), never a
	// pre-existing empty object the caller wrote on purpose (a bare verb call like `{pause:{}}`).
	for (const [k, v] of Object.entries(node)){
		const before = out.length;
		strip_duplicate_questions(v, seen, out);
		if (out.length > before && is_plain(v) && !Object.keys(v).length) delete node[k];
	}
	return out;
}
const norm_question = s => String(s ?? "").toLowerCase().replace(/[^\p{L}\p{N}\s]+/gu, "").replace(/\s+/g, " ").trim();
// Duck-typed, not imported (core/Task/Question.js would be a cycle from here): `phase` is a getter only Question defines.
const is_question = t => typeof t?.phase === "string";

/* What a task tree holds, by state: created (every task), started (it ran: start() stamped started_at, or it is past idle and not
 * stopped), complete and stopped. A task stopped before it ever ran is not started. */
function counts(list){
	const c = { created: list.length, started: 0, complete: 0, stopped: 0 };
	for (const t of list){ if (t.data?.started_at || !["idle", "stopped"].includes(t.state)) c.started++; if (t.state === "complete") c.complete++; if (t.state === "stopped") c.stopped++; }
	return c;
}

/* Child sessions as a tree: an agent whose parent is also in the list sits under it; each node has its own cost and its subtree total. */
export function nest_agents(agents){
	const by = new Map(agents.map(a => [a.id, { ...a, children: [] }])), roots = [];
	// A voice session's fast seat is counted under its smart seat (same parent_session); both keep parent "sessions" for events (Sessions.js).
	const smart = new Map([...by.values()].filter(a => a.role === "session-smart" && a.parent_session).map(a => [a.parent_session, a]));
	for (const a of by.values()){
		const seat = /^(session-fast|voice-assistant)$/.test(a.role) ? smart.get(a.parent_session) : null;
		(seat && seat !== a ? seat : by.get(a.parent))?.children?.push(a) ?? roots.push(a);
	}
	const sum = a => (a.total = r2(a.cost + a.children.reduce((s, k) => s + sum(k), 0)));
	roots.forEach(sum);
	return roots;
}
const r2 = n => Math.round(n * 100) / 100;

/* The session's own Claude cost and active time: the newest summary in its folder's cache.jsonl, which AISessionIndex keeps current from
 * the transcript (new bytes only; ai/AISession/AISession.js, verified against the SDK's billing). Stamped with where it read to. */
function own_cost(dir){
	// The file grows by a summary per index pass (4 MB for a long tab), so read back from its end until a summary line turns up.
	let m = null, at = null, fd = null;
	try {
		const file = path.join(dir, "cache.jsonl"), size = fs.statSync(file).size; fd = fs.openSync(file, "r");
		for (let n = 64 * 1024; !m; n *= 4){
			const len = Math.min(n, size), buf = Buffer.alloc(len); fs.readSync(fd, buf, 0, len, size - len);
			const line = buf.toString("utf8").split("\n").filter(l => l.startsWith('{"summary"')).at(-1);
			if (line){ const o = JSON.parse(line); m = o.summary; at = o.at; }
			if (len === size) break;
		}
	} catch {} finally { if (fd !== null) fs.closeSync(fd); }
	return m ? { usd: r2(m.usd ?? 0), parts: Object.fromEntries(Object.entries(m.usd_parts ?? {}).map(([k, v]) => [k, r2(v)])), active_ms: m.active_ms ?? 0, models: m.main_models ?? {},
		through: m.last_at ?? null, read_to: m.cursor?.main?.off ?? null, at } : null;
}

// One chat message, as `item()` answers it: `note_view` (ext/Chat/v3/placement.js, shared with the views, Law 6) gives the
// title/icon/content a card draws — content as its actual lines (a Ref's own label, not a bare count) — and `text` keeps the
// `said` fallback (a Prompt's words as dictated) the views don't need. `?? ""`, never `||`: a member with neither `text` nor
// `said` (an unregistered type, a core Ref) answers "", never the stringified word "undefined".
function message_view(m){
	const { title, icon, content } = note_view(m);
	return { id: m.id, type: m.wire(), by: m.by ?? null, at: m.at ?? null, text: String(m.said ?? m.text ?? "").slice(0, 300),
		...(title ? { title } : {}), ...(icon ? { icon } : {}), ...(content.length ? { content } : {}) };
}

/* A session's whole picture (2026-10-23, "session data, complete"; core/Session/readme.md, "What item() answers"):
 * its own cost (own_cost), its child sessions nested with their costs, the tasks' costs, its span, and task counts. */
export function session_state(task, tasks = []){
	// A task's cost is its folder's agents, so two tasks naming one folder (a task and its re-filed twin) count it once.
	const all = every_task(task._tasks), seen = new Set(), costed = all.filter(t => Number(t.cost) > 0 && !seen.has(t.get_one("path")) && seen.add(t.get_one("path")));
	const task_cost = costed.reduce((s, t) => s + t.cost, 0);
	// Its agents: those whose task is in its folder, and (by its uuid) those it spawned anywhere since it began.
	const dir = task.store?.file ? path.dirname(task.store.file) : null, uuid = /^[0-9a-f]{8}-/.test(task.id ?? "") ? task.id : null;
	const agents = dir ? (task.constructor.agents_resolver?.(dir, { session_id: uuid, since: task.first_at ? new Date(task.first_at).toISOString() : null }) ?? []) : [];
	/* THE THREE COSTS (session-is-a-task item 32): own, children = the sum of each child's total, total = own + children. Computed on read.
	 * Own is the tab's transcript (cache.jsonl), else, for a spawned agent's record, the agents whose task is this folder. Children come from the
	 * Session entries first (entry_children); an agent with no entry yet (not backfilled) still counts through the registry (`agents`), once. */
	const at = task.constructor.agents_at_resolver, counted = new Set();
	let own = dir ? own_cost(dir) : null;
	if (!own && dir && at){ const mine = at(app_path(dir)); mine.forEach(a => counted.add(a.id)); if (mine.length) own = { usd: r2(mine.reduce((s, a) => s + a.cost, 0)), agents: mine.map(a => a.id) }; }
	const entries = entry_children(task, at, counted);
	const unlinked = nest_agents(agents.filter(a => !counted.has(a.id))).map(a => ({ ...a, agent: a.id, linked: false }));
	const child_cost = entries.reduce((s, c) => s + c.total, 0) + unlinked.reduce((s, a) => s + (a.total || 0), 0);
	const biggest = costed.sort((a, b) => b.cost - a.cost).slice(0, 5).map(t => ({ id: t.id, title: t.get_one("title"), cost: r2(t.cost), state: t.state }));
	return { class: "Session", id: task.id, completion: task.completion, tally: task.tally(), progress: task.progress(), rates: task.rates(), first_at: task.first_at, last_at: task.last_at, span_ms: task.span_ms,
		cost: { total: r2((own?.usd ?? 0) + child_cost), own, children: r2(child_cost), tasks: r2(task_cost) },
		counts: { direct: counts(task._tasks ?? []), all: counts(all), children: { entries: count_entries(entries), unlinked: agents.filter(a => !counted.has(a.id)).length } },
		biggest, children: [...entries, ...unlinked], agents: agents.length,
		// Its own turns bucketed by the task open at the time (Task.attribute); null when no per-turn record exists (a VS Code tab today).
		by_task: (turns => turns.length ? task.attribute(turns) : null)(task.constructor.turns_resolver?.(uuid) ?? []), data: { ...task.data }, tasks,
		// The chat (core/Session/Chat): how many messages, and the last 20 (message_view, above); an older one is read by id
		// through the query path (`walk_queries`'s "messages" branch, below) — the whole list is already in memory, so a lookup
		// by id costs nothing extra over this slice.
		...(task._messages?.length ? { messages: { count: task._messages.length, last: task._messages.messages.slice(-20).map(message_view) } } : {}) };
}

/* The child sessions as a tree, from the entries (Task.sessions_below: a Session entry at any depth of the task tree, under its cause).
 * Each: its own cost (the agents whose task is its folder; `counted` collects their ids so the registry fallback never counts them again),
 * its own children the same way, and its total. Rows keep the registry rows' shape (id, state, role, session_id, cost, total, children). */
function entry_children(node, at, counted){
	return node.sessions_below().map(kid => {
		const p = kid.get_one("path"), spawn = kid.get_one("spawn") ?? null, mine = (at?.(p) ?? []).filter(a => !counted.has(a.id));
		mine.forEach(a => counted.add(a.id));
		const cost = r2(mine.reduce((s, a) => s + a.cost, 0)), children = entry_children(kid, at, counted);
		return { id: kid.id, title: kid.get_one("title") ?? kid.id, state: kid.state, path: p, linked: true,
			agent: spawn?.agent ?? kid.get_one("agent") ?? mine[0]?.id ?? null, role: spawn?.role ?? kid.get_one("role") ?? null,
			session_id: spawn?.session_id ?? kid.get_one("session") ?? null, spawn, cost, total: r2(cost + children.reduce((s, c) => s + c.total, 0)), children };
	});
}
const count_entries = list => list.reduce((n, c) => n + 1 + count_entries(c.children), 0);

function task_state(Task, task){
	const tasks = [...(task._tasks ?? [])].map(row_of);
	if (Task.name === "Process") return { class: "Process", process: task.process, state: task.state, step: task.step?.id ?? null, next: task.next(), completion: task.completion, data: { ...task.data }, tasks: [...(task._tasks ?? [])].map(t => ({ id: t.id, title: t.get_one("title"), state: t.state, outcome: t.get_one("outcome") ?? null })) };
	if (Task.name === "Session") return session_state(task, tasks);
	// A task an agent works (its record names the session): that agent's turns bucketed by the subtask open at the time (Task.attribute).
	const sid = task.session, turns = sid && Task.turns_resolver ? Task.turns_resolver(sid) : [];
	return { class: "Task", state: task.state, completion: task.completion, ...(turns.length && task._tasks?.length ? { by_task: task.attribute(turns) } : {}), data: { ...task.data }, tasks };
}

// The first task verb anywhere in a delta ({"tasks":{"<id>":{"start":{}}}} -> "start"), or null.
const TASK_VERBS = new Set(["start", "pause", "resume", "stop", "complete", "finish", "wait", "approve", "improve", "reject", "check"]);
function verb_in(delta){
	if (!is_plain(delta)) return null;
	for (const [k, v] of Object.entries(delta)){
		if (TASK_VERBS.has(k)) return k;
		const deeper = k === "add" ? null : verb_in(v);   // a new task's own fields are not a verb call
		if (deeper) return deeper;
	}
	return null;
}

/* HONEST COMPLETION (core/Task/doc/resolution.md, section 6): every complete/finish call in a delta, as its argument object.
 * A bare string or empty value counts as a call with no evidence. A new task's own fields ("add") are not a call. */
function complete_calls(delta, out = [], trail = []){
	if (!is_plain(delta)) return out;
	for (const [k, v] of Object.entries(delta)){
		if (k === "complete" || k === "finish") out.push({ args: v, trail });
		else if (k !== "add") complete_calls(v, out, k === "tasks" ? trail : [...trail, k]);
	}
	return out;
}
// The item a target (then a trail of child ids) names, walked level by level through each level's own get (hop, below); the deepest one found (a Question's own rules apply to it, not the session's).
function node_at(root, ...paths){
	let node = root, item = root;   // the deepest ITEM on the path (a List between two items is only passed through)
	for (const key of hops(paths.flat())){ node = hop(node, key); if (node === undefined) break; if (node instanceof Item) item = node; }
	return item;
}

/* THE ADDRESS IS A DOTTED PATH (ids-and-paths.md, DECIDED): "tasks.ui.tasks.c3", or the same as a list of hops. Each level takes the
 * next part with its OWN get (a property, a named List, a List's member; a subclass may look up its own way), never one walker that
 * knows every shape. An old id-only hop (a member named without its list) still resolves, through member(). */
const hops = path => [].concat(path ?? []).flatMap(k => String(k).split(".")).filter(Boolean);
function hop(node, key){
	if (node == null || typeof node !== "object") return undefined;
	const got = typeof node.get === "function" ? node.get(key) : undefined;
	if (got !== null && typeof got === "object") return got;
	return node.member?.(key) ?? undefined;
}
// One walker (cross-review finding 4): the root's own get takes the whole dotted path once, and each level hands the rest on
// (Item.get). Only when that finds nothing does it go hop by hop, so an old id-only hop still resolves through member().
function walk(root, path){
	const parts = hops(path);
	if (!parts.length) return root;
	const got = typeof root?.get === "function" ? root.get(parts.join(".")) : undefined;
	if (got !== null && typeof got === "object") return got;
	let node = root;
	for (const key of parts){ node = hop(node, key); if (node === undefined) return undefined; }
	return node;
}

// Same duck type Item.js itself uses to spot a List (List.js can't be imported here: a circular import with Item.js).
const is_list = node => !!node && Array.isArray(node.items) && typeof node.find === "function";

/* READ (requirements.md item 1): walk_path is `walk` above, but it never gives up silently — it answers WHERE it stopped,
 * so a typo'd path tells the caller what actually exists there instead of just `undefined`. */
function keys_at(node){
	if (is_list(node)) return [...node].map(i => i.id);
	if (node && typeof node.lists === "function") return [...Object.keys(node.data ?? {}), ...Object.keys(node.lists())];
	return [];
}
function walk_path(root, read){
	const parts = hops(read);
	let node = root;
	for (const key of parts){
		let next = hop(node, key);
		if (next === undefined && node instanceof Item){
			// A query the class lists (`static queries`: completion_score, tally, cost, …) is CALLED, the same as a `{"<query>":{}}` delta: no write, no line.
			if (node.constructor.queries?.includes(key)) next = walk_queries(node, { [key]: {} }).answer[key];
			else { const v = node.get?.(key); if (v !== undefined && v !== null) next = v; }   // a plain value: a title, a text
		} else if (next === undefined && is_plain(node) && key in node) next = node[key];   // inside a query's answer: {cost:{usd}} reads "cost.usd"
		if (next === undefined) return { why: `no such path: ${key}`, here: [...keys_at(node), ...(node instanceof Item ? node.constructor.queries ?? [] : [])] };
		node = next;
	}
	return { node };
}
// A List reads as rows (never the whole member objects — a long list would blow the 4 KB cap on its own); title is cut, never the full text.
function rows_of(list){
	const items = [...list];
	return { total: items.length, rows: items.map(i => ({ id: i.id, type: typeof i.wire === "function" ? i.wire() : (i.type ?? "item"), title: String(i.get_one?.("title") ?? i.get_one?.("label") ?? i.get_one?.("text") ?? i.title ?? i.label ?? i.text ?? "").slice(0, 80) })) };
}
// An Item reads as its own toJSON(), but every List it owns is rows_of(), never the raw member array toJSON() would give.
function read_value(node){
	if (is_list(node)) return rows_of(node);
	if (!node || typeof node.toJSON !== "function") return node;
	const json = node.toJSON();
	for (const [name, list] of Object.entries(node.lists?.() ?? {})) json[name] = rows_of(list);
	return json;
}
// ~4 KB: past it, a List's rows are cut (kept as rows, `total` stays the real count) rather than the answer growing without bound.
const READ_CAP = 4096;
function cap_read(value){
	if (JSON.stringify(value).length <= READ_CAP) return value;
	if (value && Array.isArray(value.rows)){
		let rows = value.rows;
		while (rows.length > 1 && JSON.stringify({ ...value, rows, truncated: true }).length > READ_CAP) rows = rows.slice(0, Math.ceil(rows.length / 2));
		return { ...value, rows, truncated: true, hint: "read a deeper path (a specific id) for the rest" };
	}
	return { truncated: true, hint: "read a deeper path for less", preview: JSON.stringify(value).slice(0, READ_CAP) };
}
// A client whose schema shows `args` as a string sends the object as JSON text (seen 2026-11-09: `tasks.add` made a task
// titled with the whole JSON). Text that parses to an object or array is that value; any other string stays a string
// (`remove: "c1"` takes an id).
function parse_args(args){
	if (typeof args !== "string" || !/^\s*[[{]/.test(args)) return args;
	try { const v = JSON.parse(args); return v !== null && typeof v === "object" ? v : args; } catch { return args; }
}

/* THE THREE VERBS (item-tool plan, merge 1, /live/plan/item-tool/): `get`/`set`/`call` each become exactly what today's
 * `delta`/`read` would have been, so everything below this function — validation, the write, replay — never sees a
 * difference. Returns {delta, read} (one of the two undefined) or {why} to refuse before anything is touched. */
function verbs_to_delta({ delta, read, get, set, call, args }){
	const vals = { delta, read, get, set, call }, given = Object.keys(vals).filter(k => vals[k] !== undefined);
	if (given.length > 1) return { why: `only one of ${given.join(", ")} in one call. Nothing was written.` };
	if (args !== undefined && call === undefined) return { why: "`args` is only for `call`. Nothing was written." };
	if (get !== undefined){
		if (typeof get !== "string") return { why: "`get` must be a dotted path (a string), the same as `read`. Nothing was written." };
		return { read: get };
	}
	if (set !== undefined){
		if (!is_plain(set)) return { why: "`set` must be an object of fields to change, e.g. {\"title\": \"Plans\"}. Nothing was written." };
		return { delta: set };
	}
	if (call !== undefined){
		if (typeof call !== "string" || !call.trim()) return { why: "`call` must be a dotted path to a method, e.g. \"tasks.add\". Nothing was written." };
		const parts = hops(call), method = parts.pop();
		if (!method) return { why: "`call` must be a dotted path to a method, e.g. \"tasks.add\". Nothing was written." };
		return { delta: nest(parts, { [method]: args !== undefined ? parse_args(args) : {} }) };
	}
	return { delta, read };   // neither given: today's delta/read, unchanged
}

// A delta that only reads is refused before anything is written (requirements.md item 2): `get`/`find`/`toJSON`/`walk`/`root`/
// `contains`/`member`/`locate` as a KEY, at any depth — the item tool's own write-only contract, not a method allowlist.
const READ_ONLY_KEYS = new Set(["get", "find", "toJSON", "walk", "root", "contains", "member", "locate"]);
function find_readonly_key(delta){
	if (!is_plain(delta)) return null;
	for (const [k, v] of Object.entries(delta)){
		if (READ_ONLY_KEYS.has(k)) return k;
		const deeper = find_readonly_key(v);
		if (deeper) return deeper;
	}
	return null;
}

/* A task that completes with caveats tells its parent: one line on the parent's log (the session or task SessionRecord.parent_log finds),
 * naming the task and what was asked and not done. Returns the log written, or null. */
export function tell_parent_caveats(task_dir, caveats, by = "node"){
	const list = [].concat(caveats ?? []).filter(c => String(c ?? "").trim());
	if (!list.length) return null;
	const log = SessionRecord.parent_log(task_dir);
	if (!log) return null;
	write_line(log, { note: { id: "caveats-" + path.basename(task_dir), msg: `${app_path(task_dir)} completed with caveats: ${list.join("; ")}` }, by, ts: now() }, true);
	return log;
}

/* QUERIES (class `static queries`): a delta whose keys are all queries runs them and writes nothing. `{"cost":{}}`, `{"summary":{}}`,
 * and into a child by `target` or by id: `{"tasks":{"<id>":{"cost":{}}}}` or `{"<id>":{"cost":{}}}`. A query's value is its argument:
 * {} / true / null = none, an array = the arguments, any other object = one argument. */
function query_args(arg){ return Array.isArray(arg) ? arg : is_plain(arg) && Object.keys(arg).length ? [arg] : []; }
// A Session's queries are answered here, from session_state (its one picture), because its cost needs node: own_cost reads cache.jsonl.
// `completion` is the one tally every Task-family node answers: its tasks' current states and the number computed from them.
const TALLY = n => ({ stopped: 0, ...n.progress(), completion: n.completion, ...(n.tally ? { tally: n.tally() } : {}) });
const NODE_QUERIES = { Session: { progress: n => n.progress(), cost: n => session_state(n, []).cost, children: n => session_state(n, []).children, summary: n => session_state(n, []) } };
function walk_queries(node, delta, trail = "", out = { answer: {}, queried: false, other: [], set: [] }){
	const into = (kid, sub, here, put) => { const r = walk_queries(kid, sub, here); out.queried ||= r.queried; out.other.push(...r.other); out.set.push(...r.set); if (r.queried) put(r.answer); };
	for (const [key, arg] of Object.entries(delta)){
		const here = trail ? `${trail}.${key}` : key;
		const node_query = NODE_QUERIES[node.constructor.name]?.[key] ?? (key === "completion" && node.constructor.queries?.includes(key) ? TALLY : null);
		if (key === "summary" && is_plain(arg) && "card" in arg){ out.other.push(here); continue; }   // {summary:{card,text}} is the voice assistant's LINE (ux/Dictate/doc/voice-assistant.md), not the summary query
		if (node_query || node.constructor.queries?.includes(key)){
			out.queried = true;
			if (typeof arg === "string" || typeof arg === "number" || arg === false){ out.set.push(here); continue; }   // a value is an attempt to SET a read-only key
			if (node_query){ out.answer[key] = node_query(node); continue; }
			const v = node[key];
			out.answer[key] = typeof v === "function" ? v.apply(node, query_args(arg)) : v;
		} else if (key === "tasks" && is_plain(arg) && !LIST_VERBS.some(v => v in arg)){
			for (const [id, sub] of Object.entries(arg)){
				const kid = is_plain(sub) ? node._tasks?.find(id) : null;
				if (kid) into(kid, sub, `${here}.${id}`, a => ((out.answer.tasks ??= {})[id] = a));
				else out.other.push(`${here}.${id}`);
			}
		// A chat message read by id (`{"messages":{"<id>":{}}}`, bare — a message has no other query to ask): the list is
		// already fully in memory (`session_state`'s own `.last` only slices the answer, never the store), so one older than
		// the last 20 costs nothing extra to find. Anything but an EMPTY `sub` is a write (a title, a content add, …), not a
		// query — left to `out.other` so it still runs as one, the same way an unrecognized `tasks.<id>` sub-key does.
		} else if (key === "messages" && is_plain(arg) && !LIST_VERBS.some(v => v in arg) && node._messages){
			for (const [id, sub] of Object.entries(arg)){
				const kid = is_plain(sub) && !Object.keys(sub).length ? node._messages.find(id) : null;
				if (kid){ out.queried = true; (out.answer.messages ??= {})[id] = message_view(kid); }
				else out.other.push(`${here}.${id}`);
			}
		} else if (is_plain(arg) && node._tasks?.find(key)) into(node._tasks.find(key), arg, here, a => (out.answer[key] = a));
		else out.other.push(here);
	}
	return out;
}
const LIST_VERBS = ["add", "remove", "move", "order", "clear"];

// null = not a query delta (run it as a change); {ok:false} = a mix, refused; else the answer. Nothing here writes.
function ask(root, target, delta){
	const node = walk(root, target);
	if (!node) return { ok: false, why: `no "${hops(target).join(".")}" under this path to ask` };
	if (!(node instanceof Item)) return null;   // a List: nothing to query, the delta is its verbs
	const r = walk_queries(node, delta);
	if (!r.queried) return null;
	if (r.set.length) return { ok: false, why: `${r.set.join(", ")} ${r.set.length > 1 ? "are queries" : "is a query"}: ${r.set.length > 1 ? "they only read" : "it only reads"} and cannot be set (give {} or an argument object). Nothing was written.` };
	if (r.other.length) return { ok: false, why: `this delta asks (${Object.keys(r.answer).join(", ")}) and also changes (${r.other.join(", ")}). A delta either asks or changes: send two calls. Nothing was written.` };
	return { ok: true, answer: r.answer };
}

function refusal(why, Class){
	const d = describe_class(Class);
	return { ok: false, why, exists: [...d.methods.map(m => m.name), ...new Set([...d.fields, ...(KEYS[Class.name] ?? [])])] };
}

// Task and Session: a top-level key must be a public method, a known field, or an existing child.
function validate(Task, task, delta){
	const known = new Set([...Task.describe().fields, ...(KEYS[Task.name] ?? []), "folder"]);
	for (const key of Object.keys(delta)){
		if (key === "help") continue;
		if (key.startsWith("_")) return refusal(`"${key}" starts with _ (private)`, Task);
		if (typeof task[key] === "function" || known.has(key) || task.get(key) !== undefined || task.member?.(key) !== undefined) continue;   // member: a child by id (get() no longer searches lists)
		return refusal(`"${key}" names no method, field or child of ${Task.name}`, Task);
	}
	return null;
}

/* A page line is tried on a REAL Page before it is written: a private key or a part type nobody registered is refused, and the page's own
 * log plus the new line must replay. Only `part-*` types are checked: a page also holds plain data typed "card", "note", "request", "task"…
 * (in use today), which no class claims. Returns {ok:false, why} or null. */
function bad_page_delta(Page, node, trail = ""){
	if (Array.isArray(node)) { for (const n of node){ const why = bad_page_delta(Page, n, trail); if (why) return why; } return null; }
	if (!is_plain(node)) return null;
	for (const [key, value] of Object.entries(node)){
		if (key.startsWith("_") || key === "constructor" || key === "prototype") return `"${trail}${key}" is private (keys starting with _ are never written)`;
		if (key === "type" && typeof value === "string" && value.startsWith("part-") && !Page.types.has(value)) return `unknown part type "${value}" (the part types are: ${Page.PART_TYPES.join(", ")})`;
		const why = bad_page_delta(Page, value, `${trail}${key}.`);
		if (why) return why;
	}
	return null;
}
async function page_refusal(at, delta){
	const Page = await page_class();
	if (!Page) return null;   // a broken Page degrades the check, never the tool
	// Only the schema here: whether the line replays is tried on the page's live root when it is written (put() in run_item_now),
	// never by replaying the whole page plus the line.
	const why = bad_page_delta(Page, delta);
	return why ? { ok: false, why: `${why}. Nothing was written.` } : null;
}

/* A key reached inside a List (`content`, `pages`, …) must be one of ITS OWN verbs OR an existing member's id — never an
 * arbitrary field (review, mastermind-page-design, 2026-11-06): `{"content":{"text":"x"}}` names no verb and no card "text";
 * `{"content":{"nope":{"text":"x"}}}` names no card "nope". Both used to write a line that did nothing on a real replay:
 * Item/List's own apply() is deliberately forgiving (an unrecognised key is just stored as a plain FIELD ON THE LIST ITSELF,
 * never a warn or a throw — the "replay never crashes" rule page_refusal's own comment relies on), so `try_line` never
 * caught it either. "A verb" is `List.is_verb(list, key)` (List.js), never a hardcoded five here: a LivePage card's own
 * content is a LiveContent (public/live/LiveContent.js, a List subclass with its own `remove`/`clear` overrides), so this
 * must agree with `List.js`'s own `set_one` about what counts as that list's verb, not just the base five (page-design
 * review, 2026-11-07). Checked against the LIVE node (after `page_refusal`'s structural, class-only pass), so an existing
 * card id answers true even though bad_page_delta alone cannot know it. Walks into an Item's own List fields the same way
 * (`node.get(key)`); a plain data key on an Item (not a List) is left alone — Page already allows arbitrary fields there. */
function bad_list_delta(node, delta, trail = ""){
	if (!is_plain(delta)) return null;
	if (node instanceof List){
		for (const [key, value] of Object.entries(delta)){
			// `after` can ride BESIDE `add` at this same level, not only nested inside it (List.add: "`after` can arrive
			// two ways: the live two-argument form… or `is_plain(x) ? x.after : undefined`"; real usage, public/live/lab/
			// page.jsonl line 15), and its value is a position (an id, or null for "first"), never itself a card to find.
			if (List.is_verb(node, key) || key === "after") continue;
			const member = node.find?.(key);
			if (member === undefined) return `"${trail}${key}" is not a list verb (${Object.keys(node.constructor.callable ?? { add: 1, remove: 1, move: 1, order: 1, clear: 1, set: 1 }).join(", ")}) and not an existing card in this list`;
			const why = bad_list_delta(member, value, `${trail}${key}.`);
			if (why) return why;
		}
		return null;
	}
	for (const [key, value] of Object.entries(delta)){
		if (!is_plain(value)) continue;
		const target = typeof node?.get === "function" ? node.get(key) : undefined;
		if (target instanceof Item || target instanceof List){
			const why = bad_list_delta(target, value, `${trail}${key}.`);
			if (why) return why;
		}
	}
	return null;
}

// A new folder is one more line in its parent's files.jsonl, through ModuleLog (a failure here never fails the write).
async function record_new_folder(parent, name){
	try { (await import("../../Server/ModuleLog.mjs")).default.record(parent, `${name}/page.js`); } catch {}
}

/* `{"folder":"<child id>"}`: a nested subtask gets its OWN folder on demand. The child's line 1 carries its current data; the parent
 * records {"file":"<id>/task.jsonl"} and replay swaps the nested child for that file. A child with subtasks of its own is refused (give those a folder first). */
async function give_folder(root, at, ids, ctx){
	const parent_dir = path.dirname(at.file), made = [], by = ctx.caller ?? "agent";
	for (const id of [].concat(ids)){
		const kid = root._tasks?.find(String(id));
		if (!kid) return { why: `"${id}" is not a subtask of this task` };
		if ([...(kid._tasks ?? [])].length) return { why: `"${id}" has subtasks of its own; give them folders first` };
		const slug = slug_of(kid.id), dir = path.join(parent_dir, slug);
		if (fs.existsSync(dir)) return { why: `${app_path(dir)} already exists` };
		if (root.data.path === undefined){   // the parent must know where it lives for the {"file"} line to resolve
			const own = { path: app_path(parent_dir), by, ts: now() };
			write_line(at.file, own, true);
			advance(root, own);
		}
		write_line(path.join(dir, "task.jsonl"), { id: kid.id, path: app_path(dir), parent: root.data.path, set: { ...kid.data, path: app_path(dir) }, by, ts: now() }, true);
		fs.writeFileSync(path.join(dir, "page.js"), PAGE_JS);
		const line = { file: `${slug}/task.jsonl`, by, ts: now() };
		write_line(at.file, line, true);
		advance(root, line);
		await record_new_folder(parent_dir, slug);
		made.push({ id: kid.id, path: app_path(dir) });
	}
	return { made };
}

/* templates.md: Servex sets this to `file => task_loop.launch(file)`; run_item calls it right after an `approve` line lands. */
export const hooks = {
	approved: null,
	changed: null,     // Servex sets it to `file => process_runner.step(file)` (a process moves on after any write)
	requested: null,   // requested/answered: Servex sends the one-line notices (Servex/agents/doc/messaging.md, "Requests are logged items")
	answered: null,
	prompted: null,   // Servex: an owner Prompt landed on a session page -> PromptTasks files its asks (Servex/agents/PromptTasks.js)
};

/* THE ONE ENTRY POINT for a raw line (data-shapes plan step 1d; core/Item/RecordWriter.js is the caller's side). Every line bound for a
 * record file that is not an item-tool verb ends here: a hook's, LogLine's (append.mjs, the `log` tool, dir_log), a browser tab's
 * page.jsonl line. Each line is applied to the file's live root first, when one is warm, then appended, and the root's signature is
 * moved past it, so the next item() call does not replay the whole file. A cold file is only appended: its first read replays it.
 * Skipped: a line already in the tail under its `by` and `ts` (the caller's fallback won the race). Refused, nothing written: a
 * line that would not replay (it would make the log unreadable), and a page line its schema refuses (what Append.js refused).
 * Answers {ok, written, skipped, refused: [{i, why}]}. F1 moves this function, unchanged, to the project's dev server. */
export function record_lines(file, lines){
	const out = { ok: true, written: 0, skipped: 0, refused: [] };
	const fresh = new Set(RecordWriter.fresh(RecordWriter.tail_sync(fs, file), lines, { strict: true }));
	const store = Task.Store.instances?.get(file_url(file));   // live_root's own map: warm only if an item() call read it
	for (const [i, line] of lines.entries()){   // `i` names the caller's own line in a refusal
		if (!fresh.has(line)){ out.skipped++; continue; }
		if (!is_plain(line)){ out.refused.push({ i, why: "a line is one object" }); continue; }
		// Two checks, same ones the item() tool's own write path runs (page_refusal/bad_page_delta): the generic
		// jsonl-schema shape (page.jsonl is "open" — an unknown key is plain data, by design), THEN whether the line
		// would hold up on a real Page (a private key, or a part type nobody registered). Before this fix, only the
		// first ran here: a raw line (a browser tab's own post, or append.mjs) skipped bad_page_delta entirely, so
		// a line the item() tool refuses (item_tool.test.mjs, "part-nope is refused") landed in the file unrefused.
		if (path.basename(file) === "page.jsonl"){
			let why = null; try { why = check(file, line); } catch {}
			if (!why && PAGE_PRELOADED) try { why = bad_page_delta(PAGE_PRELOADED, line); } catch {}
			if (why){ out.refused.push({ i, why }); continue; }
		}
		let warm = store?.host && store.sig === sig(file) && store.deps.every(([f, s]) => sig(f) === s) ? store.host : null;
		// A page line the browser wrote and its schema passed is kept even when node's live Page cannot apply it (a part only the browser
		// registers): the warm root is dropped (try_line does that) and the next read replays the file. A task line is still refused.
		if (warm) try { try_line(warm, line); } catch (e) { if (path.basename(file) !== "page.jsonl"){ out.refused.push({ i, why: e.message }); continue; } warm = null; }
		write_line(file, line, true);
		if (warm) warm.store.sig = sig(file);
		out.written++;
	}
	if (out.refused.length) out.ok = out.written > 0 || out.skipped > 0 ? "partly" : false;
	return out;
}

// In Servex every LogLine write to a record file goes through record_lines (the `log` tool, dir_log), synchronously, as before.
LogLine.writer ??= (file, lines) => record_lines(file, lines);

/* THE DOOR, POST /api/item (Servex.js), and the shape F1 keeps: {path, delta, target?, ts?} is one item-tool verb (a tab's button);
 * {path, lines} is raw lines for record_lines. `root` (node callers send theirs) must be this checkout's: another checkout's post is
 * answered {stubbed}, so its caller appends to its own file and nothing lands in this tree. */
// A HEADLESS CHROME CALLER IS NOT THE OWNER (door-notify, 2026-12-07): Playwright's default UA names
// "HeadlessChrome" (and `headless=new`'s "Headless" with the real Chrome token), so an agent's own
// ui-test write stamps `by:"headless"`, never `"owner"` — the owner never drives a headless tab.
// Server-side, no client change: Server/review.mjs and ui-test's own probes use Playwright's default UA.
const HEADLESS_UA = /HeadlessChrome|Headless(?=.*\bChrome\/)/i;
export function door_caller(ua){ return HEADLESS_UA.test(String(ua ?? "")) ? "headless" : "owner"; }

export async function serve_item(body = {}, ctx = {}){
	const { path: bare, target, delta, lines, ts, client, root } = body;
	if (root && path.resolve(root, "public").toLowerCase() !== PUBLIC.toLowerCase()) return { ok: true, stubbed: true, via: "another checkout" };
	const url = origin_path(bare, ctx.origin);
	if (typeof url !== "string") return { ok: false, why: "body must be {path, delta} or {path, lines}" };
	if (Array.isArray(lines)){
		const at = await resolve(url, [], true);
		if (!at || at.why) return { ok: false, why: at?.why ?? `"${url}" is not a file under public/` };
		if (!RecordWriter.is_record(at.file)) return { ok: false, why: `${path.basename(at.file)} is not a record file` };
		return record_lines(at.file, lines);
	}
	if (!delta || typeof delta !== "object") return { ok: false, why: "body must be {path, delta} or {path, lines}" };
	// Fix 2 (fixes.md, R1 interim): a tab's own `client` id, when it sent one, rides through to the twin check and the line itself.
	return run_item({ path: url, target, delta }, { caller: door_caller(ctx.ua), ...ctx, ...(typeof ts === "string" ? { ts } : {}), ...(typeof client === "string" ? { client } : {}) });
}

export async function run_item(args = {}, ctx = {}, alias = false){
	// A breadcrumb before each call and after a slow one (crumbs.log, only when Servex installed Crumbs): an agent's tool call never passes an
	// HTTP route, so this is what names an item call that held the event loop.
	const crumbs = globalThis.__crumbs, t = Date.now(), what = `${args.path ?? "(own page)"} ${is_plain(args.delta) ? Object.keys(args.delta).slice(0, 6).join(",") || "read" : args.delta == null ? "read" : typeof args.delta} by ${ctx.caller ?? ctx.agent ?? "?"}`;
	crumbs?.drop?.(`item> ${what}`);
	try { return await run_item_now(args, ctx, alias); }
	catch (e) { if (e instanceof Refused) return { ok: false, why: `${e.message}. Nothing was written.` }; throw e; }
	finally { const ms = Date.now() - t; if (ms > 1000) crumbs?.drop?.(`item< ${ms}ms ${what}`); }
}

/* D13 marks, read at the door: a delta may spell a call `start()` and a list item `#c3` (core/Item/doc/line-format.md). The tool's
 * own checks below know the bare spelling (verb names, ids), so the marks come off here and the line is written bare, as before;
 * core's own readers take both. Applies at every level of the delta, never to a value that is not an object key. */
function unmark_delta(delta){
	if (Array.isArray(delta)) return delta.map(unmark_delta);
	if (!is_plain(delta)) return delta;
	const out = {};
	for (const [key, value] of Object.entries(delta)){
		const bare = key.length > 2 && key.endsWith("()") ? key.slice(0, -2) : key.length > 1 && key.startsWith("#") ? key.slice(1) : key;
		out[bare in out ? key : bare] = unmark_delta(value);
	}
	return out;
}

/* A CARD IS A PAGE (2026-11-06, public/live/readme.md "Every card is a page"): a url with no record of its own, under a page that
 * has one, names a card on that page. /live/foo/ is the card "foo" in /live/page.jsonl; /live/s1/foo/ is foo inside the saved
 * screen s1. Each leftover segment is a list name on the node (`removed`) or a member of one of its lists, and becomes the hops to
 * it, so the line is written nested in the parent's file. If any segment names nothing there, nothing changes (the old answer: a
 * new page.jsonl at that url). Returns { file, hops } or null. */
async function card_at(file){
	if (path.basename(file) !== "page.jsonl" || fs.existsSync(file)) return null;
	let dir = path.dirname(file);
	if (["task.jsonl", "session.jsonl"].some(f => fs.existsSync(path.join(dir, f)))) return null;
	const segs = [];
	while (dir.startsWith(PUBLIC + path.sep) && !fs.existsSync(path.join(dir, "page.jsonl"))){ segs.unshift(path.basename(dir)); dir = path.dirname(dir); }
	const up = path.join(dir, "page.jsonl");
	if (!segs.length || !fs.existsSync(up)) return null;
	let node;
	try { node = live_root(await class_for(class_of(up) ?? "Page", up) ?? await page_class(), up); } catch { return null; }
	const hops = [];
	for (const seg of segs){
		if (Array.isArray(node?.items) && node.find(seg)){ hops.push(seg); node = node.find(seg); continue; }   // node is a List: seg is its member
		const lists = typeof node?.lists === "function" ? node.lists() : {};
		if (lists[seg]){ hops.push(seg); node = lists[seg]; continue; }
		const hit = Object.entries(lists).find(([, l]) => l.find(seg));
		if (!hit) return null;
		hops.push(hit[0], seg); node = hit[1].find(seg);
	}
	return { file: up, hops };
}

async function run_item_now({ path: url, target, delta, read, get, set, call, args } = {}, ctx = {}, alias = false){
	const used_verb = get !== undefined ? "get" : set !== undefined ? "set" : call !== undefined ? "call" : null;
	const verbs = verbs_to_delta({ delta, read, get, set, call, args });
	if (verbs.why) return { ok: false, why: verbs.why };
	({ delta, read } = verbs);
	url ??= own_page(ctx);
	delta = unmark_delta(delta);
	let caller_log = ctx.caller_log ?? null;
	try { caller_log ??= ctx.resolve_log?.(ctx.caller) ?? null; } catch { caller_log = null; }   // a broken resolver never breaks the call
	if (target !== undefined) target = hops(target);   // a dotted target is its hops: the line is still written nested
	const is_read = delta === undefined || (is_plain(delta) && Object.keys(delta).length > 0 && Object.keys(delta).every(k => SESSION_QUERIES.includes(k)));
	let at = await resolve(url, target, true, { create: !is_read });
	if (!at || at.why) return { ok: false, why: at?.why ?? `"${url}" is not a page under public/` };
	const card = await card_at(at.file);
	if (card) at = { file: card.file, target: [...card.hops, ...at.target] };
	// A session route's file is its page.jsonl (cards, tabs). A READ or a query there asks about the session itself, so it reads the record
	// beside it, session.jsonl: cost, span, children, counts (core/Session/readme.md, "What item() answers"). Writes still go to the page.
	const routed = SESSION_ROUTE.exec(String(url ?? "")), dated = DATED_SESSION.exec(String(url ?? ""));
	const session_url = (routed && !/^\d{4}$/.test(routed[1])) || (dated && !(dated[2] ?? "").replace(/\//g, ""));   // /sessions/<id>/ or the dated folder itself, never a subpage
	if (session_url && !at.target.length && path.basename(at.file) === "page.jsonl" && is_read){
		const dir = path.dirname(at.file), record = path.join(dir, "session.jsonl");
		// An older folder has no record yet (page.jsonl, cache.jsonl, index.json only): a query asks for it, so it gets the one-line record a tab gets, never a `{"summary":{}}` line in the page.
		if (!fs.existsSync(record) && !fs.existsSync(path.join(dir, "task.jsonl")) && SessionRecord.is_session_dir(dir) && delta !== undefined){
			let id = null, born = null; try { ({ id, first_at: born } = JSON.parse(fs.readFileSync(path.join(dir, "index.json"), "utf8"))); } catch {}
			id ??= UUID.test(routed?.[1]) ? routed[1] : null;
			if (id) write_line(record, { session: { id, kind: "vscode-tab", at: born ?? now() }, by: "item (first query)" }, true);
		}
		if (fs.existsSync(record)) at = { file: record, target: [] };
		else if (delta !== undefined) return { ok: false, why: `"${url}" has no session record to answer ${Object.keys(delta).join(", ")}, and these keys are never written to its page. Nothing was written.` };
	}

	// Task verbs (a `tasks` key) on a session route belong to the session record, not its page: a `tasks.add` written to page.jsonl is an unknown field there and no process ever runs (2026-11-02). The dated folder already resolved this way (resolve_file).
	if (session_url && !at.target.length && path.basename(at.file) === "page.jsonl" && is_plain(delta) && "tasks" in expand_dots(delta) && fs.existsSync(path.join(path.dirname(at.file), "session.jsonl")))
		at = { file: path.join(path.dirname(at.file), "session.jsonl"), target: [] };

	// ONE LIVE ROOT PER FILE, for any class Item.types registers (a page, a task, a session, an improvements file): the class named on
	// line 1, else the one its file name implies. A Task-family root (tasky) also gets the task steps below; every root gets the same write.
	let kind = class_of(at.file), Class = await class_for(kind, at.file);
	if (!Class){ kind = FILE_CLASS[path.basename(at.file)] ?? "Page"; Class = await class_for(kind, at.file); }
	const Page = await page_class();
	const tasky = !!Class && (Class === Task || Class.prototype instanceof Task), paged = !!Class && (Class === Page || Class.prototype instanceof Page);
	if (Class) link_refs(await LOADERS.Task());   // references on a parent resolve to live children
	const root = () => live_root(Class, at.file);
	// A write needs the live root; a file the class cannot replay (a page whose lines need a browser) refuses the write, as before.
	const live_or_refuse = () => { try { return root(); } catch (e) { throw new Refused(`the ${paged ? "page" : "record"} would not replay (${e.message})`); } };
	const first_time = () => !told.has(`${ctx.caller}|${kind}`) && told.set(`${ctx.caller}|${kind}`, true);
	const state = () => tasky ? task_state(Class, root()) : !fs.existsSync(at.file) ? null : paged || !Class ? page_text(Class ? root : null, at.file, url) : root().toJSON();
	const extra = async () => alias ? {} : { ...(first_time() ? { instructions: await instructions_for(kind, Class) } : {}), state: state() };

	// SET/CALL (merge 1): a key or method name that doesn't belong, checked against the resolved class's own callable
	// surface (surface_of) and its lists — the same data `instructions.methods` gives, never a hardcoded list.
	if (used_verb === "set" && Class){
		const node = at.target.length ? node_at(live_or_refuse(), at.target) : live_or_refuse();
		// A dotted key ("tasks.x.priority") is checked at its LAST step, on the node its prefix reaches; a prefix that
		// does not resolve is left to today's write path, which refuses or creates exactly as the same delta would.
		for (const key of Object.keys(delta)){
			const parts = hops(key), last = parts.pop();
			const at_node = parts.length ? walk(node, parts) : node;
			if (parts.length && at_node === undefined) continue;
			const methods = new Set(surface_of(at_node?.constructor ?? Class).map(m => m.name));
			const lists = at_node && typeof at_node.lists === "function" ? at_node.lists() : {};
			if (lists[last]) return { ok: false, why: `"${key}" is a list; use call: "${key}.add" (or another of its verbs) to change it, set a field inside it with a dotted key ("${key}.<id>.<field>"), or get: "${key}" to read it. Nothing was written.` };
			if (methods.has(last)) return { ok: false, why: `"${key}" is a method; use call: "${key}". Nothing was written.` };
		}
	}
	// Verbs the tool itself handles, not a class: `help`, `place` and `pages.add/rename/remove/promote` (apply_pages). A call
	// on one of them is the same delta and passes straight through (the docs-switch review, 2026-11-09, found them refused).
	const tool_verb = call && !at.target.length && (() => { const p = hops(call); return p.length === 1 ? ["help", "place"].includes(p[0]) : p.length === 2 && p[0] === "pages"; })();
	if (used_verb === "call" && Class && !tool_verb){
		const parts = hops(call), method = parts.at(-1), parent = parts.slice(0, -1);
		const base = at.target.length ? node_at(live_or_refuse(), at.target) : live_or_refuse();
		const node = parent.length ? walk(base, parent) : base;
		if (parent.length && node === undefined) return { ok: false, why: `no such path: "${parent.join(".")}". Nothing was written.` };
		const owner = node?.constructor ?? Class;
		if (owner?.queries?.includes(method)) return { ok: false, why: `"${method}" only reads; use get. Nothing was written.` };
		const methods = surface_of(owner).map(m => m.name);
		if (!methods.includes(method)) return { ok: false, why: `"${method}" is not a method on "${[...at.target, ...parent].join(".") || "this item"}". Known methods: ${methods.join(", ") || "(none)"}. Nothing was written.` };
	}

	// READ: `item({path, read:"a.b.c"})` writes nothing. It replays the SAME live root a write uses and walks the dotted
	// path one get() per step (walk_path reuses `hop`, the write path's own walker). Never together with `delta`.
	if (read !== undefined){
		if (delta !== undefined) return { ok: false, why: "`read` with a `delta` in the same call is refused. Nothing was written." };
		if (typeof read !== "string") return { ok: false, why: "`read` must be a dotted path (a string). Nothing was written." };
		const found = walk_path(live_or_refuse(), read);
		if (found.why) return { ok: false, read, why: found.why, here: found.here };
		return { ok: true, read, value: cap_read(read_value(found.node)) };
	}

	if (delta === undefined) return { ok: true, ...(await extra()), ...(alias ? { state: state() } : {}) };
	if (!is_plain(delta)) return { ok: false, why: "`delta` must be one object (a log line)" };
	const flat = expand_dots(delta);
	const bad_key = find_readonly_key(flat);
	if (bad_key) return { ok: false, why: `"${bad_key}" only reads; use read:"<path>". Nothing was written.` };
	if (Object.keys(flat).length === 1 && flat.help){
		told.set(`${ctx.caller}|${kind}`, true);
		return { ok: true, instructions: await instructions_for(kind, Class) };
	}
	if (tasky){ const asked = ask(root(), at.target, flat); if (asked) return asked; }
	else if (Object.keys(flat).length === 1 && "completion" in flat) return { ok: false, why: `no task record at "${url}" (${path.basename(at.file)} is not a session or task record), so there is no completion to answer. Nothing was written.` };
	// MOVE (design.md): {"<id>":{"move":{"to":url}}}, {"tasks":{"<id>":{"move":{"to":url}}}} or move on target [<id>]. Handled here, not written as a line.
	if (tasky){
		const mv = (id, v) => is_plain(v) && Object.keys(v).length === 1 && is_plain(v.move) ? { id, to: v.move.to } : null;
		const inner = is_plain(flat.tasks) && Object.keys(flat).length === 1 && Object.keys(flat.tasks).length === 1 ? Object.entries(flat.tasks)[0] : null;
		const asked = at.target.length === 1 ? mv(at.target[0], flat) : Object.keys(flat).length === 1 ? (inner ? mv(...inner) : mv(...Object.entries(flat)[0])) : null;
		if (asked && asked.id !== "tasks"){
			const r = await move_item({ from: app_path(path.dirname(at.file)), id: asked.id, to: asked.to, by: ctx.caller ?? "agent" });
			return r.why ? { ok: false, why: r.why } : { ok: true, moved: { from: r.from, to: r.to }, state: state() };
		}
	}
	if (tasky){ const node = node_at(root(), at.target); const no = validate(node?.constructor ?? Class, node ?? root(), flat); if (no) return no; }
	else if (paged){
		const no = await page_refusal(at, flat);
		if (no) return no;
		// `pages` has its own verbs (add/rename/remove/promote, checked by apply_pages below) — left out of this pass.
		const { pages: _pages_ignored, folder: _folder_ignored, ...list_check } = flat;
		const list_why = bad_list_delta(walk(root(), at.target) ?? root(), list_check);
		if (list_why) return { ok: false, why: `${list_why}. Nothing was written.` };
	}
	// A complete without evidence is refused BEFORE a line is written: a written line would replay as a recorded fact.
	if (tasky) for (const { args, trail } of complete_calls(flat)){
		const node = node_at(root(), at.target, trail), Own = node?.constructor ?? Class;
		const why = Own.completion_problem?.(args, node);
		if (why) return { ok: false, why };
	}

	// ONE WRITER, NO TWIN (RecordWriter.js): a post that brought its own `ts` is written once. If the caller's fallback already
	// appended it (this answer came too late), the line is in the file's tail under that `by` and `ts`: nothing more is written.
	const stamp = () => ctx.ts ?? now();
	// Fix 2 (data-shapes/design/fixes.md: a per-load client id in the twin key, R1 interim): `by` is "owner" for every tab, so
	// two tabs posting in the same millisecond used to collide here and the second was told `already` while nothing was
	// written (sync-protocol.md R1). A tab's own post carries its per-load `client` (RecordWriter.client()); `fresh()` keys
	// on `client|ts` when one is given, so two different tabs' same-ts writes no longer look like the same op. A caller with
	// no client (a hook, an agent) keeps the old `by|ts` key, unchanged.
	const client = typeof ctx.client === "string" ? ctx.client : undefined;
	if (ctx.ts && await RecordWriter.tail(at.file).then(tail => !RecordWriter.fresh(tail, [{ by: ctx.caller ?? "agent", ts: ctx.ts, ...(client ? { client } : {}) }]).length))
		return { ok: true, ids: [], line: null, already: true };

	// `pages` and `folder` are the keys the tool handles itself: a folder is made on disk (Subpages.js, give_folder).
	const { pages, folder, ...rest } = flat;
	const made = pages === undefined ? null : apply_pages(at, pages, url);
	if (made?.why) return { ok: false, why: made.why, done: made.done };

	const ids = [], homes = [], requests = [], by = ctx.caller ?? "agent";
	let merged = null;   // adds a class merged into an existing task (Improvements), reported in the answer
	let linked = null;   // ask7: a repeated Question, not written again — linked to the existing one instead (reported in the answer)
	let line = null, size;
	// Every write to a Task/Session goes through here: append the line, then advance the live root with it.
	const put = (l, own = true) => {
		const live = Class ? live_or_refuse() : null;   // root BEFORE the write: after it the file's size differs and root() would re-read
		if (live) try_line(live, paged ? structuredClone(l) : l);   // a copy for a page: its replay adopts what it adds, and l is still to be written
		try { size = write_line(at.file, l, own); } catch (e) { if (live) live.store.host = null; throw e; }
		if (live) live.store.sig = sig(live.store.file);
		line = l;
	};

	let body = pages === undefined && folder === undefined ? flat : rest;
	if (tasky && !at.target.length && is_plain(body.tasks) && body.tasks.add !== undefined){
		const { add, ...others } = body.tasks;
		// A REQUEST (the owner, 2026-10-22: logs over chat): a task added to another agent's task is a request to that agent. Node stamps
		// `from` on it, tells the receiver once, and tells the sender when it completes (hooks.requested / hooks.answered, below).
		const owner_agent = root().get_one("agent"), asker = ctx.caller && ctx.caller !== owner_agent && owner_agent ? ctx.caller : null;
		// Check everything first: a refused slug writes nothing at all.
		const plan = [];
		for (let a of [].concat(add)){
			if (typeof a === "string" && a.trim()) a = { title: a.trim() };   // a plain string is a task with that title (session-is-a-task, 2026-10-24); the line written is the object
			if (!is_plain(a)) return { ok: false, why: "`tasks.add` takes a title (a string) or an object (the new task's fields)" };
			const home = typeof a.process === "string" || Array.isArray(a.steps) ? await process_home(path.dirname(at.file), a) : path.basename(at.file) === "improvements.jsonl" ? null : task_home(path.dirname(at.file), a, ctx.module_root, url);   // an improvement nests in its folder's list (mastermind role readme)
			if (home?.why) return { ok: false, why: home.why };
			if (home?.taken) return { ok: false, why: `a task "${home.slug}" already exists under ${home.list.module}/tasks/; nothing was written. Use the id "${home.free}" (or a different title), or work on the existing one.`, suggest: home.free };
			// An agent-made id is the slug of the title (title_id, above: -2, -3 on a clash among siblings), else 8 random characters, redrawn on a clash.
			// An explicit id is kept, but a dot is refused (a dot is a path) and so is one a sibling already has.
			const taken = id => root()._tasks?.find(id) || plan.some(p => p.id === id);
			let id = home ? null : a.id !== undefined ? String(a.id) : title_id(a.title, taken) ?? Item.short_id();
			if (id && a.id === undefined) while (taken(id)) id = Item.short_id();
			if (id && id.includes(".")) return { ok: false, why: `an id never holds a dot ("${id}"): a dot is a path. Nothing was written. Leave the id out and one is made for you.` };
			if (id && a.id !== undefined && taken(id))
				return { ok: false, why: `this task already has a subtask "${id}"; nothing was written. Leave the id out (one is made for you), or change the existing one.` };
			// The same title twice is the same ask (a refinement goes into the existing task): refused, as the title-made id used to be.
			const same = !home && !Class.merges_same_title && typeof a.title === "string" && [...(root()._tasks ?? []), ...plan.map(p => ({ id: p.id, get_one: k => p.a[k] }))].find(t => Task.same_title(t.get_one("title"), a.title));
			if (same) return { ok: false, why: `this task already has a subtask titled "${a.title}" (id "${same.id}"); nothing was written. Change that one, or give a different title.`, existing: same.id };
			if (!home && tasky) try { const { type: _ty, data, ...fields } = a; Class.replay([{ tasks: { add: { type: task_type(a), ...data, ...fields, id } } }]); } catch (e) { return { ok: false, why: `this line would not replay (${e.message}). Nothing was written. Check the fields of "${id}".` }; }
			plan.push({ a: asker && a.from === undefined ? { ...a, from: asker } : a, home, id });
		}
		for (const { a, home, id } of plan){
			if (home){
				const h = home.process ? make_process(path.dirname(at.file), a, ctx, home) : make_child(path.dirname(at.file), a, ctx, home);
				homes.push(h); ids.push(h.id);
				if (asker) requests.push({ to: owner_agent, from: asker, id: h.id, title: a.title ?? h.id, path: h.path, own_folder: true });
				put({ task: h.path, by, ts: stamp(), ...(client ? { client } : {}) });
				await record_new_folder(path.dirname(home.dir), home.slug);
				// Step 16: the caller's own log gets the same reference (never the parent twice, never an error).
				if (caller_log && path.resolve(caller_log) !== path.resolve(at.file)) try { write_line(caller_log, line, true); } catch {}
				// ROOT TASK AS A REF IN THE CHAT (builder.md step 3): a task added at a session's own root also gets a Ref at the
				// bottom of session.messages, right after the line that created it — the chat list shows every root task without
				// duplicating it. Never for a nested task's own subtasks (at.target.length > 0 is some task, not the session).
				if (kind === "Session" && !at.target.length){ const keep = line; put(ChatWriter.ref_line({ url: h.path })); line = keep; }
			} else {
				// A subtask nests in this file: {"tasks":{"add":{…}}}, no folder.
				const { type: _t, data, ...fields } = a;
				ids.push(id);
				if (asker) requests.push({ to: owner_agent, from: asker, id, title: a.title ?? id, path: app_path(path.dirname(at.file)) });
				put({ tasks: { add: { type: task_type(a), ...data, ...stamp_ids(fields, ids), id } }, by, ts: stamp(), ...(client ? { client } : {}) });
				// A class whose list merges a repeated title (Improvements) made no new task: say which one it reinforced.
				if (Class.merges_same_title && !root()._tasks?.find(id)){
					ids.splice(ids.indexOf(id), 1);
					const into = [...(root()._tasks ?? [])].find(t => Task.same_title(t.get_one("title"), a.title));
					(merged ??= []).push({ title: a.title, into: into?.id ?? null, weight: into?.weight ?? null });
				} else if (kind === "Session" && !at.target.length){ const keep = line; put(ChatWriter.ref_line({ path: `tasks.${id}` })); line = keep; }
			}
		}
		const { tasks: _t, ...more } = body;
		body = Object.keys(others).length ? { ...more, tasks: others } : more;
	}
	if (folder !== undefined && tasky){
		const g = await give_folder(root(), at, folder, ctx);
		if (g.why) return { ok: false, why: g.why };
		homes.push(...g.made);
		size = size_of(at.file);
	}
	// A nested Question add is checked against every Question already in this file (session-wide: "a question asked
	// again in the same session links to the card that's already answered", principles.md). A duplicate is stripped
	// from `body` IN PLACE (never refused — every sibling line in the same delta still gets written) and the EXISTING
	// Question's own `also_from` grows the new Prompt's id, so a view can draw a reference back to it under the
	// repeating Prompt (ChatV3's `all_questions()`/`also_from` rendering).
	let stripped = [];
	if (tasky){
		const seen = new Map();
		for (const t of every_task(root()._tasks ?? [])) if (is_question(t) && typeof t.text === "string"){ const tx = norm_question(t.text); if (tx && !seen.has(tx)) seen.set(tx, { id: t.id, from: t.get_one("from") ?? null }); }
		stripped = strip_duplicate_questions(body, seen);
		for (const { id, existing, from } of stripped){
			const dup = every_task(root()._tasks ?? []).find(t => t.id === existing);
			const also = [...new Set([...(dup?.also_from ?? []), ...(from ? [from] : [])])];
			put({ [existing]: { also_from: also } }, true);
			(linked ??= []).push({ id, existing, from: from ?? null });
		}
	}
	let unchanged = null;
	// A write that was only a repeat (stripped above, nothing else in the delta) has nothing left to write: skip the
	// line entirely rather than appending a hollow `{"<id>":{}}` bookkeeping line for it.
	if ((pages === undefined && folder === undefined && !homes.length && !ids.length && !stripped.length) || Object.keys(body).length){
		// A verb that does nothing (refused from this state, or its child not found) is still written, but the answer says so.
		const verb = tasky && !at.target.length ? verb_in(body) : null;
		// Compared without the clocks: a running child's ran_ms (row_of) grows between the two reads, so it would always look changed.
		const steady = state => JSON.stringify(state, (k, v) => k === "ran_ms" || k === "span_ms" || k === "last_at" ? undefined : v);
		// A fingerprint without costs: the full picture (task_state) reads every agent's spend, twice per write.
		const print = t => ({ state: t.state, completion: t.completion, data: t.data, kids: every_task(t._tasks).map(k => [k.id, k.state, k.data]) });
		const was = verb ? steady(print(root())) : null;
		// The node the delta lands on, so a titled add sees its siblings (only when there is an add: building it costs a replay).
		let scope = null; if (JSON.stringify(body).includes('"add"')) try { scope = walk(root(), at.target) ?? null; } catch {}
		put(nest(at.target, { ...stamp_ids(body, ids, scope), by, ts: stamp(), ...(client ? { client } : {}) }), !!tasky);
		// THE REAL CHAT LIST (core/Session/Chat): a {place} with a cleaned text also updates that sentence's text on its Prompt, in place.
		if (kind === "Session" && !at.target.length && is_plain(body.place)) try { for (const m of [ChatWriter.place(root(), body.place), ChatWriter.move_line(root(), body.place)]) if (m){ const keep = line; put({ ...m, by, ts: stamp(), ...(client ? { client } : {}) }); line = keep; } } catch (e) { console.error(`item: a {place} was written but not mirrored into the chat list (${at.file}): ${e.message}`); }
		if (verb && steady(print(root())) === was) unchanged = `"${verb}" was written but changed nothing: the task (or the child it names) is in a state that refuses it, or no child has that id`;
	} else if (size === undefined) size = size_of(at.file);
	// An approve line starts a templated task's agent (TaskLoop.launch); never awaited into the answer, a failure never reaches the tool.
	if (tasky && !at.target.length && body.approve !== undefined && hooks.approved) try { Promise.resolve(hooks.approved(at.file)).catch(() => {}); } catch {}
	// A process moves on after any write to it, and a new one starts at once (ProcessRunner.step).
	if (hooks.changed) for (const f of [...(kind === "Process" ? [at.file] : []), ...homes.filter(h => h.process).map(h => h.file)]) try { Promise.resolve(hooks.changed(f)).catch(() => {}); } catch {}
	if (tasky) try { notify_requests(root(), at, body, requests, by); } catch {}
	// Caveats of a task that just completed reach its parent's log (a subtask nested in this file is on this log already).
	if (tasky && !at.target.length && is_plain(body.complete) && root().state === "complete") try { tell_parent_caveats(path.dirname(at.file), body.complete.caveats, by); } catch {}
	// Node records who worked on the task: one appended line carrying the full list, only when the caller is new to it.
	if (tasky && Class.FIELDS?.includes("sessions") && ctx.caller && ctx.caller !== "owner") try {
		const live = root(), list = live.sessions;
		if (!list.some(s => s?.id === ctx.caller)) { const keep = line; put({ sessions: [...list, { id: ctx.caller, task: live.get_one("path") ?? app_path(path.dirname(at.file)) }], by, ts: stamp() }); line = keep; }
	} catch {}
	// A write to a task or session answers with what was written, never the whole picture (session-is-a-task item 12): a session's picture
	// walks every task's cost and every child agent, which made each write 20 s on a 140 KB record, past the browser Store's 5 s timeout
	// (it then appended the line itself: a twin). The picture is a read, item({path}) with no delta. A page's write still answers its page.
	if (tasky){
		const live = root();
		return { ok: true, ids, line, size, now: { state: live.state, completion: live.completion }, ...(unchanged ? { warning: unchanged } : {}), ...(merged ? { merged } : {}), ...(homes.length ? { homes } : {}), ...(linked ? { linked } : {}),
			...(!alias && first_time() ? { instructions: await instructions_for(kind, Class) } : {}) };
	}
	// A write answers small, whatever the file size: never the page's whole text (753,132 characters once). A read (item with no delta) is how you get the picture.
	return { ok: true, ids, line, size, ...(unchanged ? { warning: unchanged } : {}), ...(homes.length ? { homes } : {}), ...(made ? { pages: made.done } : {}), ...(!alias && first_time() ? { instructions: await instructions_for(kind, Class) } : {}) };
}

/* ---------- the six tools ---------- */

/* resolve_log(agent id) -> that agent's task.jsonl path or null; the host supplies it (Agents.task_dir_for). */
export function page_tools(resolve_log = null){
	const not_a_page = (url, at) => JSON.stringify({ ok: false, why: at?.why ?? `"${url}" is not a page under public/` });

	return [

		tool("page_call",
			"Alias of page_set: one method call at one target, `page_call(path, [\"k2\",\"answers\"], \"add\", {…})` = `{\"k2\":{\"answers\":{\"add\":{…}}}}`. Prefer page_set (core/Page/doc/ai-api.md).",
			{ path: PAGE_PATH, target: TARGET,
				method: { type: "string", description: "The verb to call at the target — a method on whatever `target` resolves to: `add`, `remove`, `move`, `order`, or any method the item's own class defines." },
				args: { description: "The method's one argument — an object for `add`, a string id for `remove`, etc. If it's a plain object, `by` and `ts` are stamped onto it." } },
			["method"],
			async ({ path: url, target, method, args: raw }, ctx = {}) => {
				const args = parse_args(raw);
				url ??= own_page(ctx, resolve_log);
				const at = await resolve(url, target, true);
				if (!at || at.why) return not_a_page(url, at);
				if (path.basename(at.file) !== "page.jsonl") return JSON.stringify(await run_item({ path: url, target, delta: { [method]: is_plain(args) ? args : {} } }, { resolve_log, ...ctx }, true));   // a task / session: the item path

				// The item tool's own write: checked, applied to the page's live root, then appended (an `add` gets its id there).
				const r = await run_item({ path: url, target, delta: { [method]: is_plain(args) ? { ...args, by: ctx.caller ?? "agent", ts: now() } : args ?? {} } }, { resolve_log, ...ctx }, true);   // by/ts inside a plain argument, as before
				return JSON.stringify(r.ok ? { ok: true, ...(r.ids?.length ? { ids: r.ids } : {}), line: r.line, size: r.size } : r);
			}),

		tool("page_add",
			"Alias of page_set `{\"content\":{\"add\":item}}`: add one card (type part-heading | part-text | part-card). Prefer page_set (core/Page/doc/ai-api.md).",
			{ path: PAGE_PATH,
				item: { type: "object", description: "The item's own fields — whatever the content list draws: `title`, `text`, `type` (the name a class was registered under with Item.register: \"part-card\" is PageCard, \"part-text\" PageText, \"part-heading\" PageHeading; \"Question\" is Question, with its own `text`/`answer`), or any plain data. `id` is optional; one is made for you." },
				after: { type: "string", description: "The id to land after. Omit to append at the end; `null` to land first." } },
			["item"],
			async ({ path: url, item, after }, ctx = {}) => {
				url ??= own_page(ctx, resolve_log);
				const at = await resolve(url, ["content"], true);
				if (!at || at.why) return not_a_page(url, at);
				if (path.basename(at.file) !== "page.jsonl") return JSON.stringify(await run_item({ path: url, delta: { content: { add: { ...item, ...(after !== undefined ? { after } : {}) } } } }, { resolve_log, ...ctx }, true));

				// The item tool's own write (live root, one line); the id is the caller's or 8 random characters.
				const r = await run_item({ path: url, delta: { content: { add: { ...item, by: ctx.caller ?? "agent", ts: now(), ...(after !== undefined ? { after } : {}) } } } }, { resolve_log, ...ctx }, true);   // by/ts inside the card too, as before (who added it)
				if (!r.ok) return JSON.stringify(r);
				const { line, size } = r, id = r.ids?.[0], add = { ts: line?.ts };
				// An owner prompt (prompt-relay.mjs writes it): Servex files its asks as proposed tasks (Servex/agents/PromptTasks.js).
				if (item?.type === "Prompt" && typeof item.text === "string" && hooks.prompted)
					try { Promise.resolve(hooks.prompted({ file: at.file, line: size?.lines ?? null, id, text: item.text, at: add.ts, by: ctx.caller ?? null })).catch(() => {}); } catch {}
				return JSON.stringify({ ok: true, id, line, size });
			}),

		tool("page_set",
			"THE PAGE TOOL: append one JSON delta to a page's log; every open tab redraws within a second, no reload."
			+ " `path` = the page's url (omit = your own session page). `by`, `ts` and every missing `id` are stamped"
			+ " for you, and the answer lists them as `ids` (use one to change that card later). THREE KEY RULES:"
			+ " a plain key is a property `{\"title\":\"Notes\",\"description\":\"…\"}` (also the layout words navigation,"
			+ " width, arrangement, surface, background, type_size); a key naming a method calls it"
			+ " `{\"content\":{\"add\":{…}}}` (also remove \"id\", move {id,after}, order [ids]); a key that is a card id"
			+ " walks into that card `{\"<id>\":{\"text\":\"new\"}}`. CARD TYPES, added with content.add: heading"
			+ " `{\"type\":\"part-heading\",\"text\":\"…\"}`, paragraph `{\"type\":\"part-text\",\"text\":\"markdown\"}`, card"
			+ " `{\"type\":\"part-card\",\"title\":\"…\",\"text\":\"…\"}` (`after:\"<id>\"` places it). A SUBPAGE (own folder"
			+ " and url, made on disk for you): `{\"pages\":{\"add\":{\"name\":\"notes\",\"title\":\"Notes\",\"icon\":\"📝\","
			+ " \"description\":\"One line.\"}}}`, also `rename:{name,to}` and `remove:\"name\"` (moved aside, never deleted);"
			+ " write on it with `path` = its url. Look first with page_read. Full model: /framework/core/Page/doc/ai-api.md.",
			{ path: PAGE_PATH, target: TARGET,
				delta: { type: "object", description: "The fields to change, e.g. {\"answer\": \"42\"} or {\"title\": \"Renamed\"}." } },
			["delta"],
			async (args, ctx = {}) => JSON.stringify(await run_item(args, { resolve_log, ...ctx }, true))),

		tool("item", ITEM_DESCRIPTION,
			{ path: ITEM_PATH,
				get: { type: "string", description: "Read a dotted path, e.g. \"tasks.link-dot.state\" — never writes, same answer as `read` (below)." },
				set: { type: "object", description: "Change plain fields, e.g. {\"title\": \"Plans\"}. Writes one log line, the same as the equivalent `delta`. Refused if a key names a method (use `call`) or a child list (use `call: \"<list>.add\"` or `get`)." },
				call: { type: "string", description: "A dotted path to a method, e.g. \"tasks.add\" or \"tasks.link-dot.complete\". Writes one log line, the same as the equivalent `delta`. Refused if the last step is not a method, or is a query (use `get`)." },
				args: { type: ["object", "array", "string", "number", "boolean"], description: "The method's argument, for `call` only (e.g. {title: \"x\"}). Omit for a method that takes none, e.g. call: \"start\"." },
				delta: { type: "object", description: "ONE JSONL line, exactly what Item.set(delta) takes and the log holds. Omit it to read the current state. {\"help\":{}} returns the instructions again." },
				read: { type: "string", description: "A dotted path to read with NO write, e.g. \"content.today\" (never together with `delta`). Answers {ok:true, read, value}: an Item as its data with every List inside replaced by {total, rows:[{id,type,title}]}; a List as that same rows shape; a query the class lists (help's \"queries\": completion_score, tally, cost, …) is CALLED and answers its value, still with no write; anything else as the plain value. Capped near 4 KB (then `truncated:true`). A path that does not resolve answers {ok:false, why:\"no such path: <the first missing step>\", here:[the ids or keys that exist at the last good step]}." } },
			[],
			async (args, ctx = {}) => JSON.stringify(await run_item(args, { resolve_log, ...ctx }))),

		tool("page_log",
			"Alias of page_set `{\"log\":{\"text\":…}}`: the \"now doing X\" line, overwritten each time; post it BEFORE a long step (core/Page/doc/ai-api.md).",
			{ path: PAGE_PATH,
				text: { type: "string", description: "What you're doing right now, in a few words, e.g. \"researching X\"." } },
			["text"],
			async ({ path: url, text }, ctx = {}) => {
				url ??= own_page(ctx, resolve_log);
				const at = await resolve(url, undefined, true);
				if (!at || at.why) return not_a_page(url, at);
				if (path.basename(at.file) !== "page.jsonl") return JSON.stringify(await run_item({ path: url, delta: { now: { preview: text } } }, { resolve_log, ...ctx }, true));   // a task has no page log: its "now"

				const r = await run_item({ path: url, delta: { log: { text, by: ctx.caller ?? "agent", ts: now() } } }, { resolve_log, ...ctx }, true);   // through the live root, one line
				return JSON.stringify(r.ok ? { ok: true, line: r.line, size: r.size } : r);
			}),

		tool("page_read",
			"The page's CURRENT state, replayed fresh from page.jsonl: title, the `doing:` line, every card as `[id] (type) text`, and its subpages with their urls. Read it before you change anything; `format:\"html\"` gives the cards' markup (core/Page/doc/ai-api.md).",
			{ path: PAGE_PATH,
				format: { type: "string", enum: ["markdown", "html"], description: "\"markdown\" (default, fewest tokens) or \"html\" (the content's own markup, no nav chrome)." } },
			[],
			async ({ path: url, format }, ctx = {}) => {
				url ??= own_page(ctx, resolve_log);
				const at = await resolve(url);
				if (!at || at.why) return not_a_page(url, at);
				const file = at.file;
				if (!fs.existsSync(file)) return JSON.stringify({ ok: false, why: `no page.jsonl at "${url}" yet` });

				const Page = await class_for(class_of(file), file) ?? await page_class();   // the page's own class, as item() resolves it (a LivePage replays its `save`), else plain Page
				return page_text(Page ? () => live_root(Page, file) : null, file, url, format === "html" ? "html" : "markdown");
			}),
	];
}

export default page_tools;
