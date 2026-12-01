import { div, span, small, a, textarea, button } from "../../core/App/App.js";
import { icon } from "../../core/View/View.js";
import { mentions } from "../../ext/Mention/Mention.js";
import { Faces } from "../cards/Faces.js";
import { append_card, static_cards, servex_base, servex_fetch } from "./inbox.js";
import { Fold } from "../cards/Fold.js";
import CardDir from "../cards/CardDir.js";
import { NeedsRule } from "./NeedsRule.js";
import { AskFold } from "../asks/AskFold.js";

/**
 * NEEDS YOU — one ranked list of everything waiting on the owner, read off the
 * SAME card logs every other AI 2 view already reads (no new datastore, no
 * Servex change, per brief D), PLUS every STALLED line in the asks ledger
 * (`../ai/asks/AskFold.js`'s `AskFold.fold` — the one vocabulary Servex's own
 * `Asks.js` folds the same way, so the two can never disagree). The rule for
 * what counts as "open" lives in `needs-rule.js` (`card_needs`, `is_blocker`),
 * shared with brief E's rail filter and Servex's `list_waiting` tool; the rule
 * for HOW URGENT each one is lives right beside it (`importance()`), shared
 * with the Inbox's score badge and the asks ledger's own page.
 */

/* ── the asks ledger's STALLED lines, shaped like a `card_needs()` row ─────────────────────
 * (asks-ledger/view, deliverable 2) so `need_row()` and `importance()` treat one exactly like
 * the other — one row renderer, one ranking rule, for both sources. */

const ASKS_URL = new URL("../asks.jsonl", import.meta.url).pathname;

const KIND_LABEL = { blocker: "Blocker", decision: "Decision", question: "Question", fyi: "Asked you", stalled: "Stalled" };
const KIND_ICON = { blocker: "block", decision: "fork_right", question: "help", fyi: "chat_bubble", stalled: "hourglass_disabled" };

/* ONE BIG PLAIN LINE PER ITEM (mastermind's judged fix, 2026-09-29 — the first pass had this
   backwards): `n.title` is the SHORT one — the card's own title, "Add a git-safety hook?" — and
   `n.question` is the raw, often-long ask it was placed with, "May I add a hook in
   .claude/settings.json that…". The headline is the short title, plain (not a link-blue
   underline — the row's head anchor carries no default link style, `ai2.css`); the full question
   is one quiet line under it, never cut; the control sits at the right of the same row when it
   fits (`ai2.css`'s `.ai2-need` flex-wraps it below at a narrower width). */
/** Above 90 (INBOX ZERO's own pressing threshold, needs-rule.js) a row's score badge turns
 *  the error colour — the eye should read red only where the list actually means it. */
const SCORE_HOT = 90;

export class Needs {
	static read_text = url => fetch(url, { cache: "no-store" }).then(r => (r.ok ? r.text() : "")).catch(() => "");

	static hours_since(at, now = Date.now()){
		const t = at ? Date.parse(at) : NaN;
		if (!Number.isFinite(t)) return 0;
		return Math.max(0, (now - t) / 3600000);
	}

	/** How long an ask has sat quiet, in words — shown on its row, and also handed to
	 *  `importance()` as `hours_silent` so the row and its own score can never disagree. */
	static silent_words(hours){
		if (hours < 1) return Math.round(hours * 60) + " min";
		if (hours < 48) return hours.toFixed(1) + " h";
		return Math.round(hours / 24) + " d";
	}

	/** A ledger path (e.g. "ai/sessions/2026/09/30/page-audit/page-audit/owner-words.md") as a served url under
	 *  `/framework/` — or `null` when it isn't served at all (`.claude/prompts/...`, the brief's
	 *  own example of a words file to show as plain text instead of a dead link). */
	static words_url(words){
		if (!words || words.startsWith(".claude/")) return null;
		return "/framework/" + String(words).replace(/^\/+/, "");
	}

	static async stalled_rows(){
		const text = await Needs.read_text(ASKS_URL);
		if (!text) return [];
		const folded = AskFold.fold(Fold.parse_lines(text));
		return Object.values(folded).filter(a => a.status === "stalled").map(ask => {
			const hours = NeedsRule.silent_hours(ask);
			return {
				kind: "stalled",
				card: ask.card ?? null,
				ask: ask.id,
				title: ask.title || "Untitled ask",
				question: "Silent " + Needs.silent_words(hours) + (ask.why && !/silent \d+ min/.test(ask.why) ? " — " + ask.why : ""),
				at: ask.status_at ?? ask.at,
				hours_silent: hours,
				owner: ask.owner,
				// A card to open when there is one; otherwise the ledger's own page, filtered to
				// exactly this row's group, so the row is never a dead click.
				url: ask.card ? "/framework/ai/" + ask.card + "/" : "/framework/ai/asks/?status=stalled",
				words: ask.words,
				words_url: Needs.words_url(ask.words),
				control: null,
			};
		});
	}

	/** Every open need across every (non-archived, non-done) card, PLUS every stalled ask, ranked
	 *  by `importance()` — highest first, newest within a tie. `limit` caps how many card logs get
	 *  fetched when Servex is down and this falls back to reading every card's file (brief: "the
	 *  fastest working version first" — a card this old rarely still needs you). */
	static async scan({ limit = 300 } = {}){
		const [card_rows, stalled] = await Promise.all([
			Needs.waiting().then(served => served ?? Needs.file_scan(limit)),
			Needs.stalled_rows(),
		]);
		const now = Date.now();
		return [...card_rows, ...stalled]
			.map(n => ({ ...n, score: NeedsRule.importance(n, now) }))
			.sort((x, y) => y.score - x.score || Date.parse(y.at ?? 0) - Date.parse(x.at ?? 0));
	}

	/** The pre-Servex fallback: every card's own `page.jsonl`, read straight off the static site
	 *  (production has no Servex at all). What `scan_needs()` used to do unconditionally. */
	static async file_scan(limit){
		const cards = (await static_cards()) ?? [];
		const live = cards.filter(c => c.status !== "archived" && c.status !== "done")
			.sort((a, b) => Date.parse(b.last ?? b.created ?? 0) - Date.parse(a.last ?? a.created ?? 0))
			.slice(0, limit);
		const rows = await Promise.all(live.map(async c => {
			const text = await Needs.read_text(CardDir.url(c.id) + "page.jsonl");
			if (!text) return [];
			return NeedsRule.card_needs(c.id, Fold.parse_lines(text), c).map(n => ({ ...n, url: "/framework/ai/" + c.id + "/" }));
		}));
		return rows.flat();
	}

	/* Servex's `GET /waiting` runs the same rule (`card_needs`, needs-rule.js) over every
	   card and answers in ONE request. Reading each card's page.jsonl here instead was 300
	   requests every 20 s on every AI 2 page (measured 09-29); that scan is now only the
	   fallback when Servex is down (production, static). Null means "ask the files". */
	static async waiting(){
		try {
			const res = await servex_fetch(servex_base() + "/waiting");
			const rows = res.ok ? await res.json() : null;
			return Array.isArray(rows) ? rows.map(n => ({ ...n, url: "/framework/ai/" + n.card + "/" })) : null;
		} catch { return null; }
	}

	/* ── ONE SHARED SCAN, for the tab AND brief E's rail filter (contract: "one concept, one
	 *    flag, one source of truth" — do not invent a second way to decide this). ── */
	static state = { rows: [], ids: new Set(), ready: false };

	static readers = new Set();

	static timer = null;

	static inflight = null;

	static refresh(){
		if (Needs.inflight) return Needs.inflight;
		Needs.inflight = Needs.scan().then(rows => {
			Needs.state = { rows, ids: new Set(rows.map(r => r.card)), ready: true };
			Needs.readers.forEach(fn => fn(Needs.state));
			return Needs.state;
		}).finally(() => { Needs.inflight = null; });
		return Needs.inflight;
	}

	/** Subscribe to the shared, live-ish need list — `fn(state)` at once (with whatever is known
	 *  already) and again on every refresh. Polls gently (like `CardList`, `inbox.js`) while at
	 *  least one reader is watching; `needs_soon()` asks for a refresh right now, right after this
	 *  page's own write (choosing, answering) so the row leaves the list without waiting a poll. */
	// The 20 s tick skips itself while the tab is hidden (2026-09-30 soak: this was
	// one of several pollers running full speed forever behind a hidden tab) and
	// catches up the moment it is looked at again.
	static tick = () => { if (!document.hidden) Needs.refresh(); };

	static watch(fn){
		Needs.readers.add(fn);
		fn(Needs.state);
		if (!Needs.timer){
			Needs.refresh();
			Needs.timer = setInterval(Needs.tick, 20000);
			document.addEventListener("visibilitychange", Needs.tick);
		}
		return () => {
			Needs.readers.delete(fn);
			if (!Needs.readers.size){ clearInterval(Needs.timer); Needs.timer = null; document.removeEventListener("visibilitychange", Needs.tick); }
		};
	}

	static soon = () => Needs.refresh();

	/** ONE CARD'S OWN OPEN NEEDS (brief E's "Reviewed ✓" control, `card.js`) — read off the
	 *  SAME shared scan every other reader here uses, never a second idea of "does this card
	 *  still need the owner". Empty once nothing here is open on that card. */
	static for_card = id => Needs.state.rows.filter(r => r.card === id);

	/** An Inbox row's importance badge: its card's highest open need, or null when nothing is open.
	 *  Lives here (not in inbox.js) so inbox.js never imports needs.js — needs.js imports inbox.js. */
	static score_for = id => { const open = Needs.for_card(id); return open.length ? Math.max(...open.map(n => NeedsRule.importance(n, Date.now()))) : null; };

	/* ── the tab's own drawing ─────────────────────────────────────────────── */

	static stamp = () => {
		const d = new Date(), off = -d.getTimezoneOffset(), p = n => String(Math.abs(n)).padStart(2, "0");
		return new Date(d.getTime() + off * 60000).toISOString().slice(0, 19) + (off < 0 ? "-" : "+") + p(Math.trunc(off / 60)) + ":" + p(off % 60);
	};

	/* "the ask/title, 5-8 words, not raw dictation" — the plain first sentence, cut short. Full
	   words are still there in `title="…"` and behind the card link, never lost, just not the
	   headline. */
	static short_title(text){
		const words = String(text ?? "").replace(/\s+/g, " ").trim().split(" ");
		return (words.length > 9 ? words.slice(0, 8).join(" ") + "…" : words.join(" ")) || "Untitled";
	}

	static decision_control(n, on_done){
		let $err;
		div.c("ai2-need-options", () => {
			(n.options ?? []).forEach(o => {
				button.c("ai2-need-opt").attr("type", "button").attr("title", o.caveat ?? "")
					.text(o.say)
					.click(async () => {
						const res = await append_card(n.card, { chose: { decision: n.ask, option: o.say, at: Needs.stamp(), by: "owner" } });
						res?.ok ? on_done() : $err.el.hidden = false;
					});
			});
			$err = small.c("ai2-need-err muted").attr("hidden", "").text("Could not write that — is Servex running?");
		});
	}

	static reply_control(n, on_done){
		let $field, $err;
		div.c("ai2-need-reply", () => {
			$field = textarea.c("ai2-need-field").attr("placeholder", "Your answer…").attr("rows", "1")
				.on("keydown", e => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) go(); });
			button.c("ai2-need-send prim").attr("type", "button").text("Answer").click(go);
			$err = small.c("ai2-need-err muted").attr("hidden", "").text("Could not write that — is Servex running?");
		});
		async function go(){
			const text = $field.el.value.trim();
			if (!text) return;
			const res = await append_card(n.card, { answer: { question: n.ask, text, at: Needs.stamp(), by: "owner" } });
			res?.ok ? on_done() : $err.el.hidden = false;
		}
	}

	static need_row(n){
		let $row;
		$row = div.c("ai2-need ai2-need-" + n.kind, () => {
			a.c("ai2-need-head").href(n.url).append(() => {
				icon(KIND_ICON[n.kind] ?? "flag");
				div.c("ai2-need-body", () => {
					div.c("ai2-need-headline flex v-center gap-25", () => {
						// THE SCORE, ON EVERY ROW (brief D's own words) — `importance()`'s number,
						// attached by `scan_needs()` before this ever draws.
						span.c("ai2-need-score" + (n.score >= SCORE_HOT ? " ai2-need-score-hot" : ""))
							.attr("title", "importance " + n.score + "/100").text(String(n.score));
						if (n.kind === "blocker") span.c("ai2-need-blocker-flag").text("Blocker");
						mentions(span.c("ai2-need-title").text(n.title || Needs.short_title(n.question)).el);
					});
					// The full ask, ONE quiet line (mastermind's judged fix, 2026-09-29: "one muted
					// line" — CSS truncates it with an ellipsis rather than wrapping to three or
					// four, which is most of why only ~6 items fit above the fold at 1920 instead
					// of the wanted 8-10; the whole sentence is still there in `title=`, and never
					// lost — it is also the card link's own visible text, one click away). Shown
					// only when it says more than the title already does (the "card" pseudo-ask's
					// `question` IS its `title`).
					if (n.question && n.question !== n.title)
						mentions(small.c("ai2-need-question muted").attr("title", n.question).text(n.question).el);
					small.c("ai2-need-meta muted")
						.text([KIND_LABEL[n.kind], n.owner ? "owner " + n.owner : null, Faces.when(n.at)].filter(Boolean).join(" · "));
					// A stalled ask's own two links (deliverable 2): its card (already the row's
					// own head link, when it has one) and its words — a second line, since a
					// card-having ask's head link is already spent on the card.
					if (n.kind === "stalled" && (n.words_url || n.words)) div.c("ai2-need-words flex wrap gap-25", () => {
						if (n.words_url) a.c("ai2-link page-link").href(n.words_url).text("its words");
						else small.c("muted").text(n.words);   // .claude/prompts/... isn't served — shown as plain text
					});
				});
			});
			div.c("ai2-need-control", () => {
				if (n.control === "decision" && n.options?.length) Needs.decision_control(n, remove);
				else if (n.control === "reply") Needs.reply_control(n, remove);
			});
		});
		function remove(){ $row.el.remove(); Needs.soon(); }
	}

	/** The whole tab: nothing but the ranked list (deliverable 1 — "nothing else on the tab"). */
	static view(){
		let $box;
		const $root = div.c("ai2-needs-list", () => { $box = div.c("ai2-needs-rows"); });
		const draw = s => $box.empty(() => {
			if (!s.ready) return void small.c("muted").text("Reading the cards…");
			if (!s.rows.length) return void span.c("ai2-needs-empty").text("Nothing needs you");
			s.rows.forEach(n => Needs.need_row(n));
		});
		// ⚠ No unsubscribe: the AI 2 root page's content() runs once and never tears down, same as
		// `board()`'s own log subscriptions just below it in page.js.
		Needs.watch(draw);
		return $root;
	}
}

export default Needs;
