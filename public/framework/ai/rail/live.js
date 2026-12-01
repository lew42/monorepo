import { div, span, small, button, h3, p, a, form, input, details, summary } from "../../core/App/App.js";
import { View, icon } from "../../core/View/View.js";
import { usage_rail } from "../AITask/usage.js";
import { servex_base, servex_fetch, card_stream, agent_frames } from "./inbox.js";
import { Faces } from "../cards/Faces.js";
import { md_into, who_label, speak } from "../cards/CardChat.js";
import { Processes } from "./Processes.js";

// Architecture and design decisions: doc/live-notes.md
export const LIVE = "live";

View.stylesheet(import.meta, "../AITask/ai.css");

// The three limits, in the words the owner reads them by.
const LABELS = { session: "5-hour", weekly_scoped: "weekly Fable", weekly_all: "weekly all" };
const ORDER = ["session", "weekly_scoped", "weekly_all"];
const PAUSED = "dispatch is paused";

// The always-on sessions: running, but their every sentence is not news.
const QUIET = new Set(["assistant-fast", "master-assistant-master", "dispatcher"]);
/** "task-mastermind-live-v3" -> "Live v3": the topic, in words. The role is the small line. */
const KNOWN = { "assistant-fast": ["Fast assistant", "answers you"], "master-assistant-master": ["Master assistant", "keeps watch"], dispatcher: ["Dispatcher", "starts tasks"] };
const ROLES = { "task-mastermind": "runs this task", minion: "builds a piece", mastermind: "runs the whole system" };
const plain_name = a => {
	if (KNOWN[a.id]) return KNOWN[a.id][0];
	const role = String(a.role ?? ""), id = String(a.id);
	const topic = (role && id.startsWith(role + "-") ? id.slice(role.length + 1) : id).replace(/^(task-)?(mastermind|minion)-/, "").replace(/-/g, " ");
	return topic[0].toUpperCase() + topic.slice(1);
};
const newer = (a, b) => (Date.parse(a ?? 0) > Date.parse(b ?? 0) ? a : b);

export function live_model({ prompts, day }){
	const log = card_stream(LIVE);
	const readers = new Set();
	let agents = [], usage = null, moment = null, pool = [];

	const changed = () => readers.forEach(fn => fn());

	// Process monitor: doc/live-notes.md
	const proc = Processes.create(changed);

	async function poll_agents(){
		if (document.hidden) return;
		try { const list = await (await servex_fetch(servex_base() + "/api/agents")).json(); agents = Array.isArray(list) ? list : []; }
		catch { agents = []; }
		changed();
	}
	async function poll_pool(){
		if (document.hidden) return;
		try {
			const res = await fetch(servex_base() + "/api/worktrees");
			const body = res.ok ? await res.json() : null;
			pool = Array.isArray(body?.slots) ? body.slots : [];
		} catch { pool = []; }
		changed();
	}
	/* The raw snapshot: the meters need each limit's `group` and `resets_at`. */
	async function poll_usage(){
		if (document.hidden) return;
		try { usage = await (await servex_fetch(new URL("../usage.json", import.meta.url), { cache: "no-store" })).json(); }
		catch { usage = null; }
		changed();
	}

	// Finished task persistence: doc/live-notes.md
	let landed_dirs = new Set();
	async function poll_tasks_json(){
		if (document.hidden) return;
		try {
			const rows = (await (await servex_fetch(new URL("../tasks.json", import.meta.url), { cache: "no-store" })).json())?.tasks ?? [];
			landed_dirs = new Set(rows.filter(r => r.landed).map(r => r.dir.split("/").pop()));
		} catch { /* leave the last-known set in place — a fetch hiccup must never UN-hide a task that was already confirmed landed */ }
		changed();
	}

	function limits(){
		const all = usage?.utilization?.limits ?? [];
		return [...all].sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind));
	}

	agent_frames(event => {
		if (!["agent_msg", "result", "error"].includes(event.type) || !event.card) return;
		const i = agents.findIndex(a => a.id === event.card.id);
		if (i === -1) agents.push(event.card); else agents[i] = event.card;
		if (!QUIET.has(event.card.id)) moment = newer(event.at, moment);
		changed();
	});

	poll_agents(); poll_usage(); poll_pool(); poll_tasks_json();
	setInterval(poll_agents, 30000);
	setInterval(poll_usage, 60000);
	setInterval(poll_pool, 30000);
	setInterval(poll_tasks_json, 30000);
	document.addEventListener("visibilitychange", () => { if (!document.hidden){ poll_agents(); poll_usage(); poll_pool(); poll_tasks_json(); } });
	log.on(changed);
	log.ready.then(changed);
	prompts.on(changed);

	function cleared(){
		const out = new Map();
		log.entries.forEach(e => { if (e.type === "clear" && e.ref) out.set(e.ref, e.at); });
		return out;
	}

	function tasks(){
		const by_id = new Map();
		const landed = new Set(day.landings.map(l => l.task));
		day.opened.forEach(o => by_id.set(o.task, { id: o.task, title: o.task, line: o.sentence,
			state: landed.has(o.task) ? "landed" : "working", at: o.at, url: `/framework/ai/${day.date}/` }));   // the day page: task folders moved into the sessions store, so <date>/<task>/ 404s (2026-10-13)
		prompts.entries.forEach(e => {
			if (e.type !== "task" || !e.id) return;
			const was = by_id.get(e.id) ?? {};
			by_id.set(e.id, { ...was, id: e.id, title: e.title ?? was.title ?? e.id, state: e.state ?? was.state,
				line: e.now ?? was.line ?? e.brief ?? "", at: e.at, paused: String(e.now ?? "").startsWith(PAUSED) });
		});
		by_id.forEach(t => { if (t.paused && t.state !== "landed") Object.assign(t, { state: "not-started",
			line: "never started — spoken while dispatch was paused; say it again to start it" }); });
		return [...by_id.values()].filter(t => t.state !== "landed" && !landed_dirs.has(t.id));
	}

	function running(){
		// ⚠ NO " — now" SUFFIX; ⚠ Dormant is not running: see doc/live-notes.md
		return agents.filter(a => !["stopped", "dormant", "gone"].includes(a.state)).map(a => ({ id: a.id, title: plain_name(a), talkable: !!a.model,
			state: a.state, line: KNOWN[a.id]?.[1] ?? ROLES[a.role] ?? (a.state === "working" ? "working" : ""),
			at: a.started_at })).sort((x, y) => (y.state === "working") - (x.state === "working"));
	}

	function pool_rows(slots){
		const ago = at => { const m = Math.max(0, Math.round((Date.now() - Date.parse(at)) / 60000));
			return m < 60 ? m + " min" : Math.round(m / 6) / 10 + " h"; };
		return slots.map(s => {
			const taken = s.state === "taken";
			const since = taken ? s.taken_at : s.idle_since;
			return { id: s.id, title: s.id, state: s.state,
				line: (taken ? "taken by " + (s.taken_by ?? "?") : s.state === "ready" ? "free" : "getting ready")
					+ (since ? " · " + (taken ? "" : "idle ") + ago(since) : "") };
		});
	}

	const hide = list => { const c = cleared(); return list.filter(it => !c.has(it.id) || newer(it.at, c.get(it.id)) !== c.get(it.id)); };

	return {
		log,
		/** The selected agent, `{id, clicked}` — see live_full, below. */
		sel: null,
		/** Its conversation, built once and kept across redraws (draft and all). */
		current: null,
		talk(id, $col){
			if (this.current?.id !== id){
				this.current?.close();
				$col.append(() => { this.current = new AgentTalk({ id, name: agents.find(a => a.id === id) ? plain_name(agents.find(a => a.id === id)) : id }); });
			}
			return this.current;
		},
		on(fn){ readers.add(fn); return () => readers.delete(fn); },

		/** The card, as the rail and the page draw it. `at` is the newest moment
		 *  of anything in it — which is what lifts it to the top of the rail. */
		item(){
			const t = hide(tasks()), a = hide(running());
			let at = moment;
			log.entries.forEach(e => { at = newer(e.at, at); });
			t.forEach(x => { at = newer(x.at, at); });
			// The preview's last words are the last REPLY — a sentence written for
			// you. An `update` line is "<agent-id> finished a turn", and the owner's
			// rule is "the id shouldn't be in the card preview on the left".
			const last = [...log.entries].reverse().find(e => e.type === "reply");
			const lim = limits();
			const bars = lim.map(l => ({ kind: l.kind, label: LABELS[l.kind] ?? l.kind, percent: l.percent, severity: l.severity }));
			const landed = day.landings.slice(-5).reverse().map(l => ({ id: l.task, title: l.task.replace(/-/g, " "), line: l.sentence, at: l.at, url: `/framework/ai/${day.date}/` }));   // the day page lists it; <date>/<task>/ is the retired folder format
			return { id: LIVE, kind: "live", landed, icon: "speed", title: "Live", author: "servex", at,
				usage: lim.length ? { utilization: { limits: lim } } : null, bars, agents: a, tasks: t, pool: pool_rows(pool), processes: proc.data(), last: last?.text ?? "", links: [], transcript: [] };
		},

		/** Everything the Live card's chat shows: its own log, plus today's task
		 *  openings and landings as update lines. */
		entries(){
			const day_lines = [
				...day.opened.map(o => ({ type: "update", at: o.at, ref: o.task, text: `${o.task} opened — ${o.sentence}` })),
				...day.landings.map(l => ({ type: "update", at: l.at, ref: l.task, text: `${l.task} landed — ${l.sentence}` })),
			];
			// "<agent> finished a turn" / "started" lines are noise in a chat you read.
			// A `focus` line is an instruction to the page (page.js), not something said.
			return [...log.entries.filter(e => e.type !== "focus" && !(e.type === "update" && /( finished a turn| started| stopped)$/.test(e.text ?? ""))), ...day_lines];
		},

		clear(id){
			return servex_fetch(servex_base() + "/log/cards/" + LIVE, { method: "POST", headers: { "content-type": "application/json" },
				body: JSON.stringify({ type: "clear", ref: id, by: "owner" }) }).catch(() => null);
		},
	};
}

export function live_row(it){
	div.c("ai2-row-head flex gap-25", () => {
		span.c("ai2-dot");
		icon(it.icon);
		span.c("ai2-row-title").text(it.title);
		small.c("ai2-row-when muted").text(Faces.clock(it.at));
	});
	// No usage bars here (ai2-lead audit, 2026-09-25): the same three already sit,
	// labelled, at the top of the rail, and three unlabelled thin bars read as nothing.
	div.c("ai2-row-foot flex v-center gap-25", () => {
		const workingAgents = it.agents?.filter(a => a.state === "working")?.length ?? 0;
		const totalAgents = it.agents?.length ?? 0;
		const five_hour = it.bars?.find(b => b.kind === "session" || b.label?.toLowerCase()?.includes("5h") || b.kind === "5h")?.percent ?? 0;
		const desc = `${totalAgents} agents · ${workingAgents} working · ${five_hour}%`;
		small.c("ai2-row-line muted").text(desc);
	});
}

// Architecture: doc/live-notes.md. Doc: doc/columns.md
export function live_full(it, model){
	div.c("ai2-full-head flex v-center gap-25", () => {
		icon(it.icon);
		span.c("ai2-full-title").text("Live");
	});

	// ⚠ NOTHING OPENS UNTIL YOU CLICK: see doc/live-notes.md
	const $col = div.c("ai2-live-talk-col", () => {
		a.c("ai2-live-back").attr("tabindex", "0").text("← Live").click(() => {
			if (model.sel) model.sel.clicked = false;
			place(model, $col, rows);
		});
	});

	const rows = new Map();
	const list = (title, items, empty, { clearable, talkable, fold, cls = "", extra } = {}) => div.c("ai2-live-section " + cls, $sec => {
		h3(title);
		if (!items.length) small.c("muted").text(empty);
		const item = x => {
			const talks = talkable && x.talkable;
			const $row = div.c("ai2-live-item" + (talks ? " ai2-live-talkable" : ""), () => {
				span.c("ai2-live-state ai2-live-" + x.state).text(x.state.replace("-", " "));
				span.c("ai2-live-name").text(x.title);
				if (x.line) small.c("ai2-live-line muted").text(x.line);
				const proc_line = extra?.(x);
				if (proc_line) small.c("ai2-live-line ai2-proc-badge muted").text(proc_line);
				if (clearable) button.c("ai2-clear").attr("type", "button").attr("title", "clear — it comes back if it changes again")
					.text("✕").click(() => model.clear(x.id));
			});
			if (!talks) return;
			rows.set(x.id, $row);
			$row.attr("title", "click to talk to " + x.id);
			$row.click(() => {
				model.sel = { id: x.id, clicked: true };
				place(model, $col, rows);
			});
		};
		const idle = fold ? items.filter(x => x.state === "idle") : [];
		items.filter(x => !idle.includes(x)).forEach(item);
		if (idle.length) details.c("ai2-live-idle", () => { summary(idle.length + " idle"); idle.forEach(item); });
	});

	if (it.pool?.length) list("Worktree pool", it.pool, "", { cls: "ai2-live-pool" });
	const running_by_id = Processes.running_index(it.processes?.running);
	div.c("ai2-live-run-col", () => {
		list("Running now", it.agents, "nothing is running", { talkable: true, fold: true, cls: "ai2-live-running",
			extra: x => Processes.badge(x.id, x.state, running_by_id) });
		Processes.section(it.processes);
	});
	div.c("ai2-live-tasks", () => {
		list("Working on", it.tasks, "nothing in progress", { clearable: true });
		div.c("ai2-live-section", () => {
			h3("Just landed");
			if (!it.landed.length) small.c("muted").text("nothing yet today");
			it.landed.forEach(x => div.c("ai2-live-item", () => {
				span.c("ai2-live-state").text(Faces.clock(x.at));
				a.c("ai2-live-name").href(x.url).text(x.title);
				if (x.line) small.c("ai2-live-line muted").text(x.line);
			}));
		});
	});
	place(model, $col, rows);
}

const wide = $col => Number(getComputedStyle($col.el).getPropertyValue("--ai2-live-cols")) >= 3;

function place(model, $col, rows, { remeasure = false } = {}){
	const card = $col.el.closest(".ai2-card-live");
	if (!card) return;
	model.placing = () => place(model, $col, rows, { remeasure: true });
	if (!model.ro){
		model.ro = new ResizeObserver(() => model.placing?.());
		model.ro.observe(card);
	}

	// ⚠ wide() forces synchronous layout: see doc/live-notes.md
	if (remeasure || model.is_wide === undefined) model.is_wide = wide($col);
	const sel = model.sel, is_wide = model.is_wide;
	card.classList.toggle("ai2-live-nosel", !sel);
	const take = !is_wide && !!sel?.clicked;
	if (take !== card.classList.contains("ai2-live-takeover")){
		if (take){ model.scroll = card.scrollTop; card.classList.add("ai2-live-takeover"); card.scrollTop = 0; }
		else { card.classList.remove("ai2-live-takeover"); card.scrollTop = model.scroll ?? 0; }
	}

	rows.forEach(($row, id) => $row.el.classList.toggle("ai2-live-open", id === sel?.id && (is_wide || take)));
	const talk = sel && (is_wide || take) ? model.talk(sel.id, $col) : null;
	if (!talk){ model.current?.view.el.remove(); return; }
	if (talk.view.el.parentNode !== $col.el) $col.el.append(talk.view.el);
	if (talk.focused && document.activeElement !== talk.$input.el) talk.$input.el.focus();


	talk.view.el.style.marginBlockStart = "";
}

// Agent talk panel: doc/live-notes.md. ⚠ Built once and reused; see place() above
export class AgentTalk {
	constructor(...args){ this.assign(...args); this.initialize(); }
	assign(...args){ return Object.assign(this, ...args); }

	initialize(){
		this.seen = new Set();
		this.focused = false;
		this.pending = [];
		this.view = div.c("ai2-talk", () => {
			span.c("ai2-talk-title").text(this.name ?? this.id);   // whose conversation this is
			this.$lines = div.c("ai2-talk-lines");
			form.c("ai2-talk-form", () => {
				this.$input = input.c("ai2-talk-input").attr("type", "text").attr("placeholder", "say something to " + (this.name ?? this.id));
				button.c("ai2-talk-send prim").attr("type", "submit").text("Send");
			}).on("submit", e => { e.preventDefault(); this.send(); });
			this.$status = small.c("ai2-talk-status");
		});
		this.$input.on("focus", () => { this.focused = true; });
		// ⚠ Redraw detaches box; check focus again after reattach
		this.$input.on("blur", () => setTimeout(() => { this.focused = document.activeElement === this.$input.el; }, 0));
		this.off = agent_frames(e => { if (e.agent === this.id) this.ready ? this.line(e) : this.pending.push(e); });
		this.backlog();
	}

	backlog(){
		servex_fetch(servex_base() + "/log/agent-" + encodeURIComponent(this.id) + "?n=" + this.constructor.BACKLOG)
			.then(r => (r.ok ? r.json() : [])).catch(() => [])
			.then(list => {
				(Array.isArray(list) ? list : []).forEach(e => this.line(e));
				this.ready = true;
				this.pending.splice(0).forEach(e => this.line(e));
			});
	}

	said(e){
		const clip = t => (t.length > 400 ? t.slice(0, 400) + "…" : t);
		if (e.type === "agent_msg" && e.from === "owner" && String(e.reply_to ?? "").startsWith("card ")) return;   // a card-relayed copy: the words are already on the card as prompt lines
		if (e.type === "agent_msg" && e.from === "owner") return { cls: "chatbox-you", who: "owner", label: 1, text: e.text };
		if (e.type === "agent_msg") return { cls: "chatbox-update", who: e.first ? "brief" : (e.from ?? "message"), text: clip(e.text ?? "") };
		if (e.type === "transcript" && !e.meta) return { cls: "chatbox-reply", who: this.id, label: 1, text: e.text };
		if (e.type === "tool" && !e.nested) return { cls: "chatbox-update", who: "", text: "used " + e.name };
		if (e.type === "error") return { cls: "chatbox-update", who: "error", text: e.text };
		if (e.type === "result" && e.stopped) return { cls: "chatbox-update", who: "", text: "stopped" };
	}

	line(e){
		const s = this.said(e);
		if (!s?.text) return;
		const key = [e.at, e.type, e.text ?? e.name].join("|");
		if (this.seen.has(key)) return;
		this.seen.add(key);
		speak(this.$lines, { cls: s.cls, who: s.who, text: s.text, sender: s.label ? s.who : "", at: e.at });
		const el = this.$lines.el;
		while (el.children.length > this.constructor.KEEP) el.firstElementChild.remove();
		this.fold();
	}

	fold(){
		const kids = [...this.$lines.el.children], keep = this.constructor.SHOWN;
		kids.forEach((c, i) => { c.style.display = this.open || i >= kids.length - keep ? "" : "none"; });
		if (!this.$more) this.$more = button.c("ai2-talk-more ai2-word").attr("type", "button").click(() => { this.open = !this.open; this.fold(); });
		if (this.$more.el.nextSibling !== this.$lines.el) this.$lines.el.before(this.$more.el);
		this.$more.el.style.display = kids.length > keep ? "" : "none";
		this.$more.text(this.open ? "Hide earlier messages" : "Show earlier messages");
	}

	send(){
		const text = this.$input.el.value.trim();
		if (!text) return;
		this.$status.text("sending…");
		servex_fetch(servex_base() + "/api/agents/" + encodeURIComponent(this.id) + "/message", {
			method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text }),
		})
			.then(r => r.json().catch(() => ({})).then(body => {
				if (!r.ok) throw new Error(body.error || "Servex answered " + r.status);
			}))
			.then(() => { this.$input.el.value = ""; this.$status.text(""); },
				e => this.$status.text("Not sent — " + (e.message === "Failed to fetch" ? "Servex is not answering." : e.message)));
	}

	close(){
		this.off?.();
		this.view.el.remove();
	}
}
AgentTalk.BACKLOG = 300;
AgentTalk.SHOWN = 6;
AgentTalk.KEEP = 60;

export function usage_head(model){
	const $box = div.c("ai2-usage-top");
	let drawn = "";
	const paint = () => {
		const it = model.item(), sig = JSON.stringify(it.usage);
		if (sig === drawn) return;
		drawn = sig;
		$box.empty(() => {
			if (!it.usage) return;
			usage_rail(it.usage, LABELS);
		});
	};
	model.on(paint); paint();
	return $box;
}
