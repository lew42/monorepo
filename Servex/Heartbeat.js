import fs from "fs";
import path from "path";
import { place, stamp } from "./home.js";
import Budget from "./Budget.js";
import SessionRecord from "../Server/SessionRecord.mjs";
import Landed from "./Landed.js";

/* THE HEARTBEAT — a task's owner that goes quiet is asked how it is doing; one
 * that died is revived; only when that fails does the owner of the machine hear.
 * Doc: Servex/doc/task-loop.md, "The heartbeat". Plain node over agent events
 * (`agents.watch`) and messages (`agents.send`), so any harness can feed it.
 *
 * Watched: every OPEN task (Landed.js: not complete or stopped) that opted in —
 * line 1 dated at/after SERVEX_HEARTBEAT_SINCE, or line 1 `heartbeat: true` — so
 * the boot sweep never wakes weeks-old tasks. Only its owner is watched: the latest assign's
 * agent (a fresh session that took over writes one), or that id's resumed successor. */
/** The one inbox reader (Heartbeat and TaskLoop share it): `{lines, unread}` of an inbox.jsonl. Unread = text lines at or after the LAST `read_upto` mark's
 * NUMBER (not its position), so a line appended between a read and its mark is still unread. */
export function read_inbox(file){
    let lines; try { lines = fs.readFileSync(file, "utf8").split("\n").flatMap(l => { try { return l.trim() ? [JSON.parse(l)] : []; } catch { return []; } }); } catch { return null; }
    const from = lines.findLast(l => l.read_upto !== undefined)?.read_upto ?? 0;
    return { lines, unread: lines.slice(from).filter(l => l.text !== undefined) };
}
export const CHECK = "Status check: where are you at? No change of plan needed; just a line on what you're doing.";
const FROM = "servex-heartbeat";
const OUTPUT = new Set(["tool", "transcript", "delta", "result"]);   // events an agent makes itself (a sign it is working)

export default class Heartbeat {

    constructor(...args){ Object.assign(this, ...args); this.initialize(); }

    initialize(){
        const env = (k, d) => Number(process.env[k]) || d;
        this.silent_ms ??= env("SERVEX_HEARTBEAT_SILENT_MIN", 5) * 60000;
        this.revive_gap_ms ??= env("SERVEX_HEARTBEAT_REVIVE_GAP_S", 30) * 1000;
        this.since ??= Date.parse(process.env.SERVEX_HEARTBEAT_SINCE || "2026-09-29T13:00:00-05:00");
        this.queue_file ??= place("heartbeat-queue.json");   // revives waiting on the gate survive a restart
        this.seen = new Map();        // agent id -> { at, tool_at } — its last sign of life
        this.watch = new Map();       // task.jsonl -> { owner, card, check_at, answered, told }
        this.stopped_by = new Map();  // agent id -> { by, at } — stopped on purpose, never revived
        this.gate = new Map();        // a queued spawn spec -> { at, reason, told }
        /* NEVER SILENTLY QUEUED (the owner, 2026-11-30: "If anything is held more than 1 minute, alert the owner immediately with
         * the reason"): past gate_alert_ms a held spawn raises the alarm (Alarm.js: the owner's Inbox and the voice app), again
         * every 10 minutes while anything is still held. SERVEX_GATE_ALERT_S moves the line. */
        this.gate_alert_ms ??= env("SERVEX_GATE_ALERT_S", 60) * 1000;
        this.admitted = new WeakSet();
        this.booted = Date.now();
        this.last_revive = 0;
    }

    get agents(){ return this.servex.agents; }

    /* taskloop-gate, 2026-09-29: the opt-in test, shared with TaskLoop.js so
     * a boot sweep never touches a task from before this feature existed.
     * `state` is a task's line-1 assign (or TaskLoop's merged assign, which
     * carries line 1's fields through unchanged either way). */
    opted_in(state){
        return !!state && (state.heartbeat === true || Date.parse(state.requested_at) >= this.since);
    }

    /* Hooks on the INSTANCE, the same way Servex's spawn gate wraps `spawn`. */
    start(){
        const a = this.agents, watch = a.watch.bind(a), stop = a.stop.bind(a);
        a.watch = (event, agent) => { watch(event, agent); try { this.saw(event, agent); } catch {} };
        // only a stop that names its caller is ON PURPOSE (Agents.stop's contract); Servex's own stops (the reaper, LRU, one-pass) pass no `by` and stay revivable (2026-12-07)
        a.stop = (id, opts) => { if (opts?.by && !this.stopped_by.has(id)) this.stopped_by.set(id, { by: opts.by, at: stamp() }); return stop(id, opts); };
        a.stopped_on_purpose = id => this.stopped_by.get(id);   // wake_parent never revives these (rule 4c.2)
        a.task_dir_of = id => { for (const [f, w] of this.watch) if (w.owner === id) return path.dirname(f); };
        a.find_task_dir = row => this.find_task_dir(row);
        a.forget_stop = id => this.stopped_by.delete(id);   // the revive guard's last resort (Agents.task_dir_for)
        this.servex.on?.("admitted", spec => this.admitted.add(spec));
        const run = () => this.tick().catch(e => this.servex.say?.(`heartbeat: ${e.message || e}`));
        this.timer = setInterval(run, Math.min(60000, this.silent_ms / 3));
        this.timer.unref();
        setTimeout(run, 3000).unref();   // the boot sweep: a task whose agent died in a restart is picked up at once
        return this;
    }

    stop(){ clearInterval(this.timer); }

    /* Who called stop_agent — the MCP door knows (`ctx.caller`), the tool does not
     * pass it on. Wrapped at the first tick, once Servex has registered its tools. */
    wrap_stop(){
        const h = this.servex.mcp?.handlers, tool = h?.get("stop_agent");
        if (!tool || tool.heartbeat) return;
        const wrapped = (args = {}, ctx = {}) => {
            this.stopped_by.set(args.id, { by: ctx.caller ?? args.from ?? "unknown", at: stamp() });
            return tool(args, ctx);
        };
        wrapped.heartbeat = true;
        h.set("stop_agent", wrapped);
    }

    /* ── signs of life ─────────────────────────────────────────────── */

    saw(event, agent){
        const s = this.seen.get(agent.id) ?? {}, now = Date.now();
        s.at = now;
        if (OUTPUT.has(event.type)) s.out_at = now;   // the agent's OWN output; `at` also moves on a message sent to it (agent_msg)
        if (event.type === "tool" && !event.nested) s.tool_at = now;
        else if (!event.nested && event.type !== "delta") s.tool_at = null;
        this.seen.set(agent.id, s);
        if (agent.state !== "stopped") this.stopped_by.delete(agent.id);
        for (const [file, w] of this.watch){
            if (w.owner !== agent.id) continue;
            if (event.type === "result" && !event.stopped && w.check_at){   // it answered: that goes on the card, nothing else
                w.check_at = null; w.answered = (w.answered ?? 0) + 1;
                const text = (agent.last_text ?? event.text ?? "").slice(0, 600);
                this.log(file, "answered", text.slice(0, 200));
                if (w.card) this.post(w.card, `${agent.id}: ${text}`);
            } else if (event.type === "transcript" && !w.check_at) w.answered = 0;   // working on its own again
        }
    }

    /* The task budgets (Budget.js): swept every tick; the spawn gate asks budgets().refuse(spec). */
    budgets(){ return this.budget ??= new Budget({ heartbeat: this }); }

    /* ── the sweep ─────────────────────────────────────────────────── */

    async tick(){
        if (this.busy) return;
        this.busy = true;
        try {
            const now = Date.now();
            this.wrap_stop();
            const files = this.files();
            /* A task this tick no longer finds (landed, or too old for the task loop) leaves the list. */
            for (const file of [...this.watch.keys()]) if (!files.includes(file)) this.watch.delete(file);
            for (const file of files){
                const t = this.read(file);
                if (!t || t.done){ this.watch.delete(file); if (t?.done) await this.skipped(file, t); continue; }
                const w = this.watch.get(file) ?? {};
                this.watch.set(file, Object.assign(w, { owner: t.owner, card: t.card }));
                if (t.escalated || t.held || this.queued_revive(file)) continue;
                const live = this.agents.live.get(t.owner), alive = live && live.state !== "stopped";
                const s = this.seen.get(t.owner), last = s?.at ?? (alive ? this.booted : t.mtime);
                if (w.check_at){
                    /* WORKING IS AN ANSWER (2026-12-01): only a turn's end ("result") counted as answering the check, so an agent mid-way
                     * through a long turn (tools running, log lines written) was triaged and "revived" with more messages, then escalated
                     * (minion-polish-web 11-30 23:55, mastermind-recipes-p1 12-01 06:32: 4 revives, 2 escalations, both still working). */
                    if (alive && (s?.out_at ?? 0) > w.check_at){
                        w.check_at = null;
                        if (w.told !== "busy"){ w.told = "busy"; await this.log(file, "busy", `${t.owner} kept working after the status check; no revive`); }
                        continue;
                    }
                    if (now - w.check_at >= this.silent_ms) await this.triage(file, t, w, "it did not answer the status check");
                    continue;
                }
                if (now - last < this.silent_ms * 2 ** Math.min(w.answered ?? 0, 4)) continue;
                if (this.children(t.owner).length) continue;   // waiting on its own children; their results wake it
                /* The log SAYS complete or closed but Landed.of_file counts it as not landed (the branch is not on compliance/dev, or a pool
                 * slot it used went to another agent whose commits make the recorded branch look unmerged): the agent has nothing in flight
                 * and Agent.landing_check already nags the merge, so neither a status check NOR a revive can help; each is a paid turn that
                 * only answers "done" (mastermind-build-integration 2026-10-28; mastermind-ods-pages and -design-site 2026-11-30). This sits
                 * BEFORE the not-running triage, which used to queue a revive for exactly these tasks. */
                if (t.logged){ if (w.told !== "logged"){ w.told = "logged"; await this.log(file, "refused", `status check not sent to ${t.owner}: its log says complete; only the merge is open`); } continue; }
                if (!alive){ await this.triage(file, t, w, live?.last_error ? `its session failed: ${live.last_error}` : "its agent is not running"); continue; }
                if (s?.tool_at){   // never interrupt a tool: note it, and escalate only a tool stuck 3x the silence
                    const min = Math.round((now - s.tool_at) / 60000);
                    if (now - s.tool_at >= 3 * this.silent_ms) await this.escalate(file, t, `${t.owner} has been inside one tool call for ${min} min`);
                    else if (w.told !== "tool"){ w.told = "tool"; await this.log(file, "mid-tool", `${t.owner} is mid-tool; left alone`); }
                    continue;
                }
                const no = live.watchdog_refusal?.(FROM);   // landed, or a wake it cannot afford: Agent.watchdog_refusal
                if (no){ if (w.told !== "refused-" + no.why){ w.told = "refused-" + no.why; await this.log(file, "refused", `status check not sent to ${t.owner}: ${no.text}`); } continue; }
                try { this.agents.send(t.owner, CHECK, { from: FROM }); w.check_at = now; await this.log(file, "check", `status check sent to ${t.owner}`); }
                catch (e){ await this.triage(file, t, w, `the status check could not be sent: ${e.message || e}`); }
            }
            await this.gate_sweep(now);
            this.prune_queue();
            await this.drain(now);
            if (!process.env.SERVEX_NO_BUDGET) await this.budgets().sweep().catch(e => this.servex.say?.(`budget: ${e.message || e}`));
        } finally { this.busy = false; }
    }

    /* A landed task's owner is never asked anything: one `heartbeat: skipped, landed` line the first time, then silence. */
    async skipped(file, t){
        if (t.skipped) return;
        const live = this.agents.live.get(t.owner);
        if (!live || live.state === "stopped") return;   // nothing running to have woken; no line needed
        await this.log(file, "skipped", "heartbeat: skipped, landed");
    }

    files(){
        const out = new Set(this.servex.task_loop?.find_task_files() ?? []);
        /* A RESUMED agent has no `task` spec: its task dir is on its registry row (kept for the same
         * session), so a resumed task mastermind's own task is watched and budgeted too (cards-and-logs, 09-30). */
        let rows = {}; try { rows = this.agents.reg?.().read() ?? {}; } catch {}
        for (const a of this.agents.live.values()){
            const dir = a.task?.dir ?? (a.state !== "stopped" ? rows[a.id]?.task_dir : null);
            if (dir) out.add((SessionRecord.log_file(dir) ?? path.join(dir, "task.jsonl")));
        }
        /* ONE ROW PER TASK: the task loop gives absolute paths, an agent's task.dir is often
         * repo-relative, so the same file came in twice (mastermind-servex-9, 2026-09-30). */
        const one = new Map();
        for (const f of out){ const abs = path.resolve(f); const key = abs.toLowerCase(); if (!one.has(key) && fs.existsSync(abs)) one.set(key, abs); }
        return [...one.values()];
    }

    /* Line 1 names the owner and the opt-in; every assign merged says landed,
     * closed or paused; this loop's own `heartbeat` lines count its revives. */
    read(file){
        let text, first, state = {}, revives = [], escalated = false, skipped = false;
        try { text = fs.readFileSync(file, "utf8"); } catch { return null; }
        for (const raw of text.split("\n")){
            let o; try { o = raw.trim() && JSON.parse(raw); } catch {}
            if (!o) continue;
            if (o.assign){ first ??= o.assign; Object.assign(state, o.assign); }
            if (o.log?.heartbeat === "revive") revives.push(Date.parse(o.log.at));
            if (o.log?.heartbeat === "escalated") escalated = true;
            if (o.log?.heartbeat === "skipped") skipped = true;
        }
        if (!this.opted_in(first)) return null;
        /* The LATEST assign's agent owns it (a fresh session that took the task over writes its own
         * assign line), then that id's resumed successor, if any (Agents.successor, 2026-09-30). */
        const named = state.agent ?? first.agent ?? this.agents.registry_list().find(r => r.session_id && r.session_id === (state.session_id ?? first.session_id))?.id;
        const owner = named && (this.agents.successor?.(named) ?? named);
        if (!owner) return null;
        // the OWNER's session: its registry row first, so a revive never resumes line 1's old session under a new id
        const session_id = this.agents.reg?.().read()?.[owner]?.session_id ?? state.session_id ?? first.session_id;
        const logged = Landed.done(Landed.state(file));
        const done = Landed.of_file(file);   // the one rule: Task.replay says complete or stopped
        /* WAITING OR PAUSED IS NOT SILENT (2026-10-23): a task waiting on the owner's look (a {"wait":{"on":"owner"}} line) or paused
         * gets no status checks; minion-queue was pinged every ~7 min after its show: line, each one a paid turn. */
        const replayed = Landed.state(file), held = replayed === "waiting" || replayed === "paused";
        return { owner, session_id, card: state.card, paused: !!state.paused, held, done, logged, skipped, escalated, revives,
            mtime: fs.statSync(file).mtimeMs, slug: this.servex.task_loop?.slug(file) ?? path.basename(path.dirname(file)) };
    }

    /* The task dir whose log names this agent (any assign's `agent`, or line 1's
     * session id), among today's and yesterday's tasks. Only the revive guard
     * calls it, and only for a stopped agent about to be reopened. */
    find_task_dir(row){
        for (const file of this.servex.task_loop?.find_task_files() ?? []){
            let text; try { text = fs.readFileSync(file, "utf8"); } catch { continue; }
            if (text.includes(`"agent":"${row.id}"`) || (row.session_id && text.includes(`"session_id":"${row.session_id}"`))) return path.dirname(file);
        }
        return null;
    }

    children(id){
        const up = p => p && (this.agents.successor?.(p) ?? p);   // a child spawned before a resume names the old id
        /* a DORMANT child has finished and reported: it is not something the parent waits on */
        return [...[...this.agents.live.values()].filter(a => up(a.parent) === id && a.state !== "stopped" && a.state !== "dormant"),
            ...(this.servex.queue ?? []).filter(e => up(e.spec.parent) === id)];
    }

    /* ── triage: find why, fix it, escalate only when the fix fails ─── */

    async triage(file, t, w, why){
        w.check_at = null;
        if (t.logged || t.done) return;   // finished: there is nothing to revive it for
        const held = (this.servex.queue ?? []).find(e => e.spec.id === t.owner);
        const once = async (kind, msg) => { if (w.told === kind) return; w.told = kind; await this.log(file, kind, msg); await this.post(t.card, msg, false, path.dirname(file)); };
        if (held) return once("queued", `${t.owner} ${why}: it is queued at the spawn gate (${held.reason}).`);
        if (t.paused) return once("paused", `${t.owner} ${why}, but the task is paused; not revived.`);
        const by = this.stopped_by.get(t.owner);
        if (by) return once("deliberate", `${t.owner} ${why}: it was stopped on purpose by ${by.by} at ${by.at}; not revived.`);
        const row = this.agents.reg().read()[t.owner], no = row && this.agents.blocked?.({ task_dir: path.dirname(file), ...row });
        if (no) return once(no.why === "cwd-gone" ? "orphaned" : "deliberate", `${t.owner} ${why}: ${no.text}; not revived.`);
        const hour = t.revives.filter(x => Date.now() - x < 3600000).length, day = t.revives.filter(x => Date.now() - x < 86400000).length;
        if (hour >= 2 || day >= 5) return this.escalate(file, t, `${t.owner} ${why}, and was already revived ${hour} times this hour (${day} today)`);
        this.enqueue({ file, owner: t.owner, session_id: t.session_id, why });
        await this.log(file, "revive-queued", `${t.owner} ${why}; a revive is queued`);
    }

    /* The revive queue is a file, drained one every `revive_gap_ms`, and only
     * while the spawn gate would admit — a revive counts toward the cap. */
    jobs(){ try { return JSON.parse(fs.readFileSync(this.queue_file, "utf8")); } catch { return []; } }
    save(jobs){ fs.writeFileSync(this.queue_file, JSON.stringify(jobs, null, 1)); }
    enqueue(job){ const jobs = this.jobs(); if (!jobs.some(j => j.file === job.file)) this.save([...jobs, { ...job, at: stamp() }]); }
    queued_revive(file){ return this.jobs().some(j => j.file === file); }

    /* A revive queued before its task closed is dropped as soon as the next tick sees the close, not at its turn in the queue. */
    prune_queue(){
        const jobs = this.jobs(), keep = jobs.filter(j => { const t = this.read(j.file); return t && !t.done && !t.logged; });
        if (keep.length !== jobs.length) this.save(keep);
        return jobs.length - keep.length;
    }

    async drain(now){
        const jobs = this.jobs();
        if (!jobs.length || now - this.last_revive < this.revive_gap_ms) return;
        if (this.servex.admit?.({ role: "task-mastermind" })) return;   // the gate says wait; the file keeps it
        const job = jobs.shift();
        this.save(jobs);
        this.last_revive = now;
        const t = this.read(job.file), w = this.watch.get(job.file);
        if (!t || t.done || t.logged || !w) return;   // finished since it was queued (a close line, merged or not): the revive is dropped, never sent
        const dir = path.dirname(job.file), unread = this.inbox(dir);
        const text = `Servex heartbeat: your task ${t.slug} is still open and ${job.why}. ${CHECK}`
            + (unread ? `\n\nWhile you were away, your children reported (from ${path.join(dir, "inbox.jsonl")}):\n${unread}` : "");
        const known = this.agents.live.get(t.owner), no = known?.watchdog_refusal?.(FROM);
        if (no) return this.escalate(job.file, t, `${t.owner} ${job.why}, but a revive is refused: ${no.text}`);
        try {
            // a registry row is woken by send(); a task whose agent left no row is resumed from line 1's session id
            if (this.agents.live.has(t.owner) || this.agents.reg().read()[t.owner]) this.agents.send(t.owner, text, { from: FROM });
            else this.agents.reopen({ id: t.owner, session_id: t.session_id }).send(text, { from: FROM });
            w.check_at = Date.now(); w.told = null;
            await this.log(job.file, "revive", `revived ${t.owner} from session ${t.session_id}${unread ? ", with its unread inbox" : ""}`);
            await this.post(t.card, `${t.owner} ${job.why}; Servex revived it and asked where it is at.`, false, dir);
        } catch (e){ await this.escalate(job.file, t, `${t.owner} ${job.why}, and the revive failed: ${e.message || e}`); }
    }

    /* Unread lines of a task's inbox.jsonl (Agents.wake_parent writes them), then marked read. */
    inbox(dir){
        const file = path.join(dir, "inbox.jsonl");
        const r = read_inbox(file); if (!r) return "";
        const { lines, unread } = r;
        if (!unread.length) return "";
        fs.appendFileSync(file, JSON.stringify({ read_upto: lines.length, at: stamp(), by: FROM }) + "\n");
        return unread.map(l => `- ${l.from} (${l.kind}, ${l.at}): ${String(l.text).slice(0, 300)}`).join("\n");
    }

    /* The same door TaskLoop.escalate() uses: card_ask when registered, else a card message. */
    async escalate(file, t, why){
        await this.log(file, "escalated", why);
        await this.post(t.card, `${why.replace(/\.+$/, "")}. Servex could not fix it; please look.`, true, path.dirname(file));
    }

    /* NEVER-LOSE-A-WAKE, item 4 (2026-10-01): an escalation with no card to post to used to just
     * stop — `if (t.card) await this.post(...)` skipped the whole thing when a task's line 1
     * never named one, so the owner heard nothing at all; and `card_ask`/`card_reply` answer a
     * card that cannot be found with a plain `{ok:false, why}` rather than throwing, which the
     * old try/catch here could never have caught anyway. Either way — no card named, or the
     * named one answers "no card" — the note now falls back to the owner's Inbox instead of
     * vanishing: `servex.inbox.drop()` (Servex/agents/inbox.js) walks up to the nearest real
     * page when the task's own folder is not one itself, so it always lands somewhere the AI
     * board already shows. `task_dir` is the task's own folder, repo-relative or absolute — the
     * one piece every caller above already has and the inbox needs when there is no card. */
    async post(card, text, ask, task_dir){
        if (!card) return this.to_inbox(task_dir, text);
        /* a task log may name its card by TITLE: resolve it through the cards index (id/slug, else exact title);
         * no match = one line naming the task, no post, and no log name built from the title. */
        const cards = this.servex.cards;
        if (cards?.by_name){
            let found = null; try { found = await cards.by_name(card); } catch {}
            if (!found && !/^[A-Za-z0-9._-]+(\/[A-Za-z0-9._-]+)*$/.test(String(card))){
                this.servex.say?.(`heartbeat: task ${task_dir ? path.basename(task_dir) : "?"} names card "${card}", which is no card id and matches no card title; nothing posted`, { event: "heartbeat-nocard" });
                return null;
            }
            if (found) card = found;
        }
        const h = this.servex.mcp?.handlers, a = ask && h?.get("card_ask"), ctx = { caller: FROM };
        let out;
        try {
            out = a ? await a({ card, question: text, options: ["look into it", "close it"] }, ctx)
                : h?.get("card_reply") ? await h.get("card_reply")({ card, text }, ctx)
                : await this.servex.assistant?.card_reply({ card, from: FROM, text });
        } catch (e){ return this.to_inbox(task_dir, text, e.message || String(e)); }
        let parsed; try { parsed = typeof out === "string" ? JSON.parse(out) : out; } catch {}
        if (parsed && parsed.ok === false) return this.to_inbox(task_dir, text, parsed.why);
        return out;
    }

    /* The fallback itself, one line logged either way (found or not) so a missing Inbox is never
     * silent either. */
    to_inbox(task_dir, text, why){
        if (!task_dir) { this.servex.say?.(`heartbeat: nothing to post to${why ? ` (${why})` : ""} and no task dir to fall back on: "${text}"`); return null; }
        try {
            const out = this.servex.inbox?.drop({ path: task_dir, text, from: FROM });
            this.servex.say?.(`heartbeat: no card to post to${why ? ` (${why})` : ""} — left a note on ${out?.file ?? task_dir}`, { event: "heartbeat-inbox" });
            return out;
        } catch (e){ this.servex.say?.(`heartbeat: could not reach the inbox either, for ${task_dir}: ${e.message || e}`); return null; }
    }

    log(file, kind, msg){
        return this.servex.task_loop.write_line(file, { log: { at: stamp(), heartbeat: kind, msg } });
    }

    /* ── a minion stuck at the spawn gate: its parent hears, once ───── */

    async gate_sweep(now){
        const q = this.servex.queue ?? [];
        for (const e of q) if (!this.gate.has(e.spec)) this.gate.set(e.spec, { at: Date.parse(e.at) || now });
        for (const [spec, g] of this.gate){
            const entry = q.find(e => e.spec === spec);
            if (entry) g.reason = entry.reason;
            if (!entry && (this.admitted.has(spec) || g.told || !spec.parent)){ this.gate.delete(spec); continue; }
            if (g.told || !spec.parent || (entry && now - g.at < this.gate_alert_ms)) continue;
            g.told = true;
            const who = spec.id ?? spec.name ?? spec.role ?? "a minion", min = Math.round((now - g.at) / 6000) / 10;
            const text = entry ? `${who} has been waiting ${min} min at the spawn gate and has not started: ${g.reason}.`
                : `${who} was dropped from the spawn queue without ever starting, after ${min} min: ${g.reason}.`;
            try { this.agents.send(spec.parent, text, { from: FROM }); this.servex.say?.(`heartbeat: told ${spec.parent}: ${text}`); }
            catch (e){ this.servex.say?.(`heartbeat: could not tell ${spec.parent} about ${who}: ${e.message || e}`); }
        }
        this.gate_alarm(q, now);
    }

    /* The owner hears about every spawn held past gate_alert_ms, with its reason; the alarm ends when nothing is held that long. */
    gate_alarm(q = this.servex.queue ?? [], now = Date.now()){
        const alarm = this.servex.alarm;
        if (!alarm) return false;
        const held = q.filter(e => now - (Date.parse(e.at) || now) >= this.gate_alert_ms);
        if (!held.length){ alarm.clear("gate"); return false; }
        const row = e => `${e.spec?.id ?? e.spec?.name ?? "?"}${e.spec?.parent ? ` (for ${e.spec.parent})` : ""}, ${Math.max(1, Math.round((now - Date.parse(e.at)) / 60000))} min: ${e.reason}`;
        return alarm.raise("gate", {
            title: `${held.length} agent${held.length === 1 ? " is" : "s are"} queued, not running`,
            text: `Held at the spawn gate for over a minute: ${held.slice(0, 5).map(row).join("; ")}${held.length > 5 ? `; and ${held.length - 5} more` : ""}. They start by themselves once the reason clears.`,
            kind: "risk", links: ["/Servex/doc/processes.md"]
        }, now);
    }

    status(){
        const now = Date.now(), c = this.agents.counts?.();
        return {
            /* the working cap (Agents.working): "working 3/5", plus how many sleep without a process */
            working: c ? `working ${c.working}/${c.cap}` : null, idle: c?.idle ?? null, dormant: c?.dormant ?? null,
            silent_min: this.silent_ms / 60000,
            /* Only tasks whose owner is running or dormant, or has a check or revive pending: a
             * stopped owner's old task is not news (30 of 58 rows were, 2026-09-30). */
            tasks: [...this.watch].filter(([file, w]) => (a => a && a.state !== "stopped")(this.agents.live.get(w.owner)) || w.check_at || this.queued_revive(file))
                .map(([file, w]) => ({ task: this.servex.task_loop?.slug(file), owner: w.owner,
                state: this.agents.live.get(w.owner)?.state ?? "not running",
                silent_s: this.seen.get(w.owner) ? Math.round((now - this.seen.get(w.owner).at) / 1000) : null,
                mid_tool: !!this.seen.get(w.owner)?.tool_at, check_pending: !!w.check_at, answered: w.answered ?? 0 })),
            gate: [...this.gate].map(([spec, g]) => ({ who: spec.id ?? spec.name ?? spec.role, parent: spec.parent ?? null,
                waited_s: Math.round((now - g.at) / 1000), told: !!g.told })),
            revives_queued: this.jobs().length
        };
    }
}
