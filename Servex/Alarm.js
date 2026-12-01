import { stamp } from "./home.js";

/* ALARM — tell the owner loudly, and again while it lasts (memory-zombies, 2026-11-30, the owner: "alert loudly and early …
 * repeat it while the condition lasts"; "never let agents sit silently queued"). One call reaches two places:
 *   1. an owner_note (the owner's Inbox on the site), and
 *   2. the voice app's `updates` inbox (External.deliver), for each id in SERVEX_ALARM_TO (default `voice-app`) that is registered.
 * `raise(key, note)` posts at once the first time and then at most once per `every_ms` (SERVEX_ALARM_EVERY_MIN, default 10) for
 * the same key; `clear(key)` ends the episode, so the next raise posts at once again. One `alarm` line on the `servex` log per post.
 * Used by Relief.js (low commit headroom) and Heartbeat.js (a spawn held at the gate). Doc: Servex/doc/processes.md, "Alarms". */
export default class Alarm {
	constructor({ servex = null, every_ms = (Number(process.env.SERVEX_ALARM_EVERY_MIN) || 10) * 60000, to = process.env.SERVEX_ALARM_TO ?? "voice-app" } = {}){
		this.servex = servex;
		this.every_ms = every_ms;
		this.to = String(to).split(",").map(s => s.trim()).filter(Boolean);
		this.last = new Map();   // key -> when it last posted
		this.sent = [];          // the last 20 posts, newest last: { key, title, at, to }
	}

	/* Post `{title, text, kind, links}` now, unless the same key posted less than every_ms ago. Returns true when it posted. */
	raise(key, { title, text, kind = "risk", links = [] } = {}, now = Date.now()){
		const prev = this.last.get(key);
		if (prev != null && now - prev < this.every_ms) return false;
		this.last.set(key, now);
		const sv = this.servex, to = [];
		try { sv?.cards?.owner_note?.({ title, text, kind, links, by: "servex-alarm" })?.catch?.(() => {}); } catch {}
		for (const id of this.to){
			try { if (sv?.agents?.external?.has?.(id)){ sv.agents.external.deliver(id, `⚠ ${title}. ${text}`, { from: "servex-alarm" }); to.push(id); } } catch {}
		}
		const entry = { type: "alarm", at: stamp(), key, title, text, kind, to };
		sv?.log?.append?.("servex", entry)?.catch?.(() => {});
		this.sent.push({ key, title, at: entry.at, to }); if (this.sent.length > 20) this.sent.shift();
		return true;
	}

	/* The condition is over: the next raise for this key posts at once. */
	clear(key){ return this.last.delete(key); }

	active(){ return [...this.last.keys()]; }
}
