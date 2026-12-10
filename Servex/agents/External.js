import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { EventEmitter } from "node:events";
import { place, stamp } from "../home.js";
import Follow from "../Follow.js";

// Servex/agents/External.js -> up two is the repo root (where public/ and Servex/ live)
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

/* EXTERNAL AGENTS — a VS Code tab, a terminal, or any Claude session Servex
 * did not spawn can become an agent other agents can message, even though
 * Servex holds no process for it and cannot steer it the way it steers its
 * own (Agents.js's `live` Map).
 *
 * `register_session({id, session_id})` — called by the outside session
 * itself — writes one row to the SAME shared registry every real agent
 * writes to (`Registry.js`, `registry.json`), with `kind: "external"`. From
 * then on:
 *
 *   - `list_agents` shows it beside every real agent (`registry_list()`
 *     already just reads every row back — no change needed there).
 *   - `send_to_agent` to that id, and the owner's words on any card it
 *     created (`create_card`'s `by`, which was already recorded before this
 *     file existed), do not try to find a live session — there is none —
 *     they append one line to the id's own INBOX FILE instead:
 *     `logs/inbox/<id>.jsonl`, under Servex's own log dir (`home.js`'s
 *     `place()`, so `SERVEX_HOME` moves it with everything else Servex owns).
 *   - the outside session reads its inbox with one `Monitor` tailing it (a
 *     tail, never a poll). A Monitor always expires: 30 minutes
 *     (`timeout_ms: 1800000`) is the most the tool allows, so the tab re-arms
 *     it at the start of each turn and on each expiry notice
 *     (`.claude/skills/servex-mastermind/SKILL.md`, `every-prompt/SKILL.md` — this
 *     is the VS Code tab's own doorstep, not a spawned assistant's, so it moved
 *     out of `every-prompt/page-assistant.md` (fresh-eyes review, finding 4)).
 *
 * Plain code, no Claude session of its own — the same shape as `Layers.js`
 * and `Cards.js`: one module `Servex.js` installs once, that adds its own MCP
 * tool and subscribes to the one event it needs (`servex.cards.on`).
 *
 * ⚠ NOT COVERED HERE: a Servex restart. `Agents.revive()` (outside this
 * file's fence — Agents.js may only be touched on its send path) walks every
 * registry row with no matching live agent and, finding no `agent-<id>.jsonl`
 * log for an external row (there is none — its lines go to `inbox/`, not
 * `logs/agent-<id>.jsonl`), buries it as "gone". The row still carries its
 * `session_id` and `kind: "external"`, so calling `register_session` again
 * after a restart fully restores it — the tab already re-arms its Monitor at
 * the start of every turn, so re-registering there too is one more line, not
 * a new habit. Not needed for this task's proof, which never restarts Servex
 * mid-run; left for whichever task next opens `revive()`. */
export default class External {
	static MAX_WAIT_S = 45;   // a claude.ai tool call can time out near 60 s

	constructor(...args){ this.assign(...args); }
	assign(...args){ return Object.assign(this, ...args); }

	install(){
		this.servex.agents.external = this;   // Agents.send()'s one new branch reaches back here
		this.events = new EventEmitter().setMaxListeners(0);   // long-poll updates({wait_s}): one id can have several waiters (several conversations)
		this.tool();
		this.listen_cards();
		return this;
	}

	// a NEW inbox line for `id` just landed: wake whichever updates({wait_s}) call is waiting on it
	wake(id){ this.events?.emit(id); }   // `?.`: an External built without install() (tests) has nobody waiting

	// resolves on the next wake(id), or after `ms` — whichever first; a wake after timeout fires into the void (no listener left)
	wait(id, ms){
		if (!ms) return Promise.resolve();
		this.events ??= new EventEmitter().setMaxListeners(0);
		return new Promise(resolve => {
			const done = () => { clearTimeout(timer); this.events.off(id, done); resolve(); };
			const timer = setTimeout(done, ms);
			this.events.once(id, done);
		});
	}

	// ── the registry row ─────────────────────────────────────────────────

	reg(){ return this.servex.agents.reg(); }

	/* The row for `id`, only if it was registered here — `undefined` for
	 * every ordinary agent's row, so `has()` never mistakes one for external. */
	row(id){
		const row = this.reg().read()[id];
		return row?.kind === "external" ? row : null;
	}

	has(id){ return !!this.row(id); }

	register({ id, session_id } = {}){
		if (!id || typeof id !== "string") throw new Error("register_session needs an `id` — a short, readable word, never a uuid.");
		/* `id` becomes a filename (`file()` below, `logs/inbox/<id>.jsonl`): anything else lets
		 * an id like "../../x" write outside that directory (fresh-eyes review, finding 3). */
		if (!/^[a-z0-9][a-z0-9-]*$/.test(id)) throw new Error(`register_session refused: "${id}" is not a valid id — lowercase letters, digits and hyphens only, starting with a letter or digit (such as vscode-<your task>).`);
		if (!session_id) throw new Error("register_session needs `session_id` — this session's own Claude session uuid (in a terminal, $CLAUDE_CODE_SESSION_ID).");
		const rows = this.reg().read();
		/* An id that already belongs to one of Servex's own agents is refused: its row
		 * would turn into an inbox, and a message to it would land in a file instead of
		 * waking that agent (fresh-eyes review, finding 5). */
		const taken = rows[id] && rows[id].kind !== "external" ? "the registry"
			: this.servex.agents.live?.has?.(id) ? "the running agents"
			: this.servex.agents.layers?.owner?.(id) ? "the page pairs (layers.json)" : null;
		if (taken) throw new Error(`register_session refused: "${id}" already belongs to one of Servex's own agents (found in ${taken}). Pick another id, such as vscode-<your task>.`);
		const row = {
			...(rows[id] ?? {}),
			id, kind: "external", state: "external", session_id,
			registered_at: rows[id]?.registered_at ?? stamp(),
			last_at: stamp()
		};
		rows[id] = row;
		this.reg().save(rows);
		this.servex.log?.append?.("servex", { type: "external", event: "registered", id, session_id }).catch?.(() => {});
		return row;
	}

	// ── the inbox ────────────────────────────────────────────────────────

	file(id){ return place("logs", "inbox", `${id}.jsonl`); }

	/* One line: `from`, `text`, `reply_to`, `at`. A synchronous append —
	 * Servex is one process and this is the only thing that ever writes this
	 * file, so there is no second writer to race, the same guarantee
	 * `Registry.js`'s own `save()` (a synchronous whole-file rewrite) already
	 * relies on. Returns an agent-shaped stand-in so `send_to_agent`'s
	 * `card(agents.send(...))` has a `.card()` to call, same as a real one. */
	deliver(id, text, note = {}){
		this.rotate(id);
		const line = { from: note.from ?? null, text, reply_to: note.reply_to ?? null, at: stamp(), ...(note.conversation ? { conversation: note.conversation } : {}) };   // conversation: only that chat's place shows it (read)
		fs.appendFileSync(this.file(id), JSON.stringify(line) + "\n");
		this.touch(id);
		this.wake(id);   // long-poll updates({wait_s}) waiting on this id: stop waiting, re-read now
		const card = { id, kind: "external", state: "external", ok: true, delivered_to: `the inbox of the VS Code tab ${id} (logs/inbox/${id}.jsonl)`, note: "Delivered. A tab is not a running agent, so it will not answer in this call: it reads its inbox on its next turn.", delivered: line };
		return { id, state: "external", delivered: line, card: () => card };
	}

	/* Make `id` addressable if it is not yet (the remote door's caller, "voice-app", has no tab to register itself). */
	ensure(id){ if (!this.has(id)) this.register({ id, session_id: id }); return this; }

	// legacy single-cursor file, kept so a caller with no `conversation` key reads where it always did
	cursor_file(id){ return place("logs", "inbox", `${id}.cursor`); }
	// one place per caller, one entry per conversation key: {key: {offset, at, follows: {<file>: offset}}} —
	// beside the legacy cursor file (not `place()` directly), so a test that overrides `cursor_file`/`file` to
	// a scratch dir gets this redirected too, with no second override to remember.
	cursors_file(id){ return path.join(path.dirname(this.cursor_file(id)), `${id}.cursors.json`); }

	load_cursors(id){ try { return JSON.parse(fs.readFileSync(this.cursors_file(id), "utf8")); } catch { return {}; } }
	save_cursors(id, map){ const f = this.cursors_file(id); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, JSON.stringify(map, null, 1)); }

	legacy_offset(id){ try { return Number(fs.readFileSync(this.cursor_file(id), "utf8")) || 0; } catch { return 0; } }

	/* One row per sender: its latest line and how many arrived — the "digest" shape `updates` returns by default
	 * (catch-up.md, "Not built" item 1). `from` for an inbox line, `agent` for a followed one. */
	digest(events){
		const by = new Map();
		for (const e of events){
			const who = e.from ?? e.agent ?? "unknown";
			const row = by.get(who) ?? { from: who, count: 0, latest: null };
			row.count++;
			row.latest = e.text !== undefined ? { text: e.text, at: e.at ?? null } : { line: e.line ?? e, at: e.line?.at ?? null };
			by.set(who, row);
		}
		return [...by.values()];
	}

	// every .jsonl file at `rel` (a file) or under it (a directory), never node_modules/.git — a WALK, only used as the
	// fallback below when there is no live Follow to ask instead (fix C: a directory walked on every `updates` call,
	// for a module with thousands of files, was the actual cost this was built to cut)
	walk_jsonl_files(rel){
		const abs = path.join(ROOT, rel);
		let stat; try { stat = fs.statSync(abs); } catch { return []; }
		if (stat.isFile()) return abs.endsWith(".jsonl") ? [abs] : [];
		const out = [], stack = [abs];
		while (stack.length){
			const at = stack.pop();
			let entries; try { entries = fs.readdirSync(at, { withFileTypes: true }); } catch { continue; }
			for (const e of entries){
				if (e.name === "node_modules" || e.name === ".git") continue;
				const full = path.join(at, e.name);
				if (e.isDirectory()) stack.push(full);
				else if (e.name.endsWith(".jsonl")) out.push(full);
			}
		}
		return out;
	}

	/* The files one `follow` subscription covers, WITHOUT walking the tree again: a single file is just itself
	 * (cheap either way); a directory reuses the `.jsonl` files `Follow` already tracks under it (`follow.offsets`,
	 * populated as Follow's own chokidar watcher sees each file — the SAME set `follow.js`'s own burst delivery
	 * reads from). Only a test double with no live `Follow` (no `.offsets` map) falls back to a real walk. */
	followed_files(sub){
		const abs = path.join(ROOT, sub.path);
		let stat; try { stat = fs.statSync(abs); } catch { return []; }
		if (stat.isFile()) return abs.endsWith(".jsonl") ? [abs] : [];
		const offsets = this.servex.follow?.offsets;
		if (!(offsets instanceof Map)) return this.walk_jsonl_files(sub.path);
		const prefix = abs + path.sep;
		return [...offsets.keys()].filter(f => f === abs || f.startsWith(prefix));
	}

	// one followed line passes a sub's own filters (fix B): `of` (a parent tailing a child) keeps only state/pointer
	// lines, `skip_by`/`heard` drop the agent's own lines — the SAME static helpers Follow.flush applies to a pushed burst
	passes_filters(sub, raw_text){
		if (sub.of && !Follow.worth_waking([raw_text]).length) return false;
		if ((sub.skip_by || sub.heard) && !Follow.without([raw_text], sub.skip_by, sub.heard).length) return false;
		return true;
	}

	rel_path(abs){ return path.relative(ROOT, abs).split(path.sep).join("/"); }

	// best-effort: a session id folder name out of a sessions/YYYY/MM/DD/<folder>/... path; null for anything else
	session_of_path(rel){ return /sessions\/\d{4}\/\d{2}\/\d{2}\/([^/]+)\//.exec(rel)?.[1] ?? null; }

	/* STEP 2 — follows read the logs, not the inbox. For an external caller, `follow` still records the
	 * subscription (Follow.js), but delivers nothing to the inbox (Follow.flush's own external check); the
	 * lines live only in the followed files themselves. Here, at `updates` time, each followed file is read
	 * from THIS conversation key's own byte offset (`state.follows[rel]`), independent of Follow's own
	 * change-detection offsets. A key's first read of a file starts at the file's CURRENT END (no backlog
	 * replay), same rule as a brand-new conversation key over the inbox itself.
	 *
	 * `budget` (fix A) caps how many EVENTS this call returns — never how many bytes it reads: inside one file
	 * it reads line by line and stops exactly at a line boundary once the budget is spent, so the per-file
	 * offset only ever advances past lines actually handed back. Without this, a 60-line burst with a 50-line
	 * budget would have `jsonl_files`' old whole-file read move the offset past all 60 while returning only 50
	 * — the other 10 gone forever, never re-read. Returns `{events, more}`; `more` is true when this file (or a
	 * later one, once the budget is spent) still has bytes this key has not read.
	 *
	 * `state` is mutated in place (its `follows` map advances) — a peek passes a disposable copy instead of
	 * the real cursor state, so a peek never moves anything, here or in the inbox offset above.
	 *
	 * A `budget` of 0 (the inbox's own share already filled `cap`) still runs the loop below instead of
	 * short-circuiting: `out.length >= budget` is true from the first file with unread bytes, so `more`
	 * comes back accurate — without this, the first call after the inbox alone fills the cap under-reported
	 * `more` for one call (review finding, 2026-11-10); no line was ever lost, since the per-file offset is
	 * only touched once bytes are actually read, but the hint lagged until the next `updates()`. */
	followed_lines(id, state, budget = Infinity){
		const follow = this.servex.follow;
		if (typeof follow?.list !== "function") return { events: [], more: false };
		state.follows ??= {};
		const out = [];
		let more = false;
		for (const sub of follow.list(id)){
			for (const file of this.followed_files(sub)){
				const rel = this.rel_path(file);
				let size; try { size = fs.statSync(file).size; } catch { continue; }
				let prev = state.follows[rel];
				if (prev == null){ state.follows[rel] = size; continue; }   // first read of this file for this key: starts at now
				if (size < prev){ state.follows[rel] = size; continue; }    // the file was truncated/replaced: catch up, resend nothing
				if (size === prev) continue;                                // nothing new here
				if (out.length >= budget){ more = true; continue; }         // budget already spent this call: note there is more, read it next time
				const buf = Buffer.alloc(size - prev), fd = fs.openSync(file, "r");
				try { fs.readSync(fd, buf, 0, buf.length, prev); } finally { fs.closeSync(fd); }
				let pos = 0, consumed = 0;
				while (pos < buf.length && out.length < budget){
					const nl = buf.indexOf(10, pos);
					if (nl === -1) break;   // an unfinished trailing line waits for next time
					const raw_text = buf.toString("utf8", pos, nl).trim();
					pos = nl + 1;
					consumed = pos;
					if (!raw_text) continue;
					if (!this.passes_filters(sub, raw_text)) continue;   // filtered out, but its bytes are still consumed — never re-delivered
					let line; try { line = JSON.parse(raw_text); } catch { line = { raw: raw_text }; }
					out.push({ agent: sub.of ?? line.by ?? null, session: this.session_of_path(rel), path: rel, line, at: line.at ?? null });
				}
				state.follows[rel] = prev + consumed;
				if (pos < buf.length) more = true;   // bytes left unread in this file: the budget ran out, or the last line was unfinished
			}
		}
		return { events: out, more };
	}

	/* An opaque position token: the inbox's own byte offset plus every followed file's own offset, so a
	 * caller can hand it back as `after` and resume a read exactly where that answer left off — across the
	 * inbox AND every followed log at once, in one string. */
	encode_pos(state){ return Buffer.from(JSON.stringify({ offset: state.offset ?? 0, follows: state.follows ?? {} })).toString("base64url"); }
	decode_pos(token){
		try {
			const obj = JSON.parse(Buffer.from(String(token), "base64url").toString("utf8"));
			return { offset: Number(obj.offset) || 0, follows: obj.follows && typeof obj.follows === "object" ? { ...obj.follows } : {} };
		} catch { return null; }   // an invalid or foreign token: treated as no `after` at all, never thrown
	}

	/* The `updates` tool: everything that arrived for this caller/conversation since its own cursor, oldest
	 * first, at most `cap`. `peek` leaves the cursor in place.
	 *
	 * ONE PLACE PER CONVERSATION (the owner, 2026-11-09): the cursor key is `conversation` (a claude.ai
	 * conversation id, from the tool's own `conversation` or RemoteMCP's `ctx.conversation`, the id bound to the connection) or, with
	 * none, the caller itself (no key at all for a shared caller: below). Every key's place is one entry in `<id>.cursors.json`; the OLD single
	 * `<id>.cursor` file is still read as the caller-key's own entry, so nothing already in flight jumps.
	 * A BRAND NEW key starts at "now" (the inbox's current end), not at the backlog: it gets `missed`, a
	 * digest of what happened between the caller's own shared cursor and now, capped to the last 24h — so a
	 * second mastermind that only just started talking to this voice session is told what it missed, without
	 * replaying raw lines it never subscribed to.
	 *
	 * `raw` (this function's own default stays `false`, for every existing internal caller): false means a
	 * DIGEST — `updates` holds the latest line per sender, and `digest` lists every sender with its count and
	 * latest line, so hundreds of repeated "done, idle" lines from one agent cost one row, not one line each.
	 * true returns every line instead. ASK 5 (2026-12-07): the MCP TOOL below flips which one a caller gets
	 * with no argument at all — every line is now the useful default, and `latest: true` opts into the digest
	 * — by computing its own `raw` before calling here; this function's default is unchanged, so `pending()`
	 * (which only reads `.count`) and any other direct caller sees exactly what it always has.
	 *
	 * AT-LEAST-ONCE (2026-12-07): every answer carries `next`, the position right after the last line it
	 * returned. A caller with no `after` keeps TODAY'S behaviour (the stored cursor moves on read, same as
	 * always) — fine for a caller that is still there to receive the answer. A caller that passes
	 * `after: <next from its previous answer>` is acknowledging everything up to there: the stored cursor is
	 * set to `after` FIRST (even before this call finds anything), then the read runs against a disposable
	 * copy starting there and does NOT advance the stored cursor any further — so the SAME lines come back
	 * again and again until a later call acks a later `after`. A repeat is harmless (the caller re-reads a
	 * line it may already have); a loss is not (measured 2026-12-07: a long poll's cursor moved to the end of
	 * the inbox the instant a line was delivered, even though the caller that was waiting on it had already
	 * been killed, so nobody ever saw that line). A missing or foreign token decodes to `null` and this call
	 * behaves as if no `after` were given at all.
	 *
	 * A SHARED CALLER WITH NO CONVERSATION HAS NO PLACE (2026-12-10). `shared` is true for the one name many
	 * claude.ai chats call as at once (`voice-app`; RemoteMCP sets it). Such a call cannot be told apart from
	 * any other chat using that name, so it never reads or moves a stored place: without `after` it gets the
	 * last `RECENT_MS` of lines (a cold reader starts near now, never at a weeks-old backlog), with `after` it
	 * reads on from there, and in both cases nothing is saved. Measured 2026-12-10: the old fallback key was
	 * the caller's CURRENT voice record, stuck on a 2026-11-19 conversation, so a new text chat inherited its
	 * 500-line backlog and its two reads moved that shared place 100 lines for every other chat.
	 *
	 * This is the SYNCHRONOUS read `updates()` (below) wraps; `pending()` also calls it directly, since a peek
	 * never waits. */
	static RECENT_MS = 30 * 60000;
	read(id, { peek = false, cap = 50, conversation = null, shared = false, raw = false, after = null } = {}){
		const key = conversation || (shared ? null : id), file = this.file(id);
		let buf = Buffer.alloc(0); try { buf = fs.readFileSync(file); } catch {}
		const end = buf.lastIndexOf(10) + 1;   // only complete lines
		const map = this.load_cursors(id);
		const acked = after != null ? this.decode_pos(after) : null;
		let state = acked ? { offset: acked.offset, follows: { ...acked.follows } } : key ? map[key] : { offset: this.recent_offset(buf, end) }, missed;
		// the ack: the stored cursor moves to `after` FIRST, before this call has read a single line (a placeless call stores nothing)
		if (acked && !peek && key){ map[key] = { offset: acked.offset, follows: { ...acked.follows }, at: stamp() }; this.save_cursors(id, map); }
		if (!state){
			if (key === id) state = { offset: this.legacy_offset(id) };   // the caller's own key: pick up the legacy single cursor
			else {
				const shared = Math.min(map[id]?.offset ?? this.legacy_offset(id), end);
				const between = this.read_range(buf, shared, end).filter(l => { const t = Date.parse(l.at ?? ""); return !Number.isFinite(t) || Date.now() - t < 86400000; });
				missed = this.digest(between.filter(l => this.for_me(l, conversation)));   // a brand new key gets what it missed, even an empty list, so its shape never surprises a reader
				state = { offset: end };   // and starts reading fresh from now, not the backlog
			}
		}
		if ((state.offset ?? 0) > buf.length) state.offset = 0;   // the inbox was replaced; start over
		// an acked `after` reads against a DISPOSABLE copy, same trick a peek uses for the ordinary cursor:
		// this call must never advance the stored cursor past what `after` already fixed it to
		const work = acked ? { offset: state.offset, follows: { ...(state.follows ?? {}) } } : state;
		const all_new = this.read_range(buf, work.offset ?? 0, end);   // every unread inbox line, uncapped, so `more` can be exact
		const page = all_new.slice(0, cap), lines = page.filter(l => this.for_me(l, conversation));   // a line for another chat is passed over, never shown
		// a peek (or an acked `after`) must not move ANY cursor, including the per-file ones `followed_lines` advances
		const follow_state = (peek || acked) ? { follows: { ...(work.follows ?? {}) } } : work;
		// the remaining budget after the inbox's own share (fix A) — followed_lines stops at a line boundary once it is spent, so nothing it reads is ever dropped
		const { events: followed, more: followed_more } = this.followed_lines(id, follow_state, Math.max(0, cap - page.length));
		const events = [...lines, ...followed];
		const more = all_new.length > page.length || followed_more;
		const next_offset = this.advance(buf, work.offset ?? 0, page.length);
		if (!peek && !acked && key){
			state.offset = next_offset;
			state.follows = follow_state.follows;
			state.at = stamp();
			map[key] = state;
			this.save_cursors(id, map);
		}
		const result = { count: events.length, more, updates: raw ? events : this.latest_per_sender(events), next: this.encode_pos({ offset: next_offset, follows: follow_state.follows }) };
		if (!raw) result.digest = this.digest(events);
		if (missed) result.missed = missed;
		if (!key) result.note = acked
			? `"${id}" is shared by every chat that calls as it, so your place is not stored: keep passing after: next on every call (or pass conversation).`
			: `"${id}" is shared by every chat that calls as it, and this call named no conversation: these are the last ${External.RECENT_MS / 60000} minutes, and nothing was marked read. Pass after: next on your next call (or conversation on every call) to get only what is new.`;
		return result;
	}

	// a line stamped for one conversation (a child spawned from that chat) is shown only to that conversation's place; a placeless
	// read (no conversation) cannot tell chats apart, so it sees every line of its window
	for_me(line, conversation){ return !conversation || !line.conversation || line.conversation === conversation; }

	// the byte offset of the first complete line whose `at` is within RECENT_MS of now (`end` when none is): where a placeless read starts
	recent_offset(buf, end){
		const since = Date.now() - External.RECENT_MS;
		let start = end;
		while (start > 0){   // walk back line by line from the end: the inbox is append-only, so `at` only grows
			const prev = buf.lastIndexOf(10, start - 2) + 1;
			let at; try { at = Date.parse(JSON.parse(buf.toString("utf8", prev, start)).at ?? ""); } catch { at = NaN; }
			if (Number.isFinite(at) && at < since) break;
			start = prev;
		}
		return start;
	}

	/* THE `updates` TOOL (long-poll, 2026-12-07): same as `read()` above, plus `wait_s` — when the first read
	 * finds nothing new, hold the call open until `deliver()` wakes this id (a line actually landed) or
	 * `wait_s` runs out, then read once more and return that, empty or not. Capped at `MAX_WAIT_S` (45 s — a
	 * claude.ai tool call can time out near 60 s); `wait_s: 0` (default) is today's behaviour, no wait at all.
	 * Never waits on a peek — a peek is the fast "is there anything?" check `pending()` uses on every hint.
	 *
	 * THE STOPGAP (ask 1): `opts.gone` is a function the caller's door hands in — `() => res.destroyed ||
	 * req.socket.destroyed`, the same check `voice_hear` already uses (confirmed 2026-12-07 against a real
	 * aborted fetch: both flip `true` within ~150ms of the client dropping the connection). If it says the
	 * caller is already gone when the wait ends, this skips the SECOND read entirely and returns the first
	 * (empty) result as-is: with no `after`, that second read is the one that would have moved the stored
	 * cursor past a line that just arrived — past it, to a caller who will never ask for it again. No `gone`
	 * passed (a caller whose door does not check) behaves exactly as before. */
	async updates(id, opts = {}){
		const result = this.read(id, opts);
		const ms = Math.min(Math.max(0, Number(opts.wait_s) || 0), External.MAX_WAIT_S) * 1000;
		if (opts.peek || result.count > 0 || !ms) return result;
		await this.wait(id, ms);
		if (opts.gone?.()) return result;
		return this.read(id, opts);
	}

	// every complete line between two byte offsets, parsed; `cap` stops early (used for the live read, not `missed`, which wants them all within 24h)
	read_range(buf, from, to, cap = Infinity){
		const lines = [];
		let pos = from;
		while (pos < to && lines.length < cap){
			const nl = buf.indexOf(10, pos), text = buf.toString("utf8", pos, nl).trim();
			pos = nl + 1;
			if (!text) continue;
			try { lines.push(JSON.parse(text)); } catch { lines.push({ raw: text }); }
		}
		return lines;
	}

	// the byte offset after reading `count` lines starting at `from` — re-walks the buffer so partial pages (cap) advance exactly as far as they read
	advance(buf, from, count){
		let pos = from, seen = 0;
		while (seen < count){
			const nl = buf.indexOf(10, pos);
			if (nl === -1) break;
			const text = buf.toString("utf8", pos, nl).trim();
			pos = nl + 1;
			if (text) seen++;
		}
		return pos;
	}

	// `updates` without `raw` holds only the newest line per sender, so a reader using `updates[].text` the old way still works
	latest_per_sender(events){
		const by = new Map();
		for (const e of events) by.set(e.from ?? e.agent ?? "unknown", e);
		return [...by.values()];
	}

	/* How many events (inbox + followed) sit after this key's cursor (the "N new updates" hint); for a shared caller with no
	 * conversation, how many arrived in the last RECENT_MS (it has no cursor). */
	pending(id, conversation = null, shared = false){ return this.read(id, { peek: true, cap: Infinity, conversation, shared }).count; }

	// the first line of a file, without reading the whole thing (fix D) — grows its read window only as far as it needs to find a newline
	first_line(file){
		let fd, size;
		try { size = fs.statSync(file).size; if (!size) return null; fd = fs.openSync(file, "r"); } catch { return null; }
		try {
			for (let want = 4096; ; want *= 4){
				const n = Math.min(want, size), buf = Buffer.alloc(n);
				fs.readSync(fd, buf, 0, n, 0);
				const nl = buf.indexOf(10);
				if (nl !== -1) return buf.toString("utf8", 0, nl).trim();
				if (n >= size) return buf.toString("utf8").trim();   // the whole file is one line (or has none)
			}
		} finally { try { fs.closeSync(fd); } catch {} }
	}

	// ms since `at` was last updated — Infinity (always "stale") for a cursor with no timestamp at all
	age_ms(at){ const t = Date.parse(at ?? ""); return Number.isFinite(t) ? Date.now() - t : Infinity; }

	/* STEP 5 — rotation. Called before every append: when the inbox's first line is from an earlier calendar
	 * month than now, the already-read portion moves to `logs/inbox/archive/<id>-<YYYY-MM>.jsonl` (appended,
	 * never overwritten), and every cursor is rebased to the shorter file. Only reads the whole file once it
	 * has already decided, from the first line alone, that a rotation is actually due (fix D) — the common
	 * case (every other call, all month) costs one small read, not the whole inbox.
	 *
	 * A STALE cursor (fix D) — one `updates()` has not touched in 7+ days, the legacy `.cursor` file counted
	 * by its own mtime — does not PIN the rotation: it is rebased to 0 instead of to its true remaining
	 * distance, so a conversation nobody has resumed in a week cannot hold the whole inbox hostage forever.
	 * Whatever that stale cursor had not read yet is still in the archive, not lost, just no longer live;
	 * [catch-up.md](ext/remote/doc/catch-up.md) says so. */
	rotate(id){
		const STALE_MS = 7 * 86400000;
		const file = this.file(id);
		let parsed; try { parsed = JSON.parse(this.first_line(file) ?? ""); } catch { return; }
		const at = Date.parse(parsed?.at ?? "");
		if (!Number.isFinite(at)) return;
		const first_date = new Date(at), now = new Date();
		if (first_date.getUTCFullYear() === now.getUTCFullYear() && first_date.getUTCMonth() === now.getUTCMonth()) return;
		let buf; try { buf = fs.readFileSync(file); } catch { return; }   // a rotation is actually due: now the whole file is read, once
		if (!buf.length) return;
		const map = this.load_cursors(id);
		const fresh = [];
		// the legacy key only still matters for a caller that has never gone through `updates()` yet (no entry in `map`)
		if (!map[id]){
			let mtime = 0; try { mtime = fs.statSync(this.cursor_file(id)).mtimeMs; } catch {}
			if (Date.now() - mtime < STALE_MS) fresh.push(this.legacy_offset(id));
		}
		for (const s of Object.values(map)) if (this.age_ms(s.at) < STALE_MS) fresh.push(s.offset ?? 0);
		const keep_from = fresh.length ? Math.min(buf.length, ...fresh) : buf.length;   // nobody fresh is reading: archive everything
		if (keep_from <= 0) return;
		const ym = `${first_date.getUTCFullYear()}-${String(first_date.getUTCMonth() + 1).padStart(2, "0")}`;
		const archive = path.join(path.dirname(file), "archive", `${id}-${ym}.jsonl`);
		fs.mkdirSync(path.dirname(archive), { recursive: true });
		fs.appendFileSync(archive, buf.subarray(0, keep_from));
		fs.writeFileSync(file, buf.subarray(keep_from));
		fs.writeFileSync(this.cursor_file(id), String(Math.max(0, this.legacy_offset(id) - keep_from)));
		for (const k of Object.keys(map)) map[k].offset = Math.max(0, (map[k].offset ?? 0) - keep_from);
		this.save_cursors(id, map);
	}

	touch(id){
		const rows = this.reg().read();
		if (!rows[id]) return;
		rows[id].last_at = stamp();
		this.reg().save(rows);
	}

	// ── a card's owner prompt reaches its creator ───────────────────────

	/* `create_card` already stamps `by` on the card's first line (Cards.js —
	 * checked, nothing to add there). A fresh owner prompt on that card goes
	 * to the creator's inbox when the creator registered as external.
	 * Subscribed here, not in Layers.js: that file is the card assistant/
	 * manager pair, a different minion's fence, and its own `listen()`
	 * already does the analogous thing for THOSE two agents — this is the
	 * same pattern, for a third kind of listener. */
	listen_cards(){
		this.servex.cards.on((id, line, info) => {
			if (!line?.prompt || !info?.fresh) return;
			this.route(id, line.prompt).catch(() => {});
		});
	}

	async route(id, prompt){
		const card = this.servex.cards.canonical(id) ?? id;
		const state = await this.servex.cards.fold(card).catch(() => null);
		const creator = state?.by;
		if (!creator || !this.has(creator)) return;
		this.deliver(creator, prompt.text ?? prompt.raw ?? "", { from: "owner", reply_to: `card ${card}` });
	}

	// ── the MCP tool ─────────────────────────────────────────────────────

	tool(){
		this.servex.mcp.tool({
			name: "updates",
			description: "What arrived for you since your last call: every line, oldest first, at most 50 (`more: true` means call again). Call it at the start of nearly every turn. A cloud agent (claude.ai voice or text, via /mcp/remote) gets NO push: this is the only way it hears that a child agent finished, so call it every turn and never block waiting on an agent (a Servex SDK agent is woken by message and does not need this). YOUR PLACE: a cloud caller passes its claude.ai conversation id as `conversation` on EVERY call (any tool, not only this one); the place is then yours alone, starts at \"now\" the first time, and no other chat's reads can move it. Every answer carries `next`; pass it back as `after` on your next call to acknowledge what you got, so a call cut off mid-wait never loses a line (a repeat is harmless). Calling as the shared name `voice-app` with no `conversation`, you have no stored place: you get the last 30 minutes, nothing is marked read for anyone, and `after: next` pages on. Better: call register_session first, with no `as`, to get your own caller name, so the agents you spawn report to you alone. `peek: true` reads without moving your place. `latest: true` collapses to one row per sender (its latest line and how many arrived). Subscribe to a log with `follow({path, agent: \"<your id>\"})`: its lines are read here too. `wait_s` (0-45, default 0): when there is nothing new, hold the call open and return the moment something arrives, or after `wait_s` seconds, empty.",
			inputSchema: { type: "object", properties: {
				peek: { type: "boolean", description: "Read without marking the lines as seen." },
				latest: { type: "boolean", description: "One row per sender (its latest line, and how many arrived) instead of every line. Default: every line, in order." },
				raw: { type: "boolean", description: "Old name for the default (every line). `raw: false` is the old way to ask for the one-per-sender view — prefer `latest: true`." },
				conversation: { type: "string", description: "Your claude.ai conversation id; pass it on every call. It is your own place, separate from every other chat calling as the same name. Without it, the shared name voice-app has no stored place at all." },
				cap: { type: "number", description: "At most this many events this call. Default 50." },
				wait_s: { type: "number", description: "Hold the call open up to this many seconds (max 45) waiting for something new, instead of returning empty at once. Default 0 (today's behaviour)." },
				after: { type: "string", description: "The `next` value from your previous call: reads on from exactly there and acknowledges everything before it, so a cut-off call never loses a line (a repeat is fine, a loss is not). Without it, your stored place moves on every read." }
			} },
			handler: async (args = {}, ctx = {}) => {
				if (!ctx.caller) return JSON.stringify({ ok: false, error: "updates needs a caller" });
				try {
					this.ensure(ctx.caller);
					// ASK 5 (2026-12-07): every line, in order, is now the default — `latest: true` (or the old `raw: false`) asks for the one-row-per-sender view instead.
					const raw = !(args.latest === true || args.raw === false);
					return JSON.stringify(await this.updates(ctx.caller, { peek: !!args.peek, raw, conversation: args.conversation || ctx.conversation || null, shared: !!ctx.shared, wait_s: args.wait_s, after: args.after ?? null, gone: ctx.gone, ...(Number.isFinite(args.cap) ? { cap: args.cap } : {}) }));
				} catch (e){ return JSON.stringify({ ok: false, error: String(e.message || e) }); }
			}
		});
		this.servex.mcp.tool({
			name: "register_session",
			description: "Register THIS Claude session — a VS Code tab, a terminal, anything Servex did not spawn — as"
				+ " an agent other agents can address. Call it once, near the start. After this, `list_agents` lists you"
				+ " (`kind: \"external\"`); `send_to_agent` to your id, and the owner's words on any card you create with"
				+ " `create_card` (its `by` is you), are appended to your own inbox file instead of trying to reach a live"
				+ " process — there is none, you already are one. Read the inbox with one `Monitor` tailing"
				+ " `logs/inbox/<your id>.jsonl` under Servex's home, with `timeout_ms: 1800000` (30 minutes, the most a Monitor"
				+ " allows; it cannot run forever). Re-arm it at the start of every turn and whenever it expires. Returns the registry row Servex now holds for you.",
			inputSchema: { type: "object", required: ["id", "session_id"], properties: {
				id: { type: "string", description: "The id you want to be addressed by from now on — a short, readable word, e.g. `vscode-recursive-pairs`. Never a uuid." },
				session_id: { type: "string", description: "This session's own Claude session uuid, so a resume can still find you. In a terminal, $CLAUDE_CODE_SESSION_ID." }
			} },
			handler: (args = {}) => { try { return JSON.stringify(this.register(args), null, 2); } catch (e){ return JSON.stringify({ ok: false, error: String(e.message || e) }); } }
		});
	}
}
