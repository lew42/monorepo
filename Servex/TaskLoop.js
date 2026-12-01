import fs from "fs";
import SessionRecord from "../Server/SessionRecord.mjs";
import path from "path";
import { spawn, execFile } from "child_process";
import { stamp } from "./home.js";
import { CHECK, read_inbox } from "./Heartbeat.js";
import Steps from "../Server/Steps.mjs";
import TaskDirs from "../Server/TaskDirs.mjs";
import Task from "../public/framework/core/Task/Task.js";
import OpenItems from "./OpenItems.js";
import LineKey from "../public/framework/core/Item/LineKey.js";
import Dropped from "./Dropped.js";

/* THE TASK LOOP — nobody should have to remember to land a task.
 *
 * Design: public/framework/ai/sessions/2026/09/28/cards/skills-as-a-workflow-tasks-chased-by-nod/design.md
 * Interfaces shared with waiting-on-you and recursive-pairs:
 *   public/framework/ai/sessions/2026/09/28/task-loop/task-loop/interfaces.md
 *
 * Every `every` minutes: walk today's and yesterday's task dirs; for every OPEN
 * task (no `landed_at` with a non-empty `outcome`, and no `closed_by`) — quiet
 * `quiet` minutes, or its owning agent stopped or gone — wake that agent once
 * with the heartbeat's neutral status check (never "land it": the owner,
 * 2026-09-29 — a check must not steer the work), again `gap` minutes later if still open, then
 * escalate: `card_ask` (or, until that tool exists, a plain card message)
 * asking the owner to close it or keep chasing. Escalated = never chased again.
 * Only a landing or `close_task` removes a task from this loop.
 *
 * Shape copied from Monitor.js: a class, `start()`, an unref'd interval, a tick
 * that never throws out of itself. `root` is Servex's own repo root (its REPO),
 * so a worktree's Servex chases the worktree's own tasks. */
export default class TaskLoop {

    constructor(...args){ Object.assign(this, ...args); this.initialize(); }

    initialize(){
        this.every_min ??= Number(process.env.SERVEX_TASKLOOP_EVERY_MIN) || 5;
        this.quiet_min ??= Number(process.env.SERVEX_TASKLOOP_QUIET_MIN) || 5;     // a started task with no new line this long gets a status ask (and again this often)
        this.asks_before_flag ??= 3;                                                // asks in a row with no new line, then one red flag
        this.reflag_min ??= 60;                                                     // and one more flag this often while it stays silent
        this.clock ??= () => Date.now();                                            // a test passes a fake one
        this.max_escalations ??= 5;
        this.followup_min ??= Number(process.env.SERVEX_TASKLOOP_FOLLOWUP_MIN) || 120;   // a task waiting on the owner: first reminder after this
        this.inbox_days ??= 30;                                                           // task dirs this recent have their inbox.jsonl read
        this.inbox_stale_days ??= 7;                                                      // an unread line older than this is marked read, never delivered
        this.remind_max ??= 3;                                                            // reminders to a non-owner, then one flag
        this.followup_again_min ??= 24 * 60;                                              // then one more this often
        this.root ??= process.cwd();
        this.queues = new Map();      // task.jsonl path -> write chain, one writer per file
        this.totals = { chased: 0, escalated: 0, nudged: 0 };
        this.status_now = { open: 0, quiet: 0, chased: 0, escalated: 0, nudged: 0, last_tick: null };
        this.first_run = false;
    }

    start(){
        this.timer = setInterval(() => this.tick().catch(e =>
            this.servex?.log?.append("servex", { type: "task-loop-error", error: String(e?.message || e) }).catch(() => {})), this.every_min * 60000);
        this.timer.unref();
        // /framework/ai/tasks/ tails index.jsonl: its writer is a child of Servex (a snapshot blocks ~100 ms), so it restarts with Servex; the newest watcher wins its lock
        this.watch_state();
        return this;
    }

    /* A child spawned once and never checked is a view nobody refreshes (2026-10-20: the watcher died at a restart and the
     * Inbox sat 30 min stale). So it is respawned when it exits, at most once a minute; stop() ends that. */
    watch_state(){
        const watcher = path.join(this.root, "Server", "AIIndex.mjs");
        if (this.stopping || process.env.SERVEX_NO_TASKSTATE || !fs.existsSync(watcher)) return;
        this.state_started = Date.now();
        try {
            this.state_watch = spawn(process.execPath, [watcher, "--watch"], { stdio: "ignore", windowsHide: true });
            this.state_watch.on("error", () => {});
            this.state_watch.on("exit", code => {
                if (this.stopping) return;
                this.servex?.log?.append("servex", { type: "taskstate-exit", code, respawn: true }).catch(() => {});
                const wait = Math.max(0, 60000 - (Date.now() - this.state_started));
                (this.state_timer = setTimeout(() => this.watch_state(), wait)).unref?.();
            });
        } catch {}
    }

    stop(){ this.stopping = true; clearInterval(this.timer); clearTimeout(this.state_timer); try { this.state_watch?.kill(); } catch {} }
    status(){ return { ...this.status_now, dropped: this.dropped_now?.dropped ?? null }; }

    /* ── one tick ─────────────────────────────────────────────────────── */

    async tick(){
        if (this.busy) return;
        this.busy = true;
        try {
            // worktree-down, 2026-09-29: a landed+merged task's dev server goes down (Server/worktree-sweep.mjs), hidden child so it never blocks this tick.
            try { spawn(process.execPath, [path.join(this.root, "Server", "worktree-sweep.mjs")], { detached: true, stdio: "ignore", windowsHide: true }).unref(); } catch {}
            this.follow_up_daily();
            this.twins_daily();
            this.truth_daily();
            this.handover_daily();
            this.undone_asks_daily();
            await this.read_inboxes(this.servex.agents.registry_list(), this.clock()).catch(e => this.servex.say?.(`task-loop: inbox sweep failed: ${e.message || e}`));
            await this.servex.process_runner?.tick().catch(() => {});   // every process moves on, or resumes after a restart (ProcessRunner)
            await this.servex.respawn?.tick().catch(() => {});   // a standing agent a day old and not busy gets a fresh session (agents/Respawn.js)
            await this.servex.prompt_tasks?.sweep().catch(() => {});   // an approved prompt task that names a module moves home (agents/PromptTasks.js)
            const now = this.clock(), registry = this.servex.agents.registry_list();
            // completion, 2026-10-25: every open task whose owner is not working gets ONE line in its parent's log and a row on the queue page's "Dropped" list (Dropped.js, no AI)
            this.dropped ??= new Dropped({ root: this.root, clock: this.clock, write: (f, o) => this.write_line(f, o) });
            this.dropped_now = await this.dropped.tick(registry, now).catch(e => { this.servex.say?.(`task-loop: dropped scan failed: ${e.message || e}`); return this.dropped_now; });
            let open = 0, quiet = 0, escalations = 0;

            for (const file of this.find_task_files()){
                const info = this.read_task(file);
                if (!info) continue;
                if (info.queued && !info.spawned) await this.launch(file).catch(() => {});   // the retry for a task the slot check held back (templates.md)
                // task-replay, 2026-10-16: the state comes from Task.replay. Only `running` is chased; waiting-on-owner gets reminders; the rest are left alone.
                if (info.task_state === "waiting"){
                    if (info.waiting_on === "owner" && this.servex.heartbeat?.opted_in(info.state)) await this.follow_up(file, info, registry, now);
                    else if (info.waiting_on && info.waiting_on !== "owner") await this.remind_other(file, info, registry, now);
                    continue;
                }
                if (info.task_state !== "running") continue;
                open++;

                // step-runner, 2026-10-12: a step past 2x its estimate gets ONE nudge, independent of the status ask below.
                await this.nudge_step(file, info.state, registry, now);
                // the quiet clock starts at the file's last write, or, when the last line is our own ask/flag, at that line
                const ref = info.last_line_ours ? Math.max(info.last_ask_at, info.last_flag_at) : fs.statSync(file).mtimeMs;
                if (now - ref >= this.quiet_min * 60000) quiet++;
                if (await this.chase(file, info, registry, now, ref, escalations < this.max_escalations)) escalations++;
            }

            this.status_now = { open, quiet, chased: this.totals.chased, escalated: this.totals.escalated, nudged: this.totals.nudged, last_tick: stamp() };
            if (!this.first_run){
                this.first_run = true;
                this.servex.say(`task-loop: first run, ${open} open tasks today (${quiet} quiet)`);
            }
        } finally { this.busy = false; }
    }

    /* follow-up-daily, 2026-10-13: once per local day, run Server/StaleClose.mjs --apply, then Server/FollowUp.mjs --write (what fell through the cracks) and post ONE owner_note row for the day.
     * "Done today" = follow-up.md's mtime is today, so a restart never repeats it. LogSweeper (ALLOW) commits the two files. Doc: Servex/doc/task-loop.md */
    follow_up_daily(){
        const file = path.join(this.root, "public", "framework", "ai", "doc", "follow-up.md");
        let m = 0; try { m = fs.statSync(file).mtimeMs; } catch {}
        const day = this.date_id(new Date());
        if (this.date_id(new Date(m)) === day || this.follow_up_busy) return;
        this.follow_up_busy = true;
        const run = (script, args, done) => execFile(process.execPath, [path.join(this.root, "Server", script), ...args], { cwd: this.root, windowsHide: true, timeout: 120000 }, done);
        // the step before it, 2026-10-18: StaleClose --apply stops the stale tasks silent over StaleClose.HOURS, so the follow-up does not list them (Server/doc/stale-close.md)
        // and the links backfill (review fix 1): every task / child-session folder gets its reference on its parent log, so no hand step (Server/SessionRecord.mjs apply_links)
        try { const n = new SessionRecord({ root: this.root }).apply_links().applied; if (n) console.log(`[task-loop] session links backfilled: ${n}`); } catch (e){ console.warn("[task-loop] session links backfill failed:", e); }
        run("StaleClose.mjs", ["--apply"], () => run("FollowUp.mjs", ["--write"], (err, out) => {
            this.follow_up_busy = false;
            if (err) return this.servex?.log?.append("servex", { type: "task-loop-error", error: "follow-up: " + String(err.message || err) }).catch(() => {});
            const c = (out.match(/\{[\s\S]*?\}/) || [""])[0]; let n = {}; try { n = JSON.parse(c.replace(/'/g, "").replace(/([\w-]+):/g, '"$1":')); } catch {}
            const flagged = ["unmerged", "merged-not-landed", "quiet", "no-outcome", "asks"].reduce((t, k) => t + (n[k] || 0), 0);
            this.servex?.cards?.owner_note?.({ title: `Follow-up ${day}: ${flagged} flagged`, text: `${flagged} rows fell through today (${n.healthy ?? "?"} healthy)${n.unworked ? `; ${n.unworked} open tasks untouched over 7 days` : ""}: see the list`, kind: "risk", links: ["/framework/ai/doc/follow-up.md"], by: "task-loop" })?.catch?.(() => {});
        }));
    }

    /* twins-daily, 2026-11-01 (session-twins-fix): once per local day, the twin check (node Server/SessionConsolidate.mjs --check --write --json):
     * does any session have two folders? It keeps the list in ai/sessions/session-twins.json (gitignored) and says how many ids are new since
     * the last run; a new one is a writer that went around the one finder (core/Session/SessionFolders.mjs), so it posts ONE owner_note risk.
     * The first run (no list yet) counts none as new and posts one "twin check started" note with the count instead.
     * "Done today" = the file's mtime is today, so a restart never repeats it. Doc: public/framework/ai/sessions/doc/one-folder.md */
    twins_daily(){
        const file = path.join(this.root, "public", "framework", "ai", "sessions", "session-twins.json");
        let m = 0; try { m = fs.statSync(file).mtimeMs; } catch {}
        if (this.date_id(new Date(m)) === this.date_id(new Date()) || this.twins_busy) return;
        this.twins_busy = true;
        execFile(process.execPath, [path.join(this.root, "Server", "SessionConsolidate.mjs"), "--check", "--write", "--json"], { cwd: this.root, windowsHide: true, timeout: 120000 }, (err, out) => {
            this.twins_busy = false;
            let r = null; try { r = JSON.parse(String(out).trim().split("\n").pop()); } catch {}
            if (!r) return this.servex?.log?.append("servex", { type: "task-loop-error", error: "twins: " + String(err?.message || err || "no answer") }).catch(() => {});
            if (r.first && r.count) this.servex?.cards?.owner_note?.({ title: `Twin check started: ${r.count} sessions have two folders`, text: `The daily check found ${r.count} sessions held by more than one folder, left from before the one finder (2026-11-01). From tomorrow it reports only new ones. Fold these: node Server/SessionConsolidate.mjs --all --apply --manifest <file>.`, kind: "risk", links: ["/framework/ai/sessions/doc/one-folder.md"], by: "task-loop" })?.catch?.(() => {});
            // Loud every day while ANY twin or flat folder exists, not only new ones: 1,410 old twins sat silent for a week (2026-11-06).
            else if (r.count || r.flat?.length) this.servex?.cards?.owner_note?.({ title: r.flat?.length ? `${r.flat.length} flat session folder(s) in sessions/` : `${r.count} sessions still have two folders`, text: `${r.flat?.length ? "Flat (a writer went around SessionFolders): " + r.flat.join(", ") + ". " : ""}${r.count} sessions are held by more than one folder${r.new ? `, ${r.new} new since the last check (e.g. ${r.examples[0]?.others?.[0] ?? "?"})` : ""}. Fold them: node Server/SessionConsolidate.mjs --all --apply --manifest <file>.`, kind: "risk", links: ["/framework/ai/sessions/doc/one-folder.md"], by: "task-loop" })?.catch?.(() => {});
        });
    }

    /* truth-daily, 2026-11-07: once per local day, node Server/Truth.mjs --write appends one line of truth numbers (sessions with tasks, unproven done tasks, twins...) to public/live/truth/truth.jsonl, drawn at /live/truth/.
     * "Done today" = the last line's `at` is today (local), so a restart never repeats it. Doc: public/live/truth/readme.md */
    truth_daily(){
        const file = path.join(this.root, "public", "live", "truth", "truth.jsonl");
        if (!fs.existsSync(path.dirname(file))) return; // a test root (TaskLoop-steps.test) has no truth page: never spawn there, or the child holds its temp dir open (EPERM on rm)
        let at = 0; try { at = Date.parse(JSON.parse(fs.readFileSync(file, "utf8").trim().split("\n").pop()).truth.at); } catch {}
        if (this.date_id(new Date(at)) === this.date_id(new Date()) || this.truth_busy) return;
        this.truth_busy = true;
        execFile(process.execPath, [path.join(this.root, "Server", "Truth.mjs"), "--write"], { cwd: this.root, windowsHide: true, timeout: 300000 }, err => {
            this.truth_busy = false;
            if (err) this.servex?.log?.append("servex", { type: "task-loop-error", error: "truth: " + String(err.message || err) }).catch(() => {});
        });
    }

    /* handover-daily, 2026-10-17: once per UTC day, run Server/HandoverNow.mjs --write so the NOW block at the top of handover.md stays computed.
     * "Done today" = the date in the block's own "computed <date>" stamp (the file is hand-edited too, so its mtime says nothing); a restart never repeats it.
     * LogSweeper (ALLOW) commits handover.md. Doc: Servex/doc/task-loop.md */
    handover_daily(){
        const file = path.join(this.root, "public", "framework", "ai", "handover.md");
        let text = ""; try { text = fs.readFileSync(file, "utf8"); } catch { return; }
        const done = (text.match(/## NOW \(computed (\d{4}-\d{2}-\d{2})/) || [])[1];
        if (done === new Date().toISOString().slice(0, 10) || this.handover_busy) return;
        this.handover_busy = true;
        execFile(process.execPath, [path.join(this.root, "Server", "HandoverNow.mjs"), "--write"], { cwd: this.root, windowsHide: true, timeout: 120000 }, err => {
            this.handover_busy = false;
            if (err) this.servex?.log?.append("servex", { type: "task-loop-error", error: "handover-now: " + String(err.message || err) }).catch(() => {});
        });
    }

    /* undone-asks-daily, 2026-10-17: once per UTC day (the date in undone.json's own generated_at is not today) run Server/UndoneAsks.mjs --json.
     * LogSweeper (ALLOW) commits undone.json. Doc: public/framework/ai/asks/readme.md */
    undone_asks_daily(){
        const file = path.join(this.root, "public", "framework", "ai", "asks", "undone.json");
        let at = ""; try { at = JSON.parse(fs.readFileSync(file, "utf8")).generated_at ?? ""; } catch {}
        if (at.slice(0, 10) === new Date().toISOString().slice(0, 10) || this.undone_busy) return;
        this.undone_busy = true;
        execFile(process.execPath, [path.join(this.root, "Server", "UndoneAsks.mjs"), "--json"], { cwd: this.root, windowsHide: true, timeout: 120000 }, err => {
            this.undone_busy = false;
            if (err) this.servex?.log?.append("servex", { type: "task-loop-error", error: "undone-asks: " + String(err.message || err) }).catch(() => {});
        });
    }

    /* ── finding tasks ────────────────────────────────────────────────── */

    /* The sessions store (ai/sessions/YYYY/MM/DD/..., Server/TaskDirs.mjs) PLUS the old ai/YYYY-MM-DD/ walk, de-duplicated. */
    find_task_files(days = 2){
        const today = new Date(), out = [];
        try { for (const t of TaskDirs.list(days)) out.push((SessionRecord.log_file(t.dir) ?? path.join(t.dir, "task.jsonl"))); } catch {}
        for (const d of [today, new Date(today.getTime() - 86400000)])
            this.walk(path.join(this.root, "public", "framework", "ai", this.date_id(d)), out);
        return [...new Set(out.map(f => path.resolve(f)))];
    }

    walk(dir, out){
        let entries;
        try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
        for (const e of entries){
            if (e.name.startsWith(".") || e.name === "node_modules") continue;
            const p = path.join(dir, e.name);
            if (e.isDirectory()) this.walk(p, out);
            else if (SessionRecord.is_log_entry(dir, e.name)) out.push(p);
        }
    }

    date_id(d){
        const pad = n => String(n).padStart(2, "0");
        return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    }

    /* The file replayed through Task.replay: `task_state` is the Task's state (running = chased as always; a file with no state line
     * maps legacy landed/closed/open, see core/Task/readme.md). `state` is the merged data (latest field wins, `session_id` kept) that
     * the owner and opt-in checks read. Plus what this loop's own `chase` and `follow_up` lines say, read back so a restart loses no count. */
    read_task(file){
        let text;
        try { text = fs.readFileSync(file, "utf8"); } catch { return null; }
        const lines = [], follow_ups = [];
        let spawned = false, queued = false;
        // chase state, all on the log (a restart keeps it): `log.ask:n` and `log.flag:n` are ours; ANY other line resets the count
        let asks = 0, last_ask_at = 0, last_flag_at = 0, flagged = false, last_line_ours = false, blocked = false;
        for (const raw of text.split("\n")){
            if (!raw.trim()) continue;
            let obj; try { obj = LineKey.deep(JSON.parse(raw)); } catch { continue; }   // D13: marks off
            lines.push(obj);
            if (obj.follow_up) follow_ups.push(obj.follow_up);
            if (obj.spawn) spawned = true;
            if (obj.queue) queued = true;
            if (obj.follow_up || obj.log?.nudge !== undefined || obj.log?.heartbeat !== undefined || obj.log?.dropped !== undefined) continue;   // our own, Heartbeat's and Dropped's lines are neither activity nor an ask
            const ours = obj.log && (obj.log.ask !== undefined || obj.log.flag !== undefined);
            last_line_ours = !!ours;
            if (ours){
                const at = Date.parse(obj.log.at) || 0;
                if (obj.log.ask !== undefined){ asks++; last_ask_at = at; }
                else { flagged = true; last_flag_at = at; }
            } else {
                asks = 0; flagged = false; last_ask_at = last_flag_at = 0;
                blocked = this.says_blocked(obj);
            }
        }
        const task = Task.replay(lines), d = task.data;
        // `agent` is a spawn config (an object, templates.md) on a templated task but an agent id (a string) everywhere else: the readers below want the id.
        const cfg = d.agent && typeof d.agent === "object" ? d.agent : null;
        const state = { ...d, ...(cfg ? { agent: undefined } : {}), ...(d.session !== undefined ? { session_id: d.session } : {}) };
        const since = Date.parse(d.waiting_since) || 0;
        const mine = follow_ups.filter(f => (Date.parse(f.at) || 0) >= since);   // a later wait starts a fresh count
        // The task's OWN stored state, not `task.state`: that getter reads a complete task as `running` while any child is open, which would
        // chase a finished agent for a child it cannot close (an open child has its own log file, which this loop chases itself).
        const own = task.get_one("state") ?? "idle", own_state = own === "finished" ? "complete" : own;
        const landed = own_state === "complete", closed = own_state === "stopped";
        return { state, task_state: own_state, waiting_on: d.waiting_on ?? null, waiting_since: d.waiting_since ?? null, waiting_what: d.waiting_what ?? null,
            parent_task: lines.find(l => l.assign)?.assign?.parent_task ?? null,
            agent_cfg: cfg, template: d.template ?? null, first_by: lines[0]?.by ?? null, approved_by: d.approved_by ?? lines.findLast(l => l.approve)?.by ?? null, spawned, queued,
            follow_ups: mine, asks, last_ask_at, last_flag_at, flagged, last_line_ours, blocked, landed, closed };
    }

    /* Line-1 `agent`, else the registry row whose `session_id` matches — the
     * registry mirrors every live agent's fields on every state change, so this
     * is a restart-proof stand-in for "the live agent whose session_id matches". */
    owning_agent_id(state, registry){
        return state.agent || registry.find(r => state.session_id && r.session_id === state.session_id)?.id || null;
    }

    agent_gone(state, registry){
        const id = this.owning_agent_id(state, registry);
        const row = id && registry.find(r => r.id === id);
        return !row || row.state === "stopped" || row.state === "gone";
    }


    /* templates.md, first slice: an APPROVED task whose line 1 carries `agent: {role, model, effort, brief}` starts that agent itself. The
     * item tool calls this right after it writes `approve`; the tick calls it again for a task that has a `queue` line and no `spawn` line.
     * Does nothing unless the task is `running`, has an `agent` config and no `spawn` line, so an old task behaves exactly as before.
     * Every id and time in the `spawn` line is read from node (the spawned agent, the files), never typed. */
    async launch(file){
        file = path.resolve(file);
        if (this.launching?.has(file)) return { ok: false, why: "already launching" };
        (this.launching ??= new Set()).add(file);
        try {
            const info = this.read_task(file);
            if (!info?.agent_cfg || !(info.task_state === "running" || (info.task_state === "idle" && info.approved_by)) || info.spawned) return { ok: false, why: "nothing to launch" };
            const dir = path.dirname(file), cfg = info.agent_cfg, tpl = Task.TEMPLATES[info.template] ?? {};
            // the slot check first, so a queued task does not rerun PastWork on every tick while the machine stays hot
            const hot = this.servex.monitor?.flag?.reason;
            if (hot){
                if (!info.queued) await this.write_line(file, { queue: { at: stamp(), why: hot } });
                return { ok: false, queued: true, why: hot };
            }
            // what already exists on this topic, beside the brief (skipped quietly when the script is absent)
            const past = path.join(this.root, "Server", "PastWork.mjs");
            if (fs.existsSync(past)) await new Promise(done => execFile(process.execPath, [past, "--task", dir], { cwd: this.root, windowsHide: true, timeout: 60000 }, () => done()));
            const registry = this.servex.agents.registry_list();
            const parent = info.first_by && registry.some(r => r.id === info.first_by && r.state !== "stopped" && r.state !== "gone") ? info.first_by : undefined;
            const spec = {
                role: cfg.role ?? "minion",
                model: cfg.model ?? tpl.model, effort: cfg.effort, permission_mode: cfg.permission_mode ?? tpl.permission_mode,
                prompt: cfg.prompt ?? `Your brief is at ${cfg.brief}. Work and land it as the brief says.`,
                task: { dir: this.relative(dir), brief: cfg.brief },
                ...(parent ? { parent } : {}),
            };
            for (const k of Object.keys(spec)) if (spec[k] === undefined) delete spec[k];
            const agent = this.servex.agents.spawn(spec);
            await this.write_line(file, { spawn: { at: stamp(), agent: agent.id, session_id: agent.session_id ?? null, by: "TaskLoop", author: info.first_by, approved_by: info.approved_by } });
            return { ok: true, agent: agent.id };
        } catch (e){
            this.servex.say?.(`task-loop: launch failed for ${this.slug(file)}: ${e.message || e}`);
            return { ok: false, why: String(e.message || e) };
        } finally { this.launching.delete(file); }
    }

    /* ── acting ───────────────────────────────────────────────────────── */

    /* THE CHASE (resolution.md section 8). Every STARTED (running) task, no opt-in. Quiet for `quiet_min` minutes: send its agent ONE status ask
     * (title and path, add a line or complete/stop it); again every `quiet_min` while silent. After `asks_before_flag` asks with no new line,
     * or when its last line says it is blocked: ONE red flag card, then one more per `reflag_min` while it stays silent. The counts are the
     * `log.ask` / `log.flag` lines on the task's own log, so a restart loses nothing; any other new line resets them. `flag_ok` caps flags per tick.
     * Returns true when it flagged. Heartbeat (Heartbeat.js) also asks a quiet agent; this skips an agent Heartbeat has an open check for. */
    async chase(file, info, registry, now, ref, flag_ok = true){
        const quiet = now - ref >= this.quiet_min * 60000;
        const stuck = info.asks >= this.asks_before_flag && quiet;   // the third ask sat unanswered for another quiet period
        if (info.blocked && !info.flagged) return flag_ok && await this.flag(file, info, "its last line says it is blocked", now);
        if (info.flagged){
            if (now - info.last_flag_at >= this.reflag_min * 60000 && quiet) return flag_ok && await this.flag(file, info, `still no new line on its log`, now);
            return false;
        }
        if (stuck) return flag_ok && await this.flag(file, info, `${info.asks} status asks went unanswered`, now);
        if (!quiet) return false;
        const id = this.owning_agent_id(info.state, registry);
        if (id && this.servex.heartbeat?.watch?.get?.(path.resolve(file))?.check_at) return false;   // Heartbeat's own check is already out; it triages the silence
        const mins = Math.round((now - ref) / 60000), slug = this.slug(file);
        const text = `Task ${slug} (${this.relative(path.dirname(file))}${info.state.title ? `, "${info.state.title}"` : ""}): no line on your log for ${mins} min. Add a line with where you are, or complete or stop it.`;
        let woke;
        if (!id) woke = "could not ask: no owning agent found";
        else if (this.servex.agents.stopped_on_purpose?.(id)) woke = `${id} was stopped on purpose; not woken`;
        else try { this.servex.agents.send(id, text, { from: "servex-task-loop" }); woke = `asked ${id}`; }   // send() wakes an agent that is not live, the usual way
        catch (e){ woke = `could not ask: ${e.message || e}`; }
        await this.write_line(file, { log: { at: this.at(now), msg: `task-loop status ask ${info.asks + 1}: ${woke}`, ask: info.asks + 1 } });
        this.totals.chased++;
        return false;
    }

    /* The Step runner's nudge (Server/Steps.mjs): the current step ran past 2x its estimate and the owning agent is live. Once per step. */
    async nudge_step(file, state, registry, now){
        const due = Steps.overdue(Steps.read(file), now);
        if (!due) return;
        const id = this.owning_agent_id(state, registry);
        if (!id || this.agent_gone(state, registry)) return;
        const text = `You were on step ${due.n} (${due.do}, ${due.min} min) since ${this.at(now - due.since_ms)}. Is it done? If you are further along, log {"assign":{"step":<the step you are on>,"at":"NOW"}}; if not, say what is holding it.`;
        try { this.servex.agents.send(id, text, { from: "servex-step-runner" }); } catch { return; }
        await this.write_line(file, { log: { at: stamp(), msg: `step-runner nudge: step ${due.n}`, nudge: due.n } });
        try { await this.servex.log?.append("steps", { type: "nudge", task: this.slug(file), step: due.n, agent: id }); } catch {}
        this.totals.nudged++;
    }

    /* task-replay, 2026-10-16: a task waiting on the OWNER is reminded, never chased. After `followup_min` from waiting_since one
     * reminder, then one every 24 h; each is a `follow_up` line in the file, read back next tick. It goes to the parent task's agent
     * (line 1 `parent_task`, else the owning agent), never revives a stopped one, and also rides the escalation card path. */
    async follow_up(file, info, registry, now){
        const n = info.follow_ups.length, since = Date.parse(info.waiting_since) || now;
        const last = n ? Math.max(...info.follow_ups.map(f => Date.parse(f.at) || 0)) : since;
        if (now - last < (n ? this.followup_again_min : this.followup_min) * 60000) return;
        const to = this.parent_agent(info, registry);
        const text = `Task ${this.slug(file)} is waiting on the owner since ${this.at(since)}: ${info.waiting_what ?? "(no reason given)"}.`;
        if (to && !this.agent_gone({ agent: to }, registry)){
            try { this.servex.agents.send(to, text, { from: "servex-task-loop" }); } catch {}
        }
        await this.post_card(file, info, text);
        await this.write_line(file, { follow_up: { n: n + 1, to: to ?? null, at: stamp() } });
        this.totals.followed = (this.totals.followed ?? 0) + 1;
    }

    /* The agent of the parent task (its task.jsonl, found from root or the sessions store), else this task's owning agent. */
    parent_agent(info, registry){
        return (info.parent_task && this.agent_of_task(info.parent_task, registry)) || this.owning_agent_id(info.state, registry);
    }

    /* The owning agent of the task at path `p` (absolute, or relative to the root, ai/ or ai/sessions/), else null. */
    agent_of_task(p, registry){
        for (const base of [this.root, path.join(this.root, "public", "framework", "ai"), path.join(this.root, "public", "framework", "ai", "sessions")]){
            const pd = path.isAbsolute(p) ? p : path.join(base, p), f = SessionRecord.log_file(pd) ?? path.join(pd, "task.jsonl");
            if (!fs.existsSync(f)) continue;
            const up = this.read_task(f), id = up && this.owning_agent_id(up.state, registry);
            if (id) return id;
        }
        return null;
    }

    /* cracks row 5 (2026-10-23): a task waiting on an AGENT ID or a TASK PATH. After `followup_min` from waiting_since, and again every
     * `followup_min`, the target gets one message "<task> is waiting on you for <waiting_what>". Each is a `follow_up` line on the log (read
     * back next tick, so a restart loses no count); a stopped agent is not woken. After `remind_max` reminders with no change (the same wait),
     * ONE flag on the card path the chase uses, logged as a `follow_up` line with `flag: true`; then nothing more. */
    async remind_other(file, info, registry, now){
        const n = info.follow_ups.length;
        if (info.follow_ups.some(f => f.flag)) return;
        const since = Date.parse(info.waiting_since) || now;
        const last = n ? Math.max(...info.follow_ups.map(f => Date.parse(f.at) || 0)) : since;
        if (now - last < this.followup_min * 60000) return;
        const on = String(info.waiting_on), slug = this.slug(file);
        if (n >= this.remind_max){
            await this.post_card(file, info, `${slug} has waited through ${this.remind_max} reminders on ${on} for ${info.waiting_what ?? "(no reason given)"} and nothing changed. Look at it, or close it?`, ["close it", "keep waiting"]);
            await this.write_line(file, { follow_up: { n: n + 1, to: on, at: this.at(now), flag: true } });
            this.totals.escalated++;
            return;
        }
        const to = registry.some(r => r.id === on) ? on : this.agent_of_task(on, registry);
        const text = `Task ${slug} is waiting on you for ${info.waiting_what ?? "(no reason given)"}.`;
        if (to && !this.agent_gone({ agent: to }, registry)){
            try { this.servex.agents.send(to, text, { from: "servex-task-loop" }); } catch {}
        }
        await this.write_line(file, { follow_up: { n: n + 1, to: to ?? null, at: this.at(now) } });
        this.totals.followed = (this.totals.followed ?? 0) + 1;
    }

    /* cracks row 1 (2026-10-23): every task dir's inbox.jsonl (Agents.inbox writes it) is read on the tick. "Read" is the mark Heartbeat.inbox()
     * already uses: a `{read_upto: <line count>, at, by}` line appended to the inbox itself; unread = the lines with `text` after the last one.
     *  - the owning agent is live  -> its unread lines go to it as ONE message, then the mark;
     *  - stopped or gone           -> left unread, ONE card per inbox (an `inbox_card` line records how many lines it covered, so no card per tick);
     *  - a line older than `inbox_stale_days` -> never delivered; marked read with a `note`. */
    async read_inboxes(registry, now){
        for (const t of TaskDirs.list(this.inbox_days, new Date(now))){
            const inbox = path.join(t.dir, "inbox.jsonl");
            if (!fs.existsSync(inbox)) continue;
            const r = read_inbox(inbox); if (!r) continue;
            const { lines, unread } = r;
            if (!unread.length) continue;
            const cutoff = now - this.inbox_stale_days * 864e5;
            const fresh = unread.filter(l => !((Date.parse(l.at) || now) < cutoff)), stale = unread.length - fresh.length;
            const file = SessionRecord.log_file(t.dir) ?? path.join(t.dir, "task.jsonl"), info = this.read_task(file);
            const id = info && this.owning_agent_id(info.state, registry), row = id && registry.find(r => r.id === id);
            const mark = extra => this.write_line(inbox, { read_upto: lines.length, at: this.at(now), by: "servex-task-loop", ...extra });
            if (!fresh.length){ await mark({ note: `${stale} line(s) older than ${this.inbox_stale_days} days marked read, not delivered` }); continue; }
            if (row && row.state !== "stopped" && row.state !== "gone"){
                const body = fresh.map(l => `- ${l.from} (${l.kind}, ${l.at}): ${String(l.text).slice(0, 300)}`).join("\n");
                try { this.servex.agents.send(id, `Unread lines in your inbox (${this.relative(inbox)}):\n${body}`, { from: "servex-task-loop" }); }
                catch { continue; }   // not delivered: stays unread, tried again next tick
                await mark(stale ? { note: `${stale} line(s) older than ${this.inbox_stale_days} days skipped` } : {});
                this.totals.inboxed = (this.totals.inboxed ?? 0) + 1;
            } else {
                const carded = lines.filter(l => l.inbox_card).at(-1)?.inbox_card?.upto ?? -1;
                if (carded >= lines.length) continue;
                await this.post_card(file, info ?? { state: {} }, `${fresh.length} unread line(s) in ${this.relative(inbox)}, and ${id ?? "its agent"} is stopped or gone. Look at them.`);
                await this.write_line(inbox, { inbox_card: { upto: lines.length + 1, lines: fresh.length, at: this.at(now) } });
            }
        }
    }

    /* The red flag: the card path TaskLoop already used (card_ask when it exists, else a plain card message, else the Inbox). */
    async flag(file, info, why, now){
        const n = (info.flagged ? 1 : 0) + 1;
        const question = `${this.slug(file)} is started but silent: ${why}. Close it, or keep chasing?`;
        const said = await this.post_card(file, info, question, ["close it", "keep chasing"]);
        await this.write_line(file, { log: { at: this.at(now), msg: `task-loop red flag: ${String(said).slice(0, 200)}`, flag: n } });
        this.totals.escalated++;
        return true;
    }

    /* A line from the agent that says it is stuck: `blocked` as a key, or a log message that starts "blocked". */
    says_blocked(obj){
        return !!(obj.blocked || obj.log?.blocked || /^\s*blocked\b/i.test(String(obj.log?.msg ?? "")));
    }

    /* The one card path: card_ask when it exists (with options), else a plain card message; the Inbox fallback when the card is missing. */
    async post_card(file, info, question, options){
        const card = info.state.card || "live";
        const ask = this.servex.mcp?.handlers?.get("card_ask");
        let said;
        try {
            said = ask
                ? await ask({ card, question, options: options ?? ["noted"], from: info.state.agent }, { caller: "servex-task-loop" })
                : await this.servex.assistant.card_reply({ card, from: "servex-task-loop", text: question });
        } catch (e){ said = `not delivered: ${e.message || e}`; }
        /* NEVER-LOSE-A-WAKE, item 4 (2026-10-01): `card` defaults to "live" when a task names
         * none, but "live" (or whatever it names) can still answer `{ok:false, why:'no card
         * "…"'}` — a card_ask/card_reply never throws for a missing card, it just says so — and
         * that used to be the end of it: logged here, never shown anywhere a person would look.
         * The same Inbox fallback Heartbeat.post() uses now catches it here too. */
        let parsed; try { parsed = typeof said === "string" ? JSON.parse(said) : said; } catch {}
        if (parsed && parsed.ok === false){
            try {
                const out = this.servex.inbox?.drop({ path: path.dirname(file), text: question, from: "servex-task-loop" });
                this.servex.say?.(`task-loop: no card to post to (${parsed.why}) — left a note on ${out?.file ?? path.dirname(file)}`);
            } catch (e){ this.servex.say?.(`task-loop: could not reach the inbox either: ${e.message || e}`); }
        }
        return said;
    }

    /* The only other way a task leaves the loop — the owner's `close_task` tool
     * (Servex.js) calls straight into this. */
    async close_task({ dir, why, by, outcome, evidence, lint_override } = {}){
        if (!dir) return { ok: false, why: "dir is required" };
        const cdir = path.isAbsolute(dir) ? dir : path.join(this.root, dir), file = SessionRecord.log_file(cdir) ?? path.join(cdir, "task.jsonl");
        if (!fs.existsSync(file)) return { ok: false, why: `no task.jsonl at "${dir}"` };
        const at = stamp();
        // outcome given = the task landed: write the `complete` line first, once, so one call lands and cleans up (a bare close stays "stopped")
        if (outcome) {
            const has_complete = fs.readFileSync(file, "utf8").split("\n").some(l => { try { return JSON.parse(l)?.complete !== undefined; } catch { return false; } });
            if (!has_complete) {
                // the lint gate (Server/LintGate.mjs): a landing that ADDED a layout-law P0 on a page it touched does not close
                const lint = await this.lint_gate(cdir, by, [].concat(evidence ?? [], outcome ?? []).join(" "));
                if (lint.refusal && !lint_override) return { ok: false, dir, why: `not closed: ${lint.refusal}\nFix the page(s), commit, and call close_task again; or pass lint_override: "why" to land anyway (logged).`, lint: lint.record };
                // Layout law 1, "Look before you report" (design/docs/ui-kit/LAYOUT-LAW.md): the commits touched a
                // page, so closing needs proof someone actually looked — evidence naming real screenshot files at
                // both 1920 and 3440. lint_override (already logged above) covers this refusal too, on purpose.
                if (lint.record?.pages?.length && !this.shots_evidence(evidence, this.root) && !lint_override) {
                    const pages = lint.record.pages.map(p => p.url).join(", ");
                    return { ok: false, dir, why: `not closed: layout law 1 ("look before you report") needs evidence naming screenshot files at 1920 and 3440 for the page(s) this touched (${pages}). Pass evidence: ["<path>/1920.png", "<path>/3440.png", ...], or lint_override: "why" to land anyway (logged).`, lint: lint.record };
                }
                await this.write_line(file, { complete: { outcome, evidence: [].concat(evidence ?? []), at, ...(lint.record ? { lint: lint_override && lint.refusal ? { ...lint.record, override: lint_override } : lint.record } : {}) } });
            }
        }
        if (!fs.readFileSync(file, "utf8").includes("\"closed_by\"")) await this.write_line(file, { assign: { closed_by: by || "unknown caller", closed_at: at, closed_why: why ?? null } });   // the real caller, once (2026-11-05: it wrote "owner" for every caller, on every call)
        // the guarantee: closing a task stops what it started (Lifecycle.closeout) and says what it could not
        let out = { ok: true, closed: [], left: [] };
        try { out = await this.servex.lifecycle.closeout(cdir, { why: why ?? "closed", by }); } catch (e){ out = { ok: false, closed: [], left: [{ kind: "closeout", id: "error", why: String(e.message || e) }] }; }
        return { ok: out.ok, dir, closed_at: at, closed: out.closed, left: out.left };
    }

    /* Layout law 1 evidence check: does `evidence` name a real .png file with "1920" in its path/name,
     * and a real one with "3440"? Used only when the lint gate found pages the landing touched.
     * Exported-by-instance so TaskLoop-close.test.mjs can call it directly. */
    shots_evidence(evidence, root){
        const files = [].concat(evidence ?? []).join(" ").match(/[^\s"']+\.png/g) || [];
        const has = w => files.some(f => new RegExp(`(^|[^0-9])${w}([^0-9]|$)`).test(f) && fs.existsSync(path.isAbsolute(f) ? f : path.join(root, f)));
        return has(1920) && has(3440);
    }

    /* Run Server/LintGate.mjs over the task's own commits (its `commit` lines), in a child process so a browser never
     * runs inside Servex. Answers {record, refusal}: record is what the complete line carries ({ok, P0, P1, new, pages}),
     * refusal the text when the task added a P0. Fails open: a gate that cannot run returns {record: {error}}.
     * SERVEX_LINT_GATE=0 turns it off (the record then says so). */
    lint_gate(cdir, by, evidence = ""){
        if (process.env.SERVEX_LINT_GATE === "0") return Promise.resolve({ record: { skipped: "SERVEX_LINT_GATE=0" } });
        // the gate also counts the commits of the tasks this one started (child minions) and the hashes in the close's evidence
        // (the complete line is not written yet), in the main, design and starter repos; an agent working in another repo whose
        // commits are in neither: pass the repo and the task's start
        let extra = evidence ? ["--evidence", evidence] : [];
        try {
            const repo = this.servex.agents?.get?.(by)?.repo, file = SessionRecord.log_file(cdir);
            const since = file && fs.readFileSync(file, "utf8").split("\n").map(l => { try { return JSON.parse(l)?.assign?.requested_at; } catch { return null; } }).find(Boolean);
            if (repo && since && path.resolve(repo) !== path.resolve(this.root)) extra.push("--repo", repo, "--since", since);
        } catch {}
        return new Promise(resolve => {
            execFile(process.execPath, [path.join(this.root, "Server", "LintGate.mjs"), "--task", cdir, ...extra, "--json"], { cwd: this.root, timeout: 240000, windowsHide: true, maxBuffer: 16 << 20 }, (err, stdout) => {
                let r; try { r = JSON.parse(String(stdout).trim().split("\n").pop()); } catch { return resolve({ record: { error: String(err?.message || "no answer").split("\n")[0].slice(0, 200) } }); }
                if (!r.ran) return resolve({ record: { skipped: r.why } });
                const record = { ok: r.ok, P0: r.P0, P1: r.P1, new: r.new_p0.length, line: r.sentence, pages: r.pages.map(p => ({ url: p.url, P0: p.P0, P1: p.P1, was: p.base?.P0 ?? null })) };
                const refusal = r.ok ? null : r.refusal;   // one text, built by LintGate.refusal()
                resolve({ record, refusal });
            });
        });
    }

    /* One append at a time per file — a chase and a close_task landing at the
     * same moment can never tear a line, same reason Cards.js and Log.js each
     * keep one queue per file. */
    write_line(file, obj){
        const next = (this.queues.get(file) ?? Promise.resolve()).then(async () => { await fs.promises.appendFile(file, JSON.stringify(obj) + "\n"); OpenItems.after_write(file, obj); });
        this.queues.set(file, next.catch(() => {}));
        return next;
    }

    relative(file){ return path.relative(this.root, file).split(path.sep).join("/"); }

    /* Old `.../ai/<date>/<slug...>/task.jsonl`, new `.../ai/sessions/Y/M/D/[session-xxxx/]<slug...>/task.jsonl` -> `<slug...>`, a sub-task included. */
    slug(file){
        const parts = this.relative(file).split("/"), ai = parts.indexOf("ai");
        if (parts[ai + 1] !== "sessions") return parts.slice(ai + 2, -1).join("/");
        let rest = parts.slice(ai + 5, -1);
        if (rest.length > 1 && /^(session-[0-9a-f]+|[0-9a-f]{8}-[0-9a-f-]{27})$/.test(rest[0])) rest = rest.slice(1);
        return rest.join("/");
    }

    /* Local time with its offset, `home.js`'s `stamp()` format for an arbitrary
     * moment (a file's mtime), which `stamp()` itself only ever reads as now. */
    at(ms){
        const d = new Date(ms), off = -d.getTimezoneOffset(), pad = n => String(Math.abs(n)).padStart(2, "0");
        return new Date(d.getTime() + off * 60000).toISOString().slice(0, 19) + (off < 0 ? "-" : "+") + pad(Math.trunc(off / 60)) + ":" + pad(off % 60);
    }
}
