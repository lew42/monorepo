import fs from "fs";
import os from "os";
import path from "path";
import { execFile, execFileSync } from "child_process";
import { fileURLToPath } from "url";
import Events from "../Server/Events.js";
import { refuse_links_into_main } from "../Server/junction-guard.mjs";
import { stamp, HOME } from "./home.js";
import WorktreeWatch from "./WorktreeWatch.js";
import Landed from "./Landed.js";
import { DEV_BRANCH } from "../Server/dev-branch.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const slash = p => String(p).split(path.sep).join("/");

/* THE WORKTREE POOL — a quick fix goes into a worktree that is already warm.
 *
 * The owner, 2026-09-25: "Rather than spinning up a new mastermind and a new
 * work tree and a new Playwright, which takes time, if you have a quick fix you
 * send it off to an existing one." So Servex keeps ONE worktree ready — branched
 * from compliance/dev, its own server answering, a page watcher on, git configured —
 * and any agent takes it with `take_worktree`, gets `{id, path, branch, url}` at
 * once, writes, smoke-tests (Server/smoke.mjs) and merges. Taking one makes
 * Servex prepare the next. `return_worktree` hands an unused or merged one back.
 * No agent manages this: it is a class, a JSON file and a 10-minute sweep.
 *
 *   K = 6        at most this many worktrees in the pool, taken or not
 *   N = 6 hours  a ready one idle longer than this is removed — except the one kept ready
 *
 * Slots are made and removed by the scripts every agent already uses,
 * Server/worktree-up.mjs and worktree-down.mjs, run from the MAIN checkout
 * (found through `git rev-parse --git-common-dir`) so a slot branches from
 * compliance/dev even when this Servex runs from a worktree. State lives in
 * `.worktree-pool.json` at the main repo's root, so it survives a restart.
 * The whole story for a reader: Servex/doc/pool.md. */
export default class Pool extends Events {
    static ORPHAN_HOURS = 12;  // a holder the registry does not know, this long, with nobody working in its slot, is gone
    static STUCK_MIN = 10;     // a spawn waiting for a pool worktree this long raises an alert
    static GRACE_MIN = 30;   // a holder stopped this long, with nothing alive in its slot, is salvaged and its slot freed (reclaim)

    initialize(){
        this.K ??= 6;
        this.N_hours ??= 6;
        this.base ??= DEV_BRANCH;
        this.prefix ??= process.env.SERVEX_POOL_PREFIX || "qf";
        this.main ??= Pool.main_repo();
        this.file ??= process.env.SERVEX_POOL_FILE || path.join(this.main, ".worktree-pool.json");
        ({ slots: this.slots = [], leaving: this.leaving = [] } = this.load());
        this.chain = Promise.resolve();     // one worktree-up (or -down) at a time
        this.page_watchers = new Map();     // slot id -> WorktreeWatch, while the slot is taken
    }

    static main_repo(){
        const common = execFileSync("git", ["rev-parse", "--git-common-dir"], { cwd: HERE, encoding: "utf8", windowsHide: true }).trim();
        return slash(path.resolve(HERE, common, ".."));
    }

    start(){
        this.adopting = true;
        this.started = this.adopt().finally(() => { this.adopting = false; }).then(() => this.sweep()).catch(e => this.say(`pool: start failed: ${e.message}`));
        this.timer = setInterval(() => this.sweep().catch(e => this.say(`pool: sweep failed: ${e.message}`)), 10 * 60 * 1000);
        this.timer.unref();
        return this;
    }

    /* ── state on disk ────────────────────────────────────────────────── */

    load(){
        try { return JSON.parse(fs.readFileSync(this.file, "utf8")); } catch { return {}; }
    }

    save(){
        const plain = list => list.map(({ ready, ...s }) => s);   // `ready` is an in-memory promise
        fs.writeFileSync(this.file + ".tmp", JSON.stringify({ K: this.K, N_hours: this.N_hours,
            slots: plain(this.slots), leaving: plain(this.leaving) }, null, "\t"));
        fs.renameSync(this.file + ".tmp", this.file);
    }

    list(){
        return { K: this.K, N_hours: this.N_hours, slots: this.slots.map(s => ({ id: s.id, state: s.state, url: s.url, path: s.path,
            branch: s.branch, taken_by: s.taken_by, taken_at: s.taken_at, idle_since: s.idle_since, held_by: s.held_by ?? null })) };
    }

    say(msg, extra = {}){
        this.servex?.say(msg, { event: "pool", ...extra });
    }

    /* A one-line "qf-1:taken (mastermind-x), qf-3:preparing" summary, for a caller that refuses a spawn with no ready slot
     * and wants to say WHY instead of just "none free" (pool-refusal, 2026-11-30: a minion's own refusal message named no
     * slots at all, so "no worktree ready" read as a bug when every slot was simply busy). take_sync's own null return
     * carries no detail — a synchronous call can't await anything — so a caller builds the message from this instead. */
    describe(){
        if (!this.slots.length) return "no worktree slots exist yet";
        return this.slots.map(s => `${s.id}:${s.state}${s.state === "taken" ? ` (${s.taken_by ?? "?"})` : ""}`).join(", ");
    }

    /* ── the two tools ────────────────────────────────────────────────── */

    tools(){
        return [{
            name: "take_worktree",
            description: "Take a ready quick-fix worktree: returns {id, path, branch, url} at once — a worktree already branched from"
                + " " + DEV_BRANCH + " and brought current, its own server answering at `url`. Write your fix into `path`, run"
                + " `node Server/smoke.mjs <path>`, merge into " + DEV_BRANCH + ", then call return_worktree. Servex prepares the next one"
                + " in the background. If none is ready yet, this waits while one is made (about 20 s). At most 6 exist; when all"
                + " 3 are taken it answers an error naming who holds each.",
            inputSchema: { type: "object", properties: {} },
            handler: async (args, ctx) => JSON.stringify(await this.take(ctx?.caller), null, 2)
        }, {
            name: "return_worktree",
            description: "Hand a worktree back to the pool. It must be clean and hold nothing unmerged (unused, merged, or applied by Server/merge.mjs into"
                + ` ${DEV_BRANCH}); it is then fast-forwarded to ${DEV_BRANCH} and marked ready. Anything uncommitted or unmerged is`
                + " refused with the list — nothing is ever discarded.",
            inputSchema: { type: "object", required: ["id"], properties: { id: { type: "string", description: "The id take_worktree gave, e.g. qf-1." } } },
            handler: async (args, ctx) => JSON.stringify(await this.give_back(args.id, ctx?.caller), null, 2)
        }];
    }

    async take(caller){
        await this.started;
        for (let tries = 0; tries < 4; tries++){
            const slot = this.slots.find(s => s.state === "ready");
            if (!slot){
                const pending = this.slots.find(s => s.state === "preparing" && s.ready);
                if (pending){ await pending.ready; continue; }
                if (this.slots.length >= this.K){
                    const { reclaimed, kept } = await this.reclaim();
                    if (reclaimed.length) continue;
                    throw new Error(`All ${this.K} worktrees are taken: `
                        + this.slots.map(s => `${s.id} by ${s.taken_by ?? "?"} since ${s.taken_at ?? "?"}`).join("; ")
                        + (kept.length ? `. Held by a stopped agent but NOT reclaimed, because they hold work (nothing is ever discarded): ${kept.map(k => `${k.id} (${k.why})`).join("; ")}` : "")
                        + ". Ask a holder to return_worktree, or wait. Or make your own: node Server/worktree-up.mjs <slug> (it runs npm ci); never link node_modules.");
                }
                await this.prepare()?.ready;
                continue;
            }
            // claimed synchronously, before any await, so two callers never get the same one
            Object.assign(slot, { state: "taken", taken_by: caller || "unknown", taken_at: stamp(), idle_since: null });
            this.save();
            const ff = await this.freshen(slot);
            if (!ff.ok){
                slot.state = "bad";
                this.say(`pool: ${slot.id} would not fast-forward to ${this.base} — dropped: ${ff.out}`, { id: slot.id });
                this.remove(slot, { force: true });
                continue;
            }
            this.say(`pool: ${slot.id} taken by ${slot.taken_by}`, { id: slot.id, taken_by: slot.taken_by });
            try { this.servex?.lifecycle?.took(slot, slot.taken_by); } catch {}   // lifecycle.jsonl + the taker's task log learns its worktree
            this.page_watch(slot);
            this.start_watcher(slot);
            this.top_up();
            return { id: slot.id, path: slot.path, branch: slot.branch, url: slot.url };
        }
        throw new Error("No worktree could be made ready — see the servex log (event: pool).");
    }

    /* SYNC TAKE (session-gate, 2026-10-01): Agents.spawn() is synchronous on purpose — a
     * dozen-plus callers assume a spawn() call hands back a real Agent at once, not a
     * promise — so it cannot `await take()` above. This claims a READY slot the same way
     * take() does, synchronously: no retry loop, no reclaim, no prepare-and-wait, just one
     * BOUNDED git call (a real `timeout`, fresh-eyes review finding 2 — not just a name), the
     * same style as main_repo() and free_id() above. Returns null — nothing claimed — when no
     * slot is ready right now, so a caller (a minion with no worktree yet) is never blocked
     * waiting for one. */
    take_sync(caller){
        if (this.adopting) return null;   // adopt() is still checking inherited slots; taking one now raced its remove() (qf-1 15:43, qf-2 20:17, 2026-11-06). Doc: doc/pool.md
        const slot = this.slots.find(s => s.state === "ready");
        /* POOL-REFUSAL (2026-11-30): with none ready, take() (async) checks for a preparing slot or starts one; this synchronous
         * twin used to just return null, so nothing began preparing a new slot until the next successful take_sync's own top_up()
         * or the 10-minute sweep. Three minions queued at 17:51 (all 3 slots already taken) sat stuck until an UNRELATED minion's
         * take_sync happened to succeed at 17:57 and called top_up() on its way out — the only reason a 4th slot (qf-5) started
         * preparing at all. Calling top_up() here too means a refusal always kicks off the next slot at once, never relying on luck. */
        if (!slot){ this.top_up(); return null; }
        Object.assign(slot, { state: "taken", taken_by: caller || "unknown", taken_at: stamp(), idle_since: null });
        this.save();
        const ff = this.freshen_sync(slot);
        if (!ff.ok){
            slot.state = "bad";
            this.say(`pool: ${slot.id} would not fast-forward to ${this.base} (sync take) — dropped: ${ff.out}`, { id: slot.id });
            this.remove(slot, { force: true });
            this.top_up();   // the slot is gone: make the next ready one now, not at the next 10-minute sweep
            return null;
        }
        try { this.servex?.lifecycle?.took(slot, slot.taken_by); } catch {}
        this.page_watch(slot);
        this.start_watcher(slot);
        this.say(`pool: ${slot.id} taken by ${slot.taken_by} (sync)`, { id: slot.id, taken_by: slot.taken_by });
        this.top_up();
        return { id: slot.id, path: slot.path, branch: slot.branch, url: slot.url };
    }

    /* KEEPING A READY SLOT CURRENT (2026-11-24). A ready slot's own dev server keeps rewriting ~160 tracked files.jsonl, and the
     * "servex: log sweep" commits on the base change the same files, so `merge --ff-only` said "local changes would be overwritten"
     * and the only ready slot was dropped at spawn (qf-1/qf-2, five times 11-17 to 11-24: "No pool worktree is ready"). These two
     * do what give_back does: on that error, put the GENERATED dirt (Pool.generated: server logs, tracked *.jsonl edited in place)
     * back to HEAD, its diff kept aside first, and fast-forward once more. Any other uncommitted file is someone's work: nothing
     * is restored and the ff fails as before. Untracked files are not looked at (`-uno`: fast). freshen_sync is for take_sync,
     * which cannot await: every git call has a timeout. freshen is the async twin for take() and the sweep. */
    static LOCAL_CHANGES = /local changes|would be overwritten/i;

    static noise_split(porcelain_z){   // `status --porcelain -z -uno` -> { generated: [paths], other: [paths] }
        const out = { generated: [], other: [] };
        for (const e of porcelain_z.split("\0").filter(Boolean)){
            const code = e.slice(0, 2).trim(), file = e.slice(3);
            (Pool.generated({ file, code }) ? out.generated : out.other).push(file);
        }
        return out;
    }

    freshen_sync(slot){
        const run = (args, timeout = 15000) => execFileSync("git", ["-C", slot.path, ...args], { windowsHide: true, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], timeout, maxBuffer: 256 << 20 });
        const why = e => String(e.stderr || e.stdout || e.message || "").trim().split("\n").slice(0, 3).join(" | ").slice(0, 300);
        try { run(["merge", "--ff-only", this.base]); return { ok: true }; }
        catch (e){
            if (!Pool.LOCAL_CHANGES.test(String(e.stderr || e.stdout || ""))) return { ok: false, out: why(e) };
            try {
                const { generated, other } = Pool.noise_split(run(["status", "--porcelain", "-z", "-uno"]));
                if (other.length || !generated.length) return { ok: false, out: `${why(e)} (${other.length} file(s) of its own, not restored)` };
                this.aside(slot, generated);
                const list = path.join(os.tmpdir(), `lew42-pool-fresh-${slot.id}-${process.pid}-${Date.now()}`);
                fs.writeFileSync(list, generated.join("\0") + "\0");
                try { run(["--literal-pathspecs", "checkout", "HEAD", `--pathspec-from-file=${list}`, "--pathspec-file-nul"]); } finally { fs.rmSync(list, { force: true }); }
                run(["merge", "--ff-only", this.base]);
                this.say(`pool: ${slot.id} fast-forwarded after putting ${generated.length} generated log file(s) back (sync)`, { id: slot.id });
                return { ok: true };
            } catch (e2){ return { ok: false, out: why(e2) }; }
        }
    }

    /* The async twin. `guard`: the sweep calls it on a READY slot; if an agent takes the slot while a git call is awaited, stop. */
    async freshen(slot, { guard = false } = {}){
        let ff = await this.git(slot.path, ["merge", "--ff-only", this.base]);
        if (ff.ok || !Pool.LOCAL_CHANGES.test(ff.out)) return ff;
        const status = await new Promise(resolve => execFile("git", ["-C", slot.path, "status", "--porcelain", "-z", "-uno"],   // not this.git(): it trims, and a leading space is part of the first entry
            { windowsHide: true, encoding: "utf8", maxBuffer: 256 << 20, timeout: 30000 }, (e, out) => resolve(e ? "" : out)));
        const { generated, other } = Pool.noise_split(status);
        if (other.length || !generated.length) return { ok: false, out: `${ff.out} (${other.length} file(s) of its own, not restored)` };
        if (guard && slot.state !== "ready") return { ok: true, skipped: true };
        this.aside(slot, generated);
        await this.restore(slot, generated);
        if (guard && slot.state !== "ready") return { ok: true, skipped: true };
        ff = await this.git(slot.path, ["merge", "--ff-only", this.base]);
        if (ff.ok) this.say(`pool: ${slot.id} fast-forwarded after putting ${generated.length} generated log file(s) back`, { id: slot.id });
        return ff;
    }

    /* HOLD (fixer, 2026-10-01): a standing holder — the fixer, or anything else that takes a
     * slot once and keeps it for its whole life, never calling return_worktree between fixes —
     * marks its own slot so the 10-minute sweep's `reclaim()` never second-guesses it from
     * registry state alone. Registry state can blip (a Servex restart's own "before revive runs
     * yet" window, say) while the real holder is still very much alive and about to write there;
     * pool.md's own story (qf-9, 2026-09-30) is exactly a holder that LOOKED stopped and was not.
     * `held()` below checks this FIRST, before asking the registry anything. Idempotent — call it
     * again any time, e.g. after a restart, to reassert it; `by` is for the log line only. */
    hold(id, by){
        const slot = this.slots.find(s => s.id === id);
        if (!slot) throw new Error(`No worktree "${id}" in the pool. It has: ${this.slots.map(s => s.id).join(", ") || "none"}.`);
        slot.held_by = by || slot.taken_by || "unknown";
        this.save();
        this.say(`pool: ${id} held by ${slot.held_by} — the sweep will never reclaim it`, { id, held_by: slot.held_by });
        return { id, held_by: slot.held_by };
    }

    /* The other half, for symmetry — not used by the fixer (which never gives its slot back),
     * but here so a held slot is not stuck held forever if a future caller does return it. */
    unhold(id){
        const slot = this.slots.find(s => s.id === id);
        if (slot) { delete slot.held_by; this.save(); }
        return { id, held_by: null };
    }

    /* A standing holder's slot survives a Servex restart (it is in .worktree-pool.json) but the holder's in-memory `this.slot` does not, so
     * the fixer used to take a NEW slot every boot and hold it too: three restarts, three slots held by fixer-1 (qf-4, qf-7, qf-8), the pool
     * full, take_worktree and quick_fix failing (2026-10-25). The holder now asks for the slot it already holds first. It is brought current
     * like any take; one that will not fast-forward is left to release_extra_holds() and the next one is tried. Null when it holds none. */
    reuse_hold(by){
        const mine = this.slots.filter(s => s.state === "taken" && s.held_by === by).sort((a, b) => String(b.taken_at).localeCompare(String(a.taken_at)));
        for (const slot of mine){
            try { execFileSync("git", ["-C", slot.path, "merge", "--ff-only", this.base], { windowsHide: true, stdio: "ignore", timeout: 15000 }); }
            catch { continue; }
            Object.assign(slot, { taken_by: by, taken_at: stamp() });
            this.save();
            this.page_watch(slot);
            this.say(`pool: ${slot.id} reused by ${by}, which already held it`, { id: slot.id, taken_by: by });
            return { id: slot.id, path: slot.path, branch: slot.branch, url: slot.url };
        }
        return null;
    }

    /* Every other slot `by` holds is handed back (give_back refuses one with unmerged commits or a live worker, so work is never lost;
     * a dirty one is salvaged first, non-destructively, as reclaim() does for a stopped holder). Runs in the background. */
    async release_extra_holds(by, keep){
        const released = [];
        for (const slot of this.slots.filter(s => s.state === "taken" && s.held_by === by && s.id !== keep)){
            try {
                delete slot.held_by; this.save();
                try { await this.give_back(slot.id, by); }
                catch (e){
                    if (!/uncommitted changes/.test(e.message)) throw e;
                    await this.salvage(slot, by);
                    await this.give_back(slot.id, by);
                }
                released.push(slot.id);
            } catch (e){
                slot.held_by = by; this.save();
                this.say(`pool: ${slot.id} is an extra hold of ${by} but was kept — ${String(e.message).split("\n")[0]}`, { id: slot.id });
            }
        }
        if (released.length) this.say(`pool: ${by} kept ${keep} and released its extra holds: ${released.join(", ")}`, { held_by: by });
        return released;
    }

    async give_back(id, by){
        const slot = this.slots.find(s => s.id === id);
        if (!slot) throw new Error(`No worktree "${id}" in the pool. It has: ${this.slots.map(s => s.id).join(", ") || "none"}.`);
        if (slot.state !== "taken") return { id, state: slot.state, note: "It was not taken; nothing to do." };

        /* A slot is recorded under the PARENT that spawned the minion, so the parent can ask for it back while the minion is still
         * writing in it (2026-10-25: qf-8 went back to ready under minion-context-alerts and was handed to two more minions). */
        const base = slash(path.resolve(slot.path)).toLowerCase();
        const inside = cwd => { const c = slash(path.resolve(String(cwd || "."))).toLowerCase(); return !!cwd && (c === base || c.startsWith(base + "/")); };
        const worker = this.holders().find(r => r.id !== by && ["working", "queued", "starting"].includes(r.state) && inside(r.cwd));
        if (worker) throw new Error(`Refused: ${id} is in use — ${worker.id} (${worker.state}) works in it. Return it once that agent has finished.`);

        const dirty = await this.own_dirt(slot);
        if (dirty.length) throw new Error(`Refused: ${id} has uncommitted changes — commit and merge them, or move them, first. Nothing was discarded.\n`
            + dirty.map(d => d.file).join("\n"));
        const unmerged = (await this.git(slot.path, ["log", "--oneline", `${this.base}..HEAD`])).out;
        if (unmerged && await this.landed(slot)){
            // merge.mjs APPLIED this branch (over the owner's edits, or as a diff): its commits are not ancestors of
            // compliance/dev, so a fast-forward would not bring it current. Remove it; make a fresh one. The commits stay
            // reachable on landed/<slot>-<date>, because worktree-down deletes the slot's own branch.
            const sha = (await this.git(slot.path, ["rev-parse", "--short", "HEAD"])).out;
            await this.git(slot.path, ["branch", "-f", `landed/${id}-${stamp().slice(0, 10)}-${sha}`, "HEAD"]);
            this.remove(slot, { force: true });
            this.top_up();
            this.say(`pool: ${id} returned; its branch was applied, not merged, so it is removed and a fresh one made`, { id });
            return this.list();
        }
        if (unmerged) throw new Error(`Refused: ${id} holds commits not yet in ${this.base} — merge them first. Nothing was discarded.\n${unmerged}`);

        let ff = await this.git(slot.path, ["merge", "--ff-only", this.base]);
        if (!ff.ok && /local changes/.test(ff.out)){
            /* compliance/dev changed a file the slot's own server keeps rewriting (files.jsonl, page.jsonl): own_dirt() called
             * the slot clean, but git will not overwrite it. Stop the server first (it rewrites the file within a second),
             * put the noise back to HEAD, fast-forward, and make a fresh slot: this one's server is gone. */
            this.kill(slot.watcher_pid, /health-supervisor/i, slot);
            this.kill(slot.server_pid, this.server_cmd(slot), slot);
            const generated = (await this.dirt(slot)).filter(d => Pool.generated(d)).map(d => d.file);
            this.aside(slot, generated);
            await this.restore(slot, generated);
            ff = await this.git(slot.path, ["merge", "--ff-only", this.base]);
            if (ff.ok){
                this.remove(slot, { force: true });
                this.top_up();
                this.say(`pool: ${id} returned; its server's log files blocked the fast-forward, so it is removed and a fresh one made`, { id });
                return this.list();
            }
        }
        if (!ff.ok) throw new Error(`Refused: ${id} would not fast-forward to ${this.base}: ${ff.out}`);
        Object.assign(slot, { state: "ready", taken_by: null, taken_at: null, idle_since: stamp() });
        delete slot.held_by;   // a returned slot is nobody's; a stale hold would shield it from the next holder's reclaim
        this.save();
        this.page_unwatch(slot);
        this.say(`pool: ${id} returned and ready`, { id });
        try { this.servex?.lifecycle?.record({ kind: "worktree", id, path: slot.path, port: slot.port, event: "end", why: "returned to the pool" }); } catch {}

        for (const extra of this.slots.filter(s => s.state === "ready" && s !== slot)) this.remove(extra);   // one ready is enough
        return this.list();
    }

    /* A slot whose holder has died is handed back, as if it had called return_worktree.
     *
     * Why (2026-09-29, 13:25): take_worktree failed because all 3 slots were held since
     * 09-28 by agents that had since stopped, so the pool was full of dead holders, and the
     * agent that could not get one made its own worktree by hand, with node_modules junctions
     * into the main tree. That is what emptied the main node_modules at 13:46.
     *
     * "Taken" lives in .worktree-pool.json, so it survives a restart. A taken slot stays taken
     * until ALL of these hold (pool-taken, 2026-09-30):
     *   1. its holder is "stopped" or "gone" in the Servex registry (one the registry does not
     *      know — a CLI session, a person — is never reclaimed);
     *   2. no live agent works in it or is queued to (cwd inside the slot), and no live agent
     *      descends from the holder (a minion writes by absolute path from anywhere);
     *   3. it holds no changes of its own and no commits outside compliance/dev — give_back()'s
     *      own check, so a slot with work is refused, KEPT and named.
     * 2026-10-20: a `dormant` holder whose task has landed counts as done at once (rules 2 and 3 still protect work); an explicit
     * hold by a holder the registry has no row for is dropped after ORPHAN_HOURS; ai/board.jsonl is server noise (server_log).
     * Reclaim salvages only a holder stopped 30+ min with nothing alive in the slot (2026-10-07); before that it never did (it did until 2026-09-30, and twice that day moved a working
     * minion's files out from under it: qf-9 at 12:53 and 13:23). Salvage is by hand only:
     * `node Servex/Lifecycle.js --salvage qf-N`. */
    async reclaim(){
        const rows = this.holders(), queued = this.queued_cwds();
        const reclaimed = [], kept = [];
        for (const slot of this.slots.filter(s => s.state === "taken")){
            const holder = slot.taken_by;
            /* A PHANTOM slot: the pool says "taken" but the folder holds no git worktree (qf-5 and qf-9, 2026-10-25, held for days by a
             * dormant and a renewed agent while three spawns waited). There is no git state to protect, so the slot is forgotten, the folder left on disk
             * (free_id moves it aside); a live agent whose cwd is inside it keeps it. */
            if (!fs.existsSync(path.join(slot.path, ".git")) && !rows.some(r => ["idle", "working", "queued", "starting"].includes(r.state) && r.cwd && slash(path.resolve(String(r.cwd))).toLowerCase().startsWith(slash(path.resolve(slot.path)).toLowerCase()))){
                this.say(`pool: ${slot.id} has no git worktree on disk (taken by ${holder}); the slot is dropped`, { id: slot.id, from: holder });
                this.forget(slot);
                continue;
            }
            const held = this.held(slot, rows, queued);
            if (held){
                if (held.dead) { kept.push({ id: slot.id, holder, why: held.why }); this.once(slot, `pool: ${slot.id} is held by stopped ${holder} but kept — ${held.why}`, holder); }
                continue;
            }
            try {
                try { await this.give_back(slot.id); }
                catch (e) {
                    /* SELF-CLEANUP (2026-10-07): the pool filled with 7 dead holders whose only "work" was server-written
                     * log churn plus branches already holding their commits, and take_worktree refused every agent. A holder
                     * stopped for GRACE_MIN minutes, with no live worker (held() above), is salvaged — non-destructively, to
                     * salvage/<slot>-<date>, never deleted — and the slot handed back. A running holder never reaches here. */
                    const row = rows.find(r => r.id === holder || r.name === holder), gone = Date.now() - Date.parse(row?.stopped_at || row?.last_at || slot.taken_at || Date.now());
                    if (!/uncommitted changes|not yet in|would not fast-forward/.test(e.message) || gone < Pool.GRACE_MIN * 60000) throw e;
                    const r = await this.salvage(slot, holder);
                    this.say(`pool: ${slot.id} self-cleaned after ${holder} stopped — ${r.what}`, { id: slot.id, from: holder });
                    await this.give_back(slot.id);
                }
                if (!(await this.answers(slot.url))){ this.remove(slot); this.top_up(); }   // handed back, but its server is dead: make a fresh one
                reclaimed.push(slot.id);
                this.say(`pool: ${slot.id} reclaimed from ${holder}, which has stopped`, { id: slot.id, from: holder });
            } catch (e) {
                const why = String(e.message).split("\n")[0].replace(/^Refused: \S+ /, "").replace(/\.+$/, "") + ` (branch ${slot.branch})`;
                kept.push({ id: slot.id, holder, why });
                this.once(slot, `pool: ${slot.id} is held by stopped ${holder} but kept — ${why}. Nothing was moved; salvage by hand if it is truly abandoned: node Servex/Lifecycle.js --salvage ${slot.id}`, holder);
            }
        }
        return { reclaimed, kept };
    }

    /* The sweep asks every 5 minutes: a kept slot's reason is said once, and again only when it changes. */
    once(slot, msg, holder){
        if (slot.kept_msg === msg) return;
        slot.kept_msg = msg;
        this.say(msg, { id: slot.id, from: holder });
    }

    /* Why a taken slot is still held, or null when rules 1 and 2 above let it go.
     * `dead` is true when only rule 2 keeps it (the holder itself has stopped). */
    held(slot, rows, queued = []){
        /* An explicit hold wins — see hold() above — until its holder has been stopped or gone for ORPHAN_HOURS (fixer-1, gone since
         * 2026-10-14, kept qf-8 for days). A registry blip lasts minutes, so a day of "gone" is evidence, not a blip. */
        if (slot.held_by){
            const h = rows.find(r => r.id === slot.held_by || r.name === slot.held_by);
            const away = h && (h.state === "stopped" || h.state === "gone") && (Date.now() - Date.parse(h.last_at || h.stopped_at || Date.now())) / 3600000 > Pool.ORPHAN_HOURS;
            /* 2026-10-20: a holder the registry has no row for at all (pruned) is gone once the hold is ORPHAN_HOURS old. */
            const orphan = !h && (Date.now() - Date.parse(slot.taken_at || Date.now())) / 3600000 > Pool.ORPHAN_HOURS;
            if (!away && !orphan) return { why: `held by ${slot.held_by}` };
        }
        const LIVE = ["idle", "working", "queued", "starting"];
        const row = rows.find(r => r.id === slot.taken_by || r.name === slot.taken_by);
        if (!row){
            /* 2026-10-09: a holder the registry forgot (pruned) kept qf-6 and qf-9 for 7 and 2 days. A holder unknown for ORPHAN_HOURS,
             * with nothing alive working in the slot, is as good as gone; give_back and salvage still protect any work. */
            const age = Date.now() - Date.parse(slot.taken_at || Date.now()), base = slash(path.resolve(slot.path)).toLowerCase();
            const live = rows.find(r => LIVE.includes(r.state) && r.cwd && slash(path.resolve(String(r.cwd))).toLowerCase().startsWith(base));
            if (age > Pool.ORPHAN_HOURS * 3600000 && !live && !/^(session|claude|cli)/i.test(String(slot.taken_by))) return null;
            return { why: `${slot.taken_by} is not a Servex agent` };
        }
        /* dormant = its process is released and it only wakes if resumed; dormant for ORPHAN_HOURS counts as gone (qf-9: dormant 7 days, 2026-10-09) */
        const idle_h = (Date.now() - Date.parse(row.last_at || row.stopped_at || Date.now())) / 3600000;
        const done = row.state === "stopped" || row.state === "gone" || (row.state === "dormant" && (idle_h > Pool.ORPHAN_HOURS || this.task_landed(row)));
        if (!done) return { why: `${slot.taken_by} is ${row.state}` };
        const inside = cwd => { const c = slash(path.resolve(String(cwd || "."))).toLowerCase(), p = slash(path.resolve(slot.path)).toLowerCase(); return !!cwd && (c === p || c.startsWith(p + "/")); };
        const worker = rows.find(r => LIVE.includes(r.state) && inside(r.cwd));
        if (worker) return { dead: true, why: `${worker.id} (${worker.state}) works in it` };
        if (queued.some(inside)) return { dead: true, why: "a queued spawn will work in it" };
        const kids = new Set([row.id]);
        for (let grew = true; grew;){ grew = false; for (const r of rows) if (r.parent && kids.has(r.parent) && !kids.has(r.id)){ kids.add(r.id); grew = true; } }
        const child = rows.find(r => r.id !== row.id && kids.has(r.id) && LIVE.includes(r.state));
        if (child) return { dead: true, why: `${child.id}, under ${row.id}, is ${child.state}` };
        return null;
    }

    /* True when the holder's task log says landed or stopped (Landed.state, no git). A seam for tests. */
    task_landed(row){
        try { return !!row.task_dir && Landed.done(Landed.state(Landed.file(row.task_dir))); } catch { return false; }
    }

    /* The cwd of every spawn still waiting at the memory gate (not in the registry yet). A seam for tests. */
    queued_cwds(){
        try { return JSON.parse(fs.readFileSync(path.join(HOME, "spawn-queue.json"), "utf8")).map(e => e.spec?.cwd).filter(Boolean); } catch { return []; }
    }

    /* BY HAND ONLY (node Servex/Lifecycle.js --salvage qf-N; reclaim() never calls it since 2026-09-30).
     * A dead holder's slot, emptied without losing anything: its server is stopped FIRST (the
     * wrapper, whose /T takes run.js with it — a running server keeps appending page.jsonl lines,
     * so the tree went dirty again seconds after a hand reset on 09-29), then its uncommitted
     * files and unmerged commits go to `salvage/<slot>-<date>`, never merged, never deleted,
     * and the slot's own branch is moved back to the base. A diff of only appended page.jsonl
     * lines is the server's noise: salvaged anyway, and said so. Returns {branch, what}. */
    async salvage(slot, holder){
        this.kill(slot.watcher_pid, /health-supervisor/i, slot);
        this.kill(slot.server_pid, this.server_cmd(slot), slot);
        const healed = await this.heal_tree(slot);   // a tree deleted wholesale is put back in one call, not walked file by file
        await this.restore(slot, (await this.dirt(slot)).filter(d => Pool.server_log(d.file)).map(d => d.file));   // the server's noise stays out of salvage
        /* Live logs that compliance/dev also tracks (ai/board.jsonl, a task.jsonl) change under every agent: salvage swept
         * unrelated board.jsonl churn into salvage/qf-6-2026-09-30-2. Their diff is kept aside as a patch in
         * .worktree-logs/, never committed here, and the file goes back to HEAD. A NEW *.jsonl is the task's own and stays in. */
        const logs = (await this.git(slot.path, ["diff", "--name-only", "HEAD", "--", "*.jsonl"])).out.split("\n").filter(Boolean);
        let aside = null;
        if (logs.length){
            aside = path.join(this.main, ".worktree-logs", `${slot.id}-${stamp().slice(0, 10)}-logs-${Date.now()}.patch`);
            fs.mkdirSync(path.dirname(aside), { recursive: true });
            const chunks = [];   // `git diff` has no --pathspec-from-file (git printed its usage and recycle failed, 2026-10-25); 100 paths a call stays under the Windows command line limit (ENAMETOOLONG, qf-7)
            for (let i = 0; i < logs.length; i += 100) chunks.push(execFileSync("git", ["-C", slot.path, "diff", "HEAD", "--", ...logs.slice(i, i + 100)], { windowsHide: true, maxBuffer: 256 << 20 }));
            fs.writeFileSync(aside, Buffer.concat(chunks));
            await this.restore(slot, logs);
        }
        const status = (await this.git(slot.path, ["status", "--porcelain", "--untracked-files=all"])).out;
        const commits = (await this.git(slot.path, ["log", "--oneline", `${this.base}..HEAD`])).out;
        const kept = (healed ? `; ${healed} deleted file(s) put back first (a broken tree, not work)` : "") + (aside ? `; ${logs.length} live log(s) left out, their diff kept at ${slash(aside)}` : "");
        if (!status && !commits) return { branch: null, what: `nothing to salvage${kept}`, aside };
        const files = status ? status.split("\n").map(l => l.replace(/^\s*\S{1,2}\s+/, "").replace(/^"|"$/g, "")) : [];
        const numstat = (await this.git(slot.path, ["diff", "--numstat"])).out;
        const noise = files.length > 0 && files.every(f => f.endsWith("page.jsonl")) && !/^\d+\t[1-9]/m.test(numstat) && !commits;
        const day = stamp().slice(0, 10);
        let branch = `salvage/${slot.id}-${day}`;
        for (let i = 2; (await this.git(slot.path, ["rev-parse", "--verify", "--quiet", `refs/heads/${branch}`])).ok; i++) branch = `salvage/${slot.id}-${day}-${i}`;
        const step = async args => { const r = await this.git(slot.path, args); if (!r.ok) throw new Error(`salvage of ${slot.id} stopped at git ${args[0]}: ${r.out}`); };
        await step(["checkout", "-b", branch]);
        if (status){
            await step(["add", "-A"]);
            await step(["commit", "-m", `salvage: ${slot.id}, held by ${holder} (stopped) — kept here, never merged`]);
        }
        await step(["checkout", "-B", slot.branch, this.base]);
        const what = `salvaged to ${branch}: ${files.length} file(s)${commits ? `, ${commits.split("\n").length} unmerged commit(s)` : ""}${noise ? " (only the server's own page.jsonl lines)" : ""}${kept}`;
        try { await this.servex?.lifecycle?.salvaged(slot, holder, branch, what); } catch {}
        return { branch, what, noise, aside };
    }

    /* The Servex agent registry's rows ({ id, name, state }), or none without a Servex. A seam for tests. */
    holders(){
        try { return this.servex?.agents?.registry_list() ?? []; } catch { return []; }
    }

    /* ── making and removing slots ────────────────────────────────────── */

    /* Keep one ready (or on its way), within K. Runs in the background. */
    top_up(){
        if (this.slots.some(s => s.state === "ready" || s.state === "preparing")) return;
        if (this.slots.length < this.K) this.prepare();
    }

    prepare(){
        const id = this.free_id();
        if (!id) return null;
        const slot = { id, path: slash(path.resolve(this.main, "..", "worktrees", id)), branch: `worktree/${id}`, url: null, port: null,
            state: "preparing", taken_by: null, taken_at: null, idle_since: null, server_pid: null, watcher_pid: null };
        this.slots.push(slot);
        this.save();
        slot.ready = this.chain = this.chain.then(() => this.up(slot)).catch(e => {
            this.say(`pool: ${id} could not be made ready: ${e.message}`, { id });
            this.forget(slot);
            if (this.registry()[id]) return this.script("worktree-down.mjs", id).catch(() => {});
        });
        return slot;
    }

    free_id(){
        const taken = new Set([...this.slots.map(s => s.id), ...Object.keys(this.registry())]);
        for (let i = 1; i <= 9; i++){
            const id = `${this.prefix}-${i}`;
            const dir = path.resolve(this.main, "..", "worktrees", id);
            if (taken.has(id)) continue;
            if (fs.existsSync(dir)){
                try {
                    if (fs.readdirSync(dir).length){
                        /* A folder with files but no .git is what a removed worktree leaves when Windows kept a file open (qf-1, qf-2, qf-8, 2026-10-25: three names blocked for days).
                         * It is moved aside to worktrees/_retired/, never deleted; if a process still holds it the move fails and the name stays skipped. */
                        if (fs.existsSync(path.join(dir, ".git"))) continue;
                        const away = path.resolve(dir, "..", "_retired");
                        fs.mkdirSync(away, { recursive: true });
                        fs.renameSync(dir, path.join(away, `${id}-${stamp().slice(0, 10)}-${Date.now()}`));
                        this.say(`pool: ${id} was a leftover folder with no git worktree in it; moved to worktrees/_retired/`, { id });
                    } else fs.rmdirSync(dir);
                } catch { continue; }   // an EMPTY leftover folder (qf-7, 09-30) frees its name
            }
            try { execFileSync("git", ["rev-parse", "--verify", "--quiet", `refs/heads/worktree/${id}`], { cwd: this.main, windowsHide: true, stdio: "ignore" }); }
            catch { return id; }   // no such branch: free
            /* A leftover branch with no worktree, already merged, is deleted and its name reused (`branch -d`
             * refuses an unmerged one, which keeps the name). Without this all nine names filled with
             * leftovers and take_worktree failed with "No worktree could be made ready" (2026-09-30). */
            try {
                execFileSync("git", ["merge-base", "--is-ancestor", `worktree/${id}`, this.base], { cwd: this.main, windowsHide: true, stdio: "ignore" });   // merged into the BASE, not just main's HEAD
                execFileSync("git", ["branch", "-d", `worktree/${id}`], { cwd: this.main, windowsHide: true, stdio: "ignore" }); return id;
            } catch {}
        }
        return null;
    }

    async up(slot){
        const t0 = Date.now();
        await this.script("worktree-up.mjs", slot.id);
        const entry = this.registry()[slot.id];
        if (!entry?.booted) throw new Error("worktree-up finished but its server never answered");
        Object.assign(slot, { path: slash(entry.path), port: entry.port, url: `http://127.0.0.1:${entry.port}/`, server_pid: entry.pid });
        const ff = await this.git(slot.path, ["merge", "--ff-only", this.base]);
        if (!ff.ok) throw new Error(`could not fast-forward to ${this.base}: ${ff.out}`);
        await this.identity(slot);
        // no page watcher here: a ready slot has no editor to watch, and the watcher's Playwright browser cost ~500 MB per idle slot; take() starts it
        slot.baseline = Object.fromEntries((await this.dirt(slot)).map(d => [d.file, d.hash]));
        Object.assign(slot, { state: "ready", idle_since: stamp() });
        this.save();
        this.say(`pool: ${slot.id} ready at ${slot.url} in ${((Date.now() - t0) / 1000).toFixed(1)} s`, { id: slot.id, url: slot.url });
    }

    /* A slot leaves the pool at once; its worktree goes down on the chain.
     * Never discards: a slot with changes of its own or unmerged commits is only
     * forgotten, and left on disk for a person to look at. Its server is stopped
     * FIRST, so the baseline files (see `dirt()`) can be put back to HEAD
     * without the server writing them again, and worktree-down finds it clean. */
    remove(slot, { force = false } = {}){
        if (!force){
            const why = this.in_use(slot);
            if (why){ this.say(`pool: ${slot.id} NOT removed — ${why}`, { id: slot.id }); return this.chain; }
        }
        this.page_unwatch(slot);
        this.forget(slot);
        this.leaving.push(slot);   // kept on disk until it is really gone, so a restart mid-way finishes it
        this.save();
        return this.chain = this.chain.then(async () => {
            this.kill(slot.watcher_pid, /health-supervisor/i, slot);
            this.kill(slot.server_pid, this.server_cmd(slot), slot);
            const own = await this.own_dirt(slot);
            const ancestor = (await this.git(slot.path, ["merge-base", "--is-ancestor", "HEAD", this.base])).ok || await this.landed(slot);
            if (own.length || !ancestor){
                this.say(`pool: ${slot.id} left on disk at ${slot.path} — it holds ${own.length ? "uncommitted changes" : "unmerged commits"}`, { id: slot.id });
                return;
            }
            await this.restore(slot, (await this.dirt(slot)).map(d => d.file));
            if (this.registry()[slot.id]) await this.script("worktree-down.mjs", slot.id);
            else {   // not registered (qf-6, 09-30: worktree-down refused, the slot stayed on disk and its name stayed taken)
                const r = await this.git(this.main, ["worktree", "remove", slot.path]);
                if (!r.ok) throw new Error(`git worktree remove ${slot.path}: ${r.out}`);
                await this.git(this.main, ["branch", "-d", slot.branch]);   // -d: only a merged branch
            }
            fs.rmSync(path.join(this.main, ".worktree-logs", `${slot.id}.log.err`), { force: true });   // worktree-down deletes only the .log
            const tmp = path.join(os.tmpdir(), `lew42-pool-${slot.id}`);
            refuse_links_into_main(tmp, "removing the watcher's temp dir", this.main);   // guard: never a recursive delete through a link into main
            fs.rmSync(tmp, { recursive: true, force: true });   // the watcher's temp dir (watch())
            this.say(`pool: ${slot.id} removed`, { id: slot.id });
        }).catch(e => this.say(`pool: removing ${slot.id} failed: ${e.message}`, { id: slot.id }))
          .finally(() => { this.leaving = this.leaving.filter(s => s !== slot); this.save(); });
    }

    /* Why a slot must not be removed right now, or null: taken, held, or an agent works in its folder. `force` callers (take, take_sync, give_back) hold the slot themselves. */
    in_use(slot){
        if (slot.state === "taken") return `taken by ${slot.taken_by ?? "?"}`;
        if (slot.held_by) return `held by ${slot.held_by}`;
        const base = slash(path.resolve(slot.path)).toLowerCase();
        const worker = this.holders().find(r => ["idle", "working", "queued", "starting"].includes(r.state) && r.cwd
            && (c => c === base || c.startsWith(base + "/"))(slash(path.resolve(String(r.cwd))).toLowerCase()));
        return worker ? `${worker.id} (${worker.state}) works in it` : null;
    }

    forget(slot){
        this.slots = this.slots.filter(s => s !== slot);
        this.save();
    }

    /* ── keeping it tidy ──────────────────────────────────────────────── */

    /* At start: adopt what survived a restart. A slot whose worktree is gone is
     * dropped; a ready one whose server stopped answering is replaced; a watcher
     * that died is started again; one half-made or half-removed when Servex died is removed. */
    async adopt(){
        for (const slot of this.leaving.splice(0)) if (fs.existsSync(slot.path)) this.remove(slot, { force: true });   // removal already decided before the restart
        for (const slot of [...this.slots]){
            if (!fs.existsSync(slot.path)){ this.forget(slot); continue; }
            if (slot.state === "taken"){ this.page_watch(slot); continue; }
            if (slot.state !== "ready"){ this.remove(slot); continue; }
            const up = await this.answers(slot.url);
            if (slot.state !== "ready" || !this.slots.includes(slot)) continue;   // taken (or gone) during the await: it is someone's now
            if (!up){ this.remove(slot); continue; }
            if (this.alive(slot.watcher_pid)){ this.kill(slot.watcher_pid, /health-supervisor/i, slot); slot.watcher_pid = null; this.save(); }   // a ready slot holds no browser
        }
        if (this.slots.length) this.say(`pool: adopted ${this.slots.map(s => `${s.id} (${s.state})`).join(", ")}`);
    }

    /* Every 10 minutes and at start: at most K; a ready one idle over N hours
     * goes, except the newest; then make sure one is ready. Taken ones are never touched. */
    async sweep(){
        const ready = this.slots.filter(s => s.state === "ready").sort((a, b) => String(b.idle_since).localeCompare(String(a.idle_since)));
        const cutoff = Date.now() - this.N_hours * 3600 * 1000;
        for (const slot of ready.slice(1)){
            if (this.slots.length > this.K || Date.parse(slot.idle_since) < cutoff) this.remove(slot);
        }
        if (ready[0] && ready[0].state === "ready"){   // the newest ready slot stays current, so the next take is a plain fast-forward
            const r = await this.freshen(ready[0], { guard: true }).catch(e => ({ ok: false, out: e.message }));
            if (!r.ok) this.say(`pool: ${ready[0].id} (ready) could not fast-forward to ${this.base}: ${r.out}`, { id: ready[0].id });
        }
        await this.heal();
        this.top_up();
    }

    /* SELF-HEALING (2026-10-09): the pool filled with worktrees it had forgotten. remove() "forgets" a slot that holds work and leaves it
     * on disk; free_id() then skipped every such name (and every unmerged leftover branch), so prepare() found no name, nothing was ever
     * made ready and every spawn and quick fix failed. Each sweep now reclaims dead holders, recycles those forgotten ones, and raises an
     * alert on a spawn that waited too long. Nothing is deleted: work goes to salvage/<slot>-<date>. Story: doc/pool-stuck-2026-10-09.md */
    async heal(){
        const out = { reclaimed: [], orphans: [], branches: [] };
        try { out.reclaimed = (await this.reclaim()).reclaimed; } catch (e) { this.say(`pool: reclaim failed: ${e.message}`); }
        try { Object.assign(out, await this.recycle_orphans()); } catch (e) { this.say(`pool: recycle failed: ${e.message}`); }
        this.watch_queue();
        return out;
    }

    /* Worktrees named qf-1..9 on disk that the pool no longer tracks, and unmerged worktree/qf-N branches with no worktree. */
    async recycle_orphans(){
        const done = { orphans: [], branches: [] }, wt = path.resolve(this.main, "..", "worktrees");
        const known = new Set([...this.slots, ...this.leaving].map(s => s.id));
        for (let i = 1; i <= 9; i++){
            const id = `${this.prefix}-${i}`, dir = path.join(wt, id);
            if (known.has(id)) continue;
            if (fs.existsSync(path.join(dir, ".git"))){
                const entry = this.registry()[id] ?? {};
                const slot = { id, path: slash(dir), branch: `worktree/${id}`, state: "orphan", port: entry.port ?? null, server_pid: entry.pid ?? null, watcher_pid: null, taken_by: "orphan" };
                const base = slash(dir).toLowerCase();
                const live = this.holders().find(r => ["idle", "working", "queued", "starting"].includes(r.state) && r.cwd && slash(path.resolve(String(r.cwd))).toLowerCase().startsWith(base));
                if (live){ this.once(slot, `pool: ${id} is on disk, not in the pool, and ${live.id} works in it — left alone`, "orphan"); continue; }
                await this.unlock_crashed(slot);   // a crashed `git worktree add` leaves "locked initializing" and no slot can ever free it (2026-10-22)
                const r = await this.salvage(slot, "orphan (forgotten by the pool)");
                this.say(`pool: ${id} recycled — ${r.what}`, { id });
                await this.remove(slot);   // forget() is a no-op for it; the chain then removes the (now clean) worktree
                done.orphans.push(id);
            } else {
                if (!(await this.git(this.main, ["rev-parse", "--verify", "--quiet", `refs/heads/worktree/${id}`])).ok) continue;
                if ((await this.git(this.main, ["merge-base", "--is-ancestor", `worktree/${id}`, this.base])).ok){ await this.git(this.main, ["branch", "-D", `worktree/${id}`]); continue; }   // merged: only a name
                const day = stamp().slice(0, 10);
                let to = `salvage/${id}-${day}`;   // moved, never deleted: the commits stay reachable
                for (let n = 2; (await this.git(this.main, ["rev-parse", "--verify", "--quiet", `refs/heads/${to}`])).ok; n++) to = `salvage/${id}-${day}-${n}`;
                if ((await this.git(this.main, ["branch", "-m", `worktree/${id}`, to])).ok){ this.say(`pool: leftover branch worktree/${id} (unmerged) moved to ${to}`, { id }); done.branches.push(id); }
            }
        }
        return done;
    }

    /* `git worktree add` locks a new worktree as "initializing" and unlocks it when done; a crash leaves the lock for ever, and git then refuses to remove the folder. 15 quiet minutes means the add is dead. */
    async unlock_crashed(slot){
        const g = path.resolve(this.main, ".git", "worktrees", slot.id), lock = path.join(g, "locked");
        try {
            if (fs.readFileSync(lock, "utf8").trim() !== "initializing" || Date.now() - fs.statSync(lock).mtimeMs < 15 * 60000) return false;
            await this.git(this.main, ["worktree", "unlock", slot.path]);
            try { fs.rmSync(path.join(g, "index.lock"), { force: true }); } catch {}
            this.say(`pool: ${slot.id} was left locked "initializing" by a crashed worktree add; unlocked so it can be recycled`, { id: slot.id });
            return true;
        } catch { return false; }
    }

    /* A spawn waiting for a pool worktree over STUCK_MIN minutes is a system failure: said loudly, once per spawn, in the Servex log. */
    watch_queue(){
        let queued = [];
        try { queued = this.servex?.queued?.() ?? []; } catch {}
        this.alerted ??= new Set();
        for (const q of queued){
            if (!/pool worktree/.test(q.reason || "")) continue;
            const mins = (Date.now() - Date.parse(q.since || Date.now())) / 60000;
            if (mins < Pool.STUCK_MIN || this.alerted.has(q.id)) continue;
            this.alerted.add(q.id);
            this.say(`ALERT pool: ${q.id} has waited ${Math.round(mins)} min for a pool worktree (slots: ${this.slots.map(s => `${s.id}:${s.state}`).join(" ") || "none"}). See Servex/doc/pool-stuck-2026-10-09.md`, { event: "pool-alert", id: q.id });
        }
    }

    /* ── helpers ──────────────────────────────────────────────────────── */

    registry(){
        try { return JSON.parse(fs.readFileSync(path.join(this.main, ".worktrees.json"), "utf8")); } catch { return {}; }
    }

    /* The MAIN checkout's copy of the script, run from the main checkout: its
     * own root decides where the worktree branches from. SERVEX_PORT tells it
     * which Servex to register the new name with. */
    script(name, id){
        return new Promise((resolve, reject) => execFile(process.execPath, [path.join(this.main, "Server", name), id], {
            cwd: this.main, windowsHide: true, timeout: 180000, maxBuffer: 8 << 20,
            env: { ...process.env, SERVEX_PORT: String(this.servex?.dashboard_port ?? 8090) }
        }, (e, out, err) => e ? reject(new Error(`${name} ${id} failed: ${String(err || out).trim().split("\n").slice(-3).join(" | ")}`)) : resolve(out)));
    }

    /* True when merge.mjs APPLIED this slot's current head over uncommitted edits
     * (recorded in .merge-landed.json at the main root): as good as merged. */
    async landed(slot){
        const head = (await this.git(slot.path, ["rev-parse", "HEAD"])).out;
        try { if (JSON.parse(fs.readFileSync(path.join(this.main, ".merge-landed.json"), "utf8")).some(e => e.head === head)) return true; }
        catch {}
        return this.on_base(slot);
    }

    /* True when everything this branch changed is already in the base, though its commits are not ancestors (merge.mjs lands a
     * branch as a diff). Each file the branch changed since it left the base (`base...HEAD`) must read the same in the base
     * and in the branch (`base HEAD` shows no difference in it). If the base changed such a file again later the answer is
     * no: a slot is kept, never freed on a guess. Doc: doc/pool.md "When a slot is freed". */
    async on_base(slot){
        const mine = await this.git(slot.path, ["diff", "--name-only", `${this.base}...HEAD`]);
        const apart = await this.git(slot.path, ["diff", "--name-only", this.base, "HEAD"]);
        if (!mine.ok || !apart.ok) return false;
        const differ = new Set(apart.out.split("\n").filter(Boolean));
        for (const f of mine.out.split("\n").filter(Boolean)){
            if (!differ.has(f)) continue;
            if (!(f.endsWith(".jsonl") && await this.lines_on_base(slot, f))) return false;
        }
        return true;
    }

    /* A log (.jsonl) only grows, so the base moves on from the branch's copy. It counts as landed when every line the
     * branch added is somewhere in the base's copy. */
    async lines_on_base(slot, file){
        const add = await this.git(slot.path, ["diff", "-U0", `${this.base}...HEAD`, "--", file]);
        const there = await this.git(slot.path, ["show", `${this.base}:${file}`]);
        if (!add.ok || !there.ok) return false;
        const have = new Set(there.out.split("\n"));
        return add.out.split("\n").filter(l => l.startsWith("+") && !l.startsWith("+++")).every(l => have.has(l.slice(1).trim()) || have.has(l.slice(1)));
    }

    /* A slot's standing against the base: commits ahead, files changed beyond the baseline, and whether the commits' work is on the base. */
    async standing(slot){
        const ahead = (await this.git(slot.path, ["log", "--oneline", `${this.base}..HEAD`])).out.split("\n").filter(Boolean);
        const own = await this.own_dirt(slot);
        return { ahead, own, on_base: ahead.length ? await this.landed(slot) : true };
    }

    /* What reclaim() does with one slot, as data: { free, why }. `free` = handed back at once, no grace wait. A slot that is
     * not free but holds work is salvaged (never discarded) once its holder has been stopped GRACE_MIN minutes. */
    async verdict(slot, rows = this.holders(), queued = this.queued_cwds()){
        const held = this.held(slot, rows, queued);
        if (held) return { free: false, why: held.why };
        const { ahead, own, on_base } = await this.standing(slot);
        if (own.length) return { free: false, work: true, why: `${own.length} uncommitted file(s) on ${slot.branch}` };
        if (!ahead.length) return { free: true, why: "stopped, clean, nothing ahead of the base" };
        if (on_base) return { free: true, why: `${ahead.length} commit(s) on ${slot.branch}, already on the base` };
        return { free: false, work: true, why: `${ahead.length} unmerged commit(s) on ${slot.branch}` };
    }

    git(cwd, args){
        return new Promise(resolve => execFile("git", ["-C", cwd, ...args], { windowsHide: true, encoding: "utf8", maxBuffer: 256 << 20 },   // the 1 MB default cut a 40,000-line status short
            (e, out, err) => resolve({ ok: !e, out: String(e ? err || out : out).trim() })));
    }

    /* THE BASELINE. A fresh slot is not clean: its own dev server's PageFiles
     * plugin appends, at boot, the page.jsonl lines compliance/dev has not
     * committed yet (measured 2026-09-25: two lines, in every new worktree).
     * `dirt()` is every changed file with a content hash; `up()` keeps it as the
     * slot's `baseline`. `own_dirt()` is what changed BEYOND it — an agent's
     * work — and only that makes a return refuse. A baseline file whose hash
     * moved counts as the agent's, so nothing anyone wrote is ever put back. */
    async dirt(slot){
        const out = (await this.git(slot.path, ["status", "--porcelain", "--untracked-files=all"])).out;
        const files = out ? out.split("\n").map(l => l.replace(/^\s*\S{1,2}\s+/, "").replace(/^"|"$/g, "")) : [];
        /* ⚠ ONE git per 200 files, never one per file (2026-09-29): a slot with thousands of
           untracked files spawned thousands of `git hash-object` at once, and Servex's main
           thread sat at 100% inside spawn() — every agent message timed out. */
        const present = [];   // async, 200 at a time: 40,000 existsSync calls held the event loop
        for (let i = 0; i < files.length; i += 200){
            const batch = files.slice(i, i + 200);
            const here = await Promise.all(batch.map(file => fs.promises.access(path.join(slot.path, file)).then(() => true, () => false)));
            batch.forEach((file, j) => here[j] && present.push(file));
        }
        const hashes = {};
        for (let i = 0; i < present.length; i += 200){
            const chunk = present.slice(i, i + 200);
            const h = await this.git(slot.path, ["hash-object", "--", ...chunk]);
            if (h.ok) h.out.split("\n").forEach((hash, j) => { hashes[chunk[j]] = hash.trim(); });
        }
        const codes = out ? out.split("\n").map(l => l.slice(0, 2).trim()) : [];   // the porcelain code: "M" = a tracked file edited in place, "??" = new
        return files.map((file, i) => ({ file, hash: hashes[file] ?? "gone", code: codes[i] ?? "" }));
    }

    /* A dev server's own logs (page.jsonl, files.jsonl, the clarity flags) are its noise, never an
     * agent's work: a return treats them as clean and salvage leaves them out (node-reliability,
     * 2026-09-30: qf-6's salvage swept 233 of them into a branch; a slot with only these stayed leased). */
    static server_log(file){ return /(^|\/)(page|files)\.jsonl$/.test(file) || file === "public/framework/ai/board.jsonl" || file === ".claude/skills/clarity/flags.jsonl"; }

    /* GENERATED, BY RULE (the owner, 2026-11-04: session-links.jsonl and task-moves.jsonl, both machine-written, kept a slot held):
     * the named server logs, and any tracked *.jsonl edited in place. A NEW *.jsonl is a task's own and stays real. The rule is the same
     * one Worktrees.js noise() applies to removals. Never discarded unseen: aside() keeps the diff first. */
    static generated(d){ return Pool.server_log(d.file) || (/\.jsonl$/.test(d.file) && /^M+$/.test(d.code ?? "")); }

    async own_dirt(slot){
        return (await this.dirt(slot)).filter(d => !Pool.generated(d) && slot.baseline?.[d.file] !== d.hash);
    }

    /* Keep the diff of these tracked log files as a patch in .worktree-logs/ before they go back to HEAD. Returns the patch path or null. */
    aside(slot, files){
        files = files.filter(f => /\.jsonl$/.test(f));
        if (!files.length) return null;
        const out = path.join(this.main, ".worktree-logs", `${slot.id}-${stamp().slice(0, 10)}-logs-${Date.now()}.patch`);
        fs.mkdirSync(path.dirname(out), { recursive: true });
        const chunks = [];   // 100 paths a call stays under the Windows command line limit
        for (let i = 0; i < files.length; i += 100) chunks.push(execFileSync("git", ["-C", slot.path, "diff", "HEAD", "--", ...files.slice(i, i + 100)], { windowsHide: true, maxBuffer: 256 << 20 }));
        fs.writeFileSync(out, Buffer.concat(chunks));
        return out;
    }

    /* Baseline files back to exactly what HEAD holds (one not in HEAD is deleted). NEVER one git call per file, and never a
     * synchronous one (2026-10-25: `git show` per file, sync, 26,000 times for qf-7 and qf-5 froze Servex for 2 hours): the
     * paths are checked against HEAD ~100 per `git ls-tree`, then one `git checkout HEAD --pathspec-from-file` puts them all
     * back, index entry included (the old write left a staged deletion standing, so the dirty count never dropped). */
    async restore(slot, files){
        if (!files.length) return;
        const inHead = new Set();
        for (let i = 0; i < files.length;){
            let j = i, len = 0;
            while (j < files.length && j - i < 100 && len < 20000) len += files[j++].length + 1;
            const r = await this.git(slot.path, ["--literal-pathspecs", "ls-tree", "-z", "--name-only", "HEAD", "--", ...files.slice(i, j)]);
            if (!r.ok) throw new Error(`restore in ${slot.id}: git ls-tree failed: ${r.out}`);
            r.out.split("\0").filter(Boolean).forEach(f => inHead.add(f));
            i = j;
        }
        const keep = files.filter(f => inHead.has(f));
        if (keep.length){
            const list = path.join(os.tmpdir(), `lew42-pool-restore-${slot.id}-${process.pid}-${Date.now()}`);
            fs.writeFileSync(list, keep.join("\0") + "\0");
            const r = await this.git(slot.path, ["--literal-pathspecs", "checkout", "HEAD", `--pathspec-from-file=${list}`, "--pathspec-file-nul"]);
            fs.rmSync(list, { force: true });
            if (!r.ok) throw new Error(`restore in ${slot.id}: git checkout failed: ${r.out}`);
        }
        const away = files.filter(f => !inHead.has(f));
        for (let i = 0; i < away.length; i += 200) await Promise.all(away.slice(i, i + 200).map(f => fs.promises.rm(path.join(slot.path, f), { force: true })));
    }

    /* A slot whose tree was deleted wholesale (40,238 files qf-7, 2026-10-25: an interrupted `git worktree remove` or a salvage
     * killed between `add -A` and its commit leaves them gone or staged as deleted) is NOT work and is not walked file by file.
     * More than BROKEN files deleted against HEAD: the index goes back to HEAD (`reset`, the worktree untouched, so every real
     * edit and new file stays for the salvage) and everything missing is checked out in one call. Returns how many came back. */
    static BROKEN = 500;
    async heal_tree(slot){
        const gone = (await this.git(slot.path, ["diff", "--name-only", "--diff-filter=D", "-z", "HEAD"])).out.split("\0").filter(Boolean).length;
        if (gone <= Pool.BROKEN) return 0;
        const t0 = Date.now();
        const step = async args => { const r = await this.git(slot.path, args); if (!r.ok) throw new Error(`healing ${slot.id} stopped at git ${args[0]}: ${r.out}`); return r.out; };
        await step(["reset", "-q", "HEAD"]);
        const list = path.join(os.tmpdir(), `lew42-pool-heal-${slot.id}-${process.pid}-${Date.now()}`);
        const missing = await step(["ls-files", "-d", "-z"]);   // NUL-terminated; empty when the files are still on disk
        if (missing){
            fs.writeFileSync(list, missing);
            try { await step(["--literal-pathspecs", "checkout", `--pathspec-from-file=${list}`, "--pathspec-file-nul"]); }
            finally { fs.rmSync(list, { force: true }); }
        }
        this.say(`pool: ${slot.id} had ${gone} files deleted against HEAD (a broken tree, not work): put back in one call, ${((Date.now() - t0) / 1000).toFixed(1)} s`, { id: slot.id });
        return gone;
    }

    async identity(slot){
        if ((await this.git(slot.path, ["config", "user.name"])).out) return;
        for (const key of ["user.name", "user.email"]){
            const value = (await this.git(this.main, ["config", key])).out;
            if (value) await this.git(slot.path, ["config", key, value]);
        }
    }

    /* The page watcher, started from the slot's own root and pointed at the
     * slot's own server. Launched through PowerShell so it gets a HIDDEN console
     * its children inherit (worktree-up.mjs says why a bare detached node opens
     * windows). ⚠ health.mjs allows one copy per machine through a lock in the
     * temp dir, so each slot gets a temp dir of its own — or it would see the
     * owner's watcher and exit at once. */
    watch(slot){
        const tmp = path.join(os.tmpdir(), `lew42-pool-${slot.id}`);
        fs.mkdirSync(tmp, { recursive: true });
        const q = s => String(s).replaceAll("'", "''");
        const ps = `$env:HEALTH_BASE='http://127.0.0.1:${slot.port}'; $env:TEMP='${q(tmp)}'; $env:TMP='${q(tmp)}'; `
            + `$p = Start-Process -FilePath '${q(process.execPath)}' -ArgumentList 'Server/health-supervisor.mjs' -WorkingDirectory '${q(slot.path)}' -WindowStyle Hidden -PassThru; $p.Id`;
        return new Promise(resolve => execFile("powershell.exe", ["-NoProfile", "-Command", ps], { windowsHide: true, encoding: "utf8" }, (e, out) => {
            slot.watcher_pid = Number(String(out).trim()) || null;
            if (!slot.watcher_pid) this.say(`pool: ${slot.id} page watcher did not start: ${e?.message ?? out}`, { id: slot.id });
            resolve(slot.watcher_pid);
        }));
    }

    /* Starts the health watcher (and so its browser) for a slot that was just taken; in the background, never fails the take. */
    start_watcher(slot){
        this.watch(slot).then(() => this.save()).catch(e => this.say(`pool: ${slot.id} health watcher did not start: ${e.message}`, { id: slot.id }));
    }

    /* The page watcher for a taken slot (WorktreeWatch.js): a break in a page its holder edits reaches the holder in about 10 s. Never fails the pool. */
    page_watch(slot){
        this.page_unwatch(slot);
        try {
            const agents = this.servex?.agents, owner = slot.taken_by;
            if (!agents || !slot.port || !owner || owner === "unknown") return;
            const w = new WorktreeWatch({ id: slot.id, path: slot.path, port: slot.port, owner, main: this.main,
                task_dir: agents.task_dir_of?.(owner) ?? null, send: (to, text) => agents.send(to, text, { from: "worktree-watch" }) });
            this.page_watchers.set(slot.id, w.start());
        } catch (e) { this.say(`pool: ${slot.id} page watcher did not start: ${e.message}`, { id: slot.id }); }
    }

    page_unwatch(slot){
        this.page_watchers.get(slot.id)?.stop();
        this.page_watchers.delete(slot.id);
    }

    /* Kill a pid only while it is still the process we started. Windows reuses pids: on 2026-09-29
     * qf-4's recorded watcher pid (25792) had become whisper-server, and a blind taskkill /T would
     * have taken the owner's dictation down. `expect` is matched against its command line. */
    kill(pid, expect, slot = null){
        if (!pid) return;
        if (expect){
            const cmd = this.cmdline(pid);
            if (!cmd || !expect.test(cmd)) return cmd && this.say(`pool: pid ${pid} is no longer ours (${cmd.slice(0, 80)}) — not killed`);
        }
        try { execFileSync("taskkill", ["/PID", String(pid), "/T", "/F"], { windowsHide: true, stdio: "ignore" }); } catch {}
        if (slot?.path) this.servex?.lifecycle?.end_killed?.(slot.path, "reaped: the pool stopped it").catch(() => {});   // a /F kill skips the exit hooks: write the end lines of what died inside the tree
    }

    cmdline(pid){
        try { return execFileSync("powershell.exe", ["-NoProfile", "-Command", `(Get-CimInstance Win32_Process -Filter "ProcessId=${Number(pid)}").CommandLine`], { encoding: "utf8", windowsHide: true }).trim(); }
        catch { return ""; }
    }

    /* A slot's server is the cmd wrapper worktree-up.mjs launched, writing to .worktree-logs/<id>.log. */
    server_cmd(slot){ return new RegExp(String.raw`worktree-logs[\\/]` + slot.id + String.raw`\.log`, "i"); }

    alive(pid){
        try { return !!pid && process.kill(pid, 0); } catch { return false; }
    }

    async answers(url){
        try { return !!url && (await fetch(url, { signal: AbortSignal.timeout(3000) })).status === 200; } catch { return false; }
    }
}
