import fs from "fs";
import os from "os";
import path from "path";
import crypto from "crypto";
import express from "express";
import TaskDirs from "../../../Server/TaskDirs.mjs";
import DatedFiles from "../../../Server/DatedFiles.mjs";
import Ask from "../../../Server/Ask.mjs";
import TurnRefiner from "../../agents/TurnRefiner.js";
import Listed from "../../Listed.js";
import MCP from "../../MCP.js";

/* The remote MCP endpoint (POST /mcp/remote), behind a bearer token. It serves the SAME tool registry every local Claude
 * session gets (`servex.mcp`, read live, never copied) plus `ask_mastermind` on top; calls run as caller "voice-app".
 * Why and how to use it: public/framework/ux/Dictate/doc/voice-bridge.md. Reached through Server/Tunnel.mjs,
 * whose gateway forwards this one path and nothing else. */
export default class RemoteMCP {
    static SESSION = Symbol("caller session");   // intercept() -> the tool's ctx.session (see intercept)
    static PATH = "/mcp/remote";
    static DIR = path.join(process.env.LOCALAPPDATA ?? path.join(os.homedir(), "AppData", "Local"), "lew42", "servex");
    static TOKEN_FILE = path.join(RemoteMCP.DIR, "remote.token");
    static VERSION = "2025-03-26";
    // The one source of the voice-agent directives (the voice-mastermind skill must not copy them).
    /* ASK 3 (round 3, 2026-12-07): one short block per KIND of caller — detail moved to cloud-voice-agent.md,
     * which every block below points to. Measured the same night: the voice model forwarding to a stuck
     * session agent told the owner a fix was sent and a test was running when neither had started; a
     * finished cloud helper is the only thing that actually wakes the session agent mid-call (a timer wake
     * runs but speaks nothing, and the owner's own speech only reaches it at its next tool boundary) — so
     * the doorbell pattern in the session-agent and cloud-helper blocks is the one way to get news back
     * without waiting in silence or lying about what has happened. */
    static INSTRUCTIONS = [
        "If you are a cloud voice agent (no CLAUDE.md on your machine, not running in the monorepo), read `Servex/ext/remote/doc/cloud-voice-agent.md` with read_file before anything else.",
        "",
        "YOU ARE ONE OF THREE KINDS. Read only your own block.",
        "",
        "1) THE VOICE MODEL (your only agent tool is message_agent; no Servex tools, no Bash, no Agent tool): forward the owner's words to your session agent and say nothing else until it answers. NEVER tell the owner something was sent, started or is running unless a TOOL RESULT just said so — measured: a voice model told the owner a fix list was sent and a test was running when the session agent had done neither yet.",
        "",
        "2) THE SESSION AGENT (you have Agent, Bash and every Servex tool — this block is most of what follows). Call register_session ONCE, with a short title and WITHOUT `as`, to get your session id and your own caller name (`caller` in the response); pass `as: \"<that caller>\"` on EVERY later call, and give the SAME name to any cloud helper you spawn — the agents you spawn then report to you alone. Never call as the literal \"voice-app\" from a chat of your own: it is shared, and with no `conversation` it has no stored place (you get only the last 30 minutes). Also pass `conversation` on every call, alongside `as` — your own claude.ai conversation id, if you know it, so your place stays yours. On every `updates` call pass `after: \"<the next from your last updates answer>\"`. Call cloud_voice_log with the owner's exact words on every turn (measured: 0 owner_words lines logged on a whole night's calls once — the session agent must call it, nobody else can). Hand work to agents: list_agents shows who is running and on what; send_to_agent({id, text}) gives a running agent the next ask; spawn_agent({role, name, prompt}) starts one. Say in one sentence what you handed to whom, then keep talking — never wait in silence. YOU GET NO PUSH: nothing tells you when an agent you spawned finishes except a message in your inbox, read only through `updates`. Keep each of your OWN Servex calls under about 10 seconds — no long `wait_s` yourself, since your own turn must end for the call to keep going. Never block on an agent otherwise (wait_for_agent, ask_mastermind's wait — ask_mastermind is deprecated, use spawn_agent and send_to_agent instead). Never rely on a timer wake during a call: it runs, but speaks nothing. THE DOORBELL, to hear news back mid-call without a timer: arm ONE cloud helper (your own agent/subagent tool, not spawn_agent) with your caller name and the `next` from your last `updates` call, as its whole brief — see block 3. Its ending is what wakes you; when it does, call `updates({as, after})` yourself and speak the news.",
        "",
        "3) A CLOUD HELPER the session agent spawned for one narrow job: do ONLY that brief, nothing else, then stop. THE DOORBELL pattern, if that is your brief: loop `updates({as: \"<the session agent's caller>\", after: \"<the next it gave you>\", wait_s: 45})` until `count > 0`, then STOP — your ending is the bell; you do not report what arrived, the session agent reads it itself. Passing `after` means your polling never consumes a line the session agent still needs to see.",
        "",
        "/live/ is the owner's presentation screen (session agent only): it shows only what you and the owner are discussing right now, refined into structure, and you are its only author. Clear it first with item({path: \"/live/\", delta: {\"content\":{\"clear\":true}}}) when the topic changes, then show the new one with item({path: \"/live/\", call: \"content.add\", args: {type: \"part-card\", title, text}}). Never post heard or summary cards there.",
        "The owner's standing rule (2026-10-16): when the owner asks a question, put the answer on /live/ as a card first, then say \"take a look\" and keep the spoken reply to one or two sentences.",
        "Restarting Servex needs no question (the owner, 2026-11-06): it takes seconds and dev servers keep running. Do it between turns, never mid-sentence in a voice call, since it drops your own connection for a moment. Then check it came back (list_agents).",
        "One question at a time. Relay open items (things waiting on the owner) before the call ends.",
        "Where the owner is in the browser: `call({tool:\"focus\"})` answers {site, page, title, item} — the last page they navigated to and the last thing they clicked, not a history — so \"this mouse\" or \"here\" usually needs no question.",
    ].join("\n");
    // The bridge's listening tool (voice-bridge, 2026-11-01): a short long-poll on one ask's ticket. Remote route only.
    static HEAR = {
        name: "voice_hear",
        description: "Cloud voice agents: hear what the mastermind has said so far on an ask (its status, what it is doing, its first words, the answer). Returns the moment anything new arrives, or after wait_s (default 8, max 20). Every reply carries the whole state, so a call cut off by noise loses nothing. Leave ticket out for your latest ask.",
        inputSchema: { type: "object", properties: { ticket: { type: "string" }, wait_s: { type: "number", description: "Default 8, at most 20." } } },
    };
    // One generic door that never changes: the app approves it once, and any tool added later is reachable through it (doc/remote-tools.md).
    static CALL = MCP.CALL;   // the shared dispatcher's definition (Servex/MCP.js)
    // The ONE cloud-only voice tool (owner, 2026-10-19): the owner's verbatim prompt goes to the session log. Only this remote route lists it; local SDK agents never see it.
    static LOG = {
        name: "cloud_voice_log",
        description: "Cloud voice agents only: file the owner's exact words, verbatim, in your session log. Call it first when the owner speaks, before answering. Guide: Servex/ext/remote/doc/cloud-voice-agent.md",
        inputSchema: { type: "object", properties: { words: { type: "string", description: "The owner's exact words, verbatim; never paraphrase." } }, required: ["words"] },
    };
    static REGISTER_DESCRIPTION = "Cloud voice agents: call once at the start, with a short title, to get your session id (for session_summary and session_line). Guide: Servex/ext/remote/doc/cloud-voice-agent.md";
    static SESSIONS_FILE = "remote.sessions.json";
    static CALLER = "voice-app";
    static CALLERS_FILE = "remote.callers.json";   // ask 2: sid -> minted caller name
    static NAME_RE = /^voice-[a-z0-9]{4}$/;         // a minted name's own shape (CALLER itself is checked separately)
    static TOOL = {
        name: "ask_mastermind",
        description: "DEPRECATED (2026-11-06): use send_to_agent to an agent already on the project, or spawn_agent for a new one; their replies arrive through updates. This tool starts a separate voice-<id> mastermind session. Ask the project's mastermind (the AI that coordinates this codebase, an SDK agent on the owner's PC). It waits a few seconds: you get the answer, or a ticket with the mastermind's status and first words to say while it works (wait:false returns the ticket at once). The answer rides along on your next tool result, or call voice_hear. You are the voice agent: call this FIRST, before saying anything, then summarize the answer briefly for the owner (do not read it back), ask one question at a time, and relay open items. The mastermind replies verbosely, for you, not for the owner.",
        inputSchema: { type: "object", properties: { question: { type: "string", description: "What to ask." }, wait: { type: "boolean", description: "Default true (a few seconds). false returns a ticket at once." }, to: { type: "string", description: "Optional: ask this agent instead of your voice mastermind, e.g. vscode-mastermind." } }, required: ["question"] },
    };

    /* servex: needs .agents (send, list, registry_list, task_dir_for; watch, live: optional, for the bridge); root: repo root;
     * wait_ms: how long ask_mastermind waits before it returns a ticket (REMOTE_MCP_WAIT_MS, default 8 s; was 60 s) */
    constructor({ servex, root, router, token_file = RemoteMCP.TOKEN_FILE, wait_ms = Number(process.env.REMOTE_MCP_WAIT_MS) || 8000, late_ms = 1800000, target } = {}){
        Object.assign(this, { servex, root, token_file, wait_ms, late_ms, target });
        this.tickets = new Map();               // ticket -> what the mastermind has said so far on that ask (see ticket())
        this.turn_words = new Map();            // agent id -> its running turn's words, for heard_event's idle fallback
        this.listen();
        this.replies = path.join(path.dirname(token_file), "remote-replies");
        this.sessions_file = path.join(path.dirname(token_file), RemoteMCP.SESSIONS_FILE);
        this.sessions = this.load_sessions();   // session id -> { agent, dir, started, last }
        this.callers_file = path.join(path.dirname(token_file), RemoteMCP.CALLERS_FILE);
        this.callers = this.load_callers();     // sid -> { name, at } (ask 2: one minted name per connection)
        this.spawning = new Map();              // session id -> promise, so two first asks make one agent
        this.token = this.load_token();
        this.open = new Map();                  // "session:rpc id" -> the open ask's `used`, so notifications/cancelled can reach it
        this.sweep();                           // an answer written while Servex was down still reaches the inbox
        if (router) this.mount(router);
    }

    // random 32 bytes, written once, never logged
    load_token(){
        try { return fs.readFileSync(this.token_file, "utf8").trim(); } catch {}
        const token = crypto.randomBytes(32).toString("hex");
        fs.mkdirSync(path.dirname(this.token_file), { recursive: true });
        fs.writeFileSync(this.token_file, token, { mode: 0o600 });
        return token;
    }

    load_sessions(){
        try { return JSON.parse(fs.readFileSync(this.sessions_file, "utf8")); } catch { return {}; }
    }

    save_sessions(){
        try { fs.writeFileSync(this.sessions_file, JSON.stringify(this.sessions, null, 1)); } catch {}
    }

    load_callers(){
        try { return JSON.parse(fs.readFileSync(this.callers_file, "utf8")); } catch { return {}; }
    }

    save_callers(){
        try { fs.writeFileSync(this.callers_file, JSON.stringify(this.callers, null, 1)); } catch {}
    }

    // the literal "voice-app" default, or a minted `voice-<4 chars>` — never a sid, never anything a caller typed that isn't one of these shapes
    valid_name(s){ return typeof s === "string" && (s === RemoteMCP.CALLER || RemoteMCP.NAME_RE.test(s)); }

    mint_name(){
        const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
        let name;
        do { name = "voice-" + Array.from({ length: 4 }, () => chars[Math.floor(Math.random() * chars.length)]).join(""); }
        while (this.servex.external?.has?.(name));   // practically never collides; cheap to be sure
        return name;
    }

    /* ASK 2: which caller THIS call belongs to. `explicit` (the `as` argument, already stripped from the
     * tool's own arguments by the caller in `post()`) always wins, with no check against `sid` at all — a
     * cloud helper calling on its OWN connection, with the session agent's name as `as`, is honoured the
     * same as the session agent's own reconnect (round 3, 2026-12-07: "`as` from ANY connection is
     * honoured"). With no `as`: the small sid→name map's own entry for this sid, if `register_session` has
     * already minted one for it — so a later bare call on the SAME connection keeps that name. Otherwise
     * `voice-app`, the one shared default, UNCHANGED from before this date.
     *
     * FIXED SHAPE (parent review, 2026-12-07): a name is minted ONLY by `register_session` called with no
     * `id` (`intercept()`, below) — never by a bare call on an unseen sid. Minting on every unseen sid (the
     * first version of this) made ~65 new names a day (one per sid — 3,411 since 10/15 — not per
     * conversation), each opening its own External row AND its own cloud-voice session folder: hundreds of
     * empty records. A cloud caller already calls `register_session` once at the start, so that is the one
     * place a name is born. */
    caller_for(sid, explicit){
        if (this.valid_name(explicit)) return { name: explicit, fresh: false };
        return { name: this.callers[sid]?.name ?? RemoteMCP.CALLER, fresh: false };
    }

    mount(router){
        const p = RemoteMCP.PATH;
        // the token may ride in the path (/mcp/remote/<token>): the Claude app's connector dialog has no header field
        router.post([p, p + "/:token"], express.json({ limit: "256kb" }), (req, res) => this.post(req, res));
        router.all([p, p + "/:token"], (req, res) => res.status(405).set("Allow", "POST").end());
    }

    authed(req){
        const given = /^Bearer (.+)$/.exec(req.headers.authorization ?? "")?.[1] ?? req.params.token;
        if (!given) return false;
        const a = Buffer.from(given), b = Buffer.from(this.token);
        return a.length === b.length && crypto.timingSafeEqual(a, b);
    }

    async post(req, res){
        if (!this.authed(req)) return res.status(401).set("WWW-Authenticate", "Bearer").json({ error: "bearer token required" });
        let { id, method, params } = req.body ?? {};
        const ok = result => res.json({ jsonrpc: "2.0", id, result });
        const bad = (code, message) => res.json({ jsonrpc: "2.0", id, error: { code, message } });
        if (id === undefined){   // a notification (notifications/initialized, notifications/cancelled)
            if (method === "notifications/cancelled" && params?.requestId !== undefined){
                const u = this.open.get(`${req.headers["mcp-session-id"] || `voice-${TaskDirs.day(new Date())}`}:${params.requestId}`);
                if (u) u.cancel = true;
            }
            return res.status(202).end();
        }
        if (method === "initialize"){
            const sid = crypto.randomUUID();
            this.sessions[sid] = { agent: null, dir: null, started: new Date().toISOString(), last: new Date().toISOString() };
            this.save_sessions();
            res.set("Mcp-Session-Id", sid);
        }
        if (method === "initialize") return ok({ protocolVersion: params?.protocolVersion ?? RemoteMCP.VERSION, capabilities: { tools: {} }, serverInfo: { name: "lew42-remote", version: "1" }, instructions: RemoteMCP.INSTRUCTIONS });
        if (method === "ping") return ok({});
        if (method === "tools/list") return ok({ tools: this.tools() });
        if (method === "tools/call"){
            const header_sid = req.headers["mcp-session-id"] || `voice-${TaskDirs.day(new Date())}`;
            /* ASK 2 (round 2/3, fixed 2026-12-07): ONE NAME PER CALLER, not every claude.ai chat sharing
             * "voice-app" — but minted ONLY by `register_session` (inside `intercept()`), never by a bare
             * call on an unseen connection (that stays `voice-app`, unchanged). A top-level `as` (beside
             * `tool`/`args` on the `call` wrapper, or beside a direct tool's own arguments) names this caller
             * and always wins, from ANY connection, with no check it was ever told that name (round 3 — a
             * cloud helper watching the session agent's own inbox needs exactly this); stripped here so it
             * never reaches a tool's real arguments. With no `as`: the sid→name map's own entry, if
             * `register_session` already minted one for this connection, else `voice-app`. */
            const as = typeof params?.arguments?.as === "string" ? params.arguments.as : null;
            if (params?.arguments && "as" in params.arguments){ params = { ...params, arguments: { ...params.arguments } }; delete params.arguments.as; }
            const { name: caller } = this.caller_for(header_sid, as);
            /* ONE PLACE PER CONVERSATION, ON EVERY CALL (2026-12-10): a top-level `conversation` (the claude.ai
             * conversation id) is read on ANY tool, like `as`, and bound to this connection, so the hint, the
             * record and `updates` all key on it. `shared` marks the one name many chats call as: with no
             * conversation it has no stored place (External.read). */
            const taken = this.take_conversation(params);
            params = taken.params;
            if (taken.conversation && this.sessions[header_sid]?.conversation !== taken.conversation){
                (this.sessions[header_sid] ??= { agent: null, dir: null, started: new Date().toISOString(), last: null }).conversation = taken.conversation;
                this.save_sessions();
            }
            const conversation = this.sessions[header_sid]?.conversation ?? null, shared = caller === RemoteMCP.CALLER;

            params = this.intercept(params, header_sid, caller, as);
            if (params.done) return ok(this.ride(params.done, header_sid));
            if (params?.name === RemoteMCP.CALL.name){
                const { tool, args } = params.arguments ?? {};
                if (tool === "list" || !tool) return ok({ content: [{ type: "text", text: this.catalog(args?.name ?? args?.names) }] });
                if (tool === RemoteMCP.TOOL.name || tool === RemoteMCP.HEAR.name) params = { name: tool, arguments: args };
                // through the shared dispatcher (MCP.js dispatch), so bad args answer with the tool's own schema.
                // `gone`: same check voice_hear already uses — updates's wait_s stopgap reads it (ask 1, 2026-12-07).
                else try { return ok(this.after(tool, header_sid, await this.servex.mcp.call(RemoteMCP.CALL.name, { tool, args: args ?? {} }, { caller, conversation, shared, session: params[RemoteMCP.SESSION], gone: () => res.destroyed || !!res.socket?.destroyed }), args, caller)); }
                catch (e) { return bad(e.code ?? -32603, String(e.message || e)); }
            }
            if (params?.name === RemoteMCP.HEAR.name){
                    return ok({ content: [{ type: "text", text: JSON.stringify(await this.hear(params.arguments ?? {}, header_sid, () => res.destroyed || !!res.socket?.destroyed)) }] });
            }
            if (params?.name !== RemoteMCP.TOOL.name){
                // every other tool is the servex registry's own handler; the caller is this app, so writes say who made them
                try { return ok(this.after(params?.name, header_sid, await this.servex.mcp.call(params?.name, params?.arguments ?? {}, { caller, conversation, shared, session: params[RemoteMCP.SESSION], gone: () => res.destroyed || !!res.socket?.destroyed }), params?.arguments, caller)); }
                catch (e) { return bad(e.code ?? -32603, String(e.message || e)); }
            }
            const question = String(params.arguments?.question ?? "").trim().slice(0, 4000);
            if (!question) return bad(-32602, "question is required");
            const started = Date.now();
            let text;
            const sid = header_sid;   // one key for asks, voice_hear, ride and cancels (it was the UTC date here, the local date elsewhere)
            let used = {};
            used.wait = params.arguments?.wait !== false;
            used.to = typeof params.arguments?.to === "string" && params.arguments.to.trim() ? params.arguments.to.trim() : null;
            used.cancelled = () => used.cancel === true || res.destroyed || !!res.socket?.destroyed;   // the app cancelled or dropped the call: stop waiting, keep watching
            const key = `${sid}:${id}`;
            this.open.set(key, used);
            try { text = await this.ask(question, sid, used); } catch (e) { text = `could not reach the mastermind: ${e.message}`; }
            finally { this.open.delete(key); }
            this.log(question, Date.now() - started, sid, used.agent);
            return ok({ content: [{ type: "text", text }] });
        }
        return bad(-32601, "method not found");
    }

    /* What tools/list shows the claude.ai connector: Servex/Listed.js REMOTE plus cloud_voice_log (SERVEX_LIST_ALL=1: everything).
     * Every other tool still answers tools/call by name, and `call` reaches it (its description names them all). */
    tools(){
        const all = this.all_tools();
        if (Listed.all()) return all;
        const show = new Set([...Listed.remote(), RemoteMCP.LOG.name, RemoteMCP.CALL.name]), hidden = all.filter(t => !show.has(t.name)).map(t => t.name);
        return all.filter(t => show.has(t.name)).map(t => t.name !== RemoteMCP.CALL.name ? t
            : { ...t, description: `${t.description} Not listed here, reach them through call: ${hidden.join(", ")}.` });
    }

    // one line per tool, or the full definition of the named ones (call({tool: "list", args: {name}}))
    catalog(name){
        const all = this.all_tools().filter(t => t.name !== RemoteMCP.CALL.name);
        if (!name) return all.map(t => `${t.name}: ${MCP.first(t.description)}`).join("\n");
        const names = [].concat(name), found = all.filter(t => names.includes(t.name));
        return found.length ? JSON.stringify(found.map(t => ({ name: t.name, description: t.description, inputSchema: t.inputSchema })))
            : `Unknown tool: ${names.join(", ")}. call({tool: "list"}) lists every tool.`;
    }

    // ask 2 (round 2/3, 2026-12-07): every remote tool, `call` included, takes `as` — not honoured by the dispatched
    // tool itself (RemoteMCP strips it before dispatch, in post()), so it is injected onto every schema here, not
    // declared per-tool. "`as` from ANY connection is honoured" (round 3): no cross-check against who minted it.
    static AS_PROP = { as: { type: "string", description: "Your caller name: the `caller` register_session gave you (a `voice-xxxx`). Call register_session first WITHOUT `as` to get one; then the agents you spawn report to you alone. Keeps your inbox, place and record together across reconnects; a doorbell helper passes the session agent's own name. \"voice-app\" is the shared name of the owner's voice app: a text chat should not call as it." } };
    static CONV_PROP = { conversation: { type: "string", description: "Your claude.ai conversation id: pass it on EVERY call, beside `as`. It keeps your place in updates (and your session record) your own, never moved by another chat." } };

    /* The top-level `conversation` of a call, and the params with it removed wherever the tool does not declare
     * one itself (`updates`, `register_session` keep it). On the `call` wrapper it may sit beside `tool`/`args`
     * or inside `args`; a wrapped tool that declares it gets it copied into its own args. */
    take_conversation(params){
        const str = v => typeof v === "string" && v.trim() ? v.trim() : null;
        const declares = name => name === "register_session" || !!this.servex.mcp?.tools?.find?.(t => t.name === name)?.inputSchema?.properties?.conversation;
        const a = params?.arguments;
        if (!a || typeof a !== "object") return { params, conversation: null };
        if (params.name === RemoteMCP.CALL.name){
            const inner = str(a.args?.conversation), conversation = str(a.conversation) ?? inner;
            const args = { ...a }; delete args.conversation;
            if (args.args && typeof args.args === "object"){
                args.args = { ...args.args };
                if (!declares(args.tool)) delete args.args.conversation;
                else if (conversation) args.args.conversation = inner ?? conversation;
            }
            return { params: { ...params, arguments: args }, conversation };
        }
        const conversation = str(a.conversation);
        if (!("conversation" in a) || declares(params.name)) return { params, conversation };
        const args = { ...a }; delete args.conversation;
        return { params: { ...params, arguments: args }, conversation };
    }

    // the one registry (servex.mcp, read at call time so late registrations show up) with the remote door's own tools on top
    all_tools(){
        const own = [RemoteMCP.TOOL.name, RemoteMCP.CALL.name, RemoteMCP.LOG.name, RemoteMCP.HEAR.name], all = [RemoteMCP.TOOL, RemoteMCP.HEAR, RemoteMCP.CALL, RemoteMCP.LOG, ...(this.servex.mcp?.tools ?? []).filter(t => !own.includes(t.name))];
        return all.map(t => {
            const base = t.name === "register_session" ? { ...t, description: RemoteMCP.REGISTER_DESCRIPTION, inputSchema: { type: "object", properties: { title: { type: "string", description: "A short name for this conversation, e.g. live page; the session is filed as cloud-voice-<name>." }, cost: { type: "number", description: "Your own cost so far in USD, if you know it (optional)." }, conversation: { type: "string", description: "Your claude.ai conversation id (e.g. session_01...), if you know it: the record is keyed by it, so a long gap never splits one conversation (optional)." } } } } : t;
            return { ...base, inputSchema: { ...base.inputSchema, properties: { ...RemoteMCP.CONV_PROP, ...base.inputSchema?.properties, ...RemoteMCP.AS_PROP } } };
        });
    }

    /* Voice logging (doc/voice-logging.md): file cloud_voice_log words, log every call, and give a cloud
     * caller a session to write summaries to. Returns the params to dispatch, or { done } when the call is answered here. */
    intercept(params, sid, caller = RemoteMCP.CALLER, explicit = null){
        const name = params?.name;
        let args = { ...(params?.arguments ?? {}) };
        const inner = name === RemoteMCP.CALL.name ? args.tool : name;
        const target = name === RemoteMCP.CALL.name ? (args.args ??= {}) : args;
        let v = null;
        const registering = inner === "register_session" && !target.id;   // a cloud caller names its session here; a local agent passes an id
        /* ASK 2, the one place a name is MINTED (parent review, 2026-12-07): a cloud caller's own
         * register_session call, with NO explicit `as` at all (an `as: "voice-app"` on purpose stays
         * voice-app — it must not also mint) and no earlier mint already on file for this sid. Remembered
         * by sid, so a later bare call on the SAME connection (still no `as`) keeps using it
         * (`caller_for()`, above). */
        let minted = null;
        if (registering && !explicit && !this.callers[sid]){
            minted = this.mint_name();
            this.callers[sid] = { name: minted, at: new Date().toISOString() };
            this.save_callers();
            try { this.servex.external?.register?.({ id: minted, session_id: sid }); } catch (e) { console.error("remote-mcp: caller register:", e.message); }
            caller = minted;
        }
        if (registering && typeof target.title === "string" && target.title.trim()) (this.sessions[sid] ??= { agent: null, dir: null, started: new Date().toISOString(), last: null }).voice_name = target.title, this.save_sessions();
        if (registering && typeof target.conversation === "string" && target.conversation.trim()) (this.sessions[sid] ??= { agent: null, dir: null, started: new Date().toISOString(), last: null }).conversation = target.conversation.trim(), this.save_sessions();
        try { v = this.voice_session(sid, caller); } catch (e) { console.error("remote-mcp: voice session:", e.message); }
        if (v && registering && target.cost != null) this.set_cost(v, target.cost);
        this.record(v, inner, inner === RemoteMCP.LOG.name ? target.words : null, { tool: inner, args: target }, sid, caller);
        if (inner === RemoteMCP.LOG.name) return { done: { content: [{ type: "text", text: JSON.stringify({ ok: !!v && !!String(target.words ?? "").trim(), session: v?.id ?? null }) }] } };
        if (v && /^(session_summary|session_line|quick_fix)$/.test(inner) && !this.servex.sessions?.map?.[target.session]) target.session = v.id;
        if (v && registering){
            const note = minted
                ? `You are a cloud voice agent: use this session id for session_summary and session_line. Call cloud_voice_log with the owner's exact words first on every turn. You are ${minted}: pass as: "${minted}" on every later call — including to any cloud helper you spawn — so it keeps your inbox, place and record together. Guide: Servex/ext/remote/doc/cloud-voice-agent.md`
                : "You are a cloud voice agent: use this session id for session_summary and session_line. Call cloud_voice_log with the owner's exact words first on every turn. Guide: Servex/ext/remote/doc/cloud-voice-agent.md";
            return { done: { content: [{ type: "text", text: JSON.stringify({ ok: true, session: v.id, file: v.file, caller, note }) }] } };
        }
        // the record this call belongs to, in the tool's context (never its arguments, which the caller writes): a commit made through
        // the shell lands on it (Servex/files.js env_of, Server/git-hooks/CommitLog.mjs shell_caller). A symbol, so no JSON body can set it.
        return { ...params, arguments: args, [RemoteMCP.SESSION]: v ? { id: v.id, file: path.join(this.root, "public", v.file) } : null };
    }

    /* One folder per cloud voice conversation (per day until 2026-11-07; owner, 2026-10-19): sessions/YYYY/MM/DD/cloud-voice-<name>/session.jsonl,
     * dated the day it began, kind "cloud-voice-agent". <name> is the register_session title, else the record in use (below), else caller + date. It is a row in the Sessions store
     * (so session_summary and session_line work) with a hand-set `cost`, not a v-… folder. Guide: doc/cloud-voice-agent.md
     * ONE RECORD PER CONVERSATION, NOT PER DATE (2026-11-07): the app opens a new MCP connection every few calls (so `sid` names a
     * connection, not a conversation), so the caller's record in use is kept under CURRENT. A call on a connection with no title of its
     * own stays on that record while calls keep coming (under IDLE_MS apart), past midnight too; only a new title or a long gap opens
     * another. Two cloud chats at once still share one record: the server cannot tell them apart.
     * KEYED BY THE CONVERSATION (2026-11-08): a gap cannot tell one conversation from two, but the cloud agent knows its claude.ai id.
     * register_session({conversation}) binds that id to a record (under "conv:<id>"; with a title, the titled record, so an existing one
     * can be adopted); a call naming that id always goes back to it. A call naming none stays on the record in use only within IDLE_MS,
     * bound or not (2026-12-10; before, a bound record outlived every gap and caught weeks of unrelated bare calls).
     * ONE RECORD PER CALLER NAME (ask 2, round 2, 2026-12-07): the single `CURRENT` pointer below is now one PER CALLER
     * (`caller_key(caller)`, `"caller:voice-app"` for the default, unchanged for every pre-2026-12-07 record) — a named
     * caller's own conversation-continuity logic (title, conversation id, IDLE_MS) all still works exactly as before,
     * just scoped to that caller instead of shared by every claude.ai chat at once. */
    static CURRENT = "caller:voice-app";
    static IDLE_MS = 2 * 3600e3;   // the gaps between voice records, 10-20 to 11-07: 64 min (one chat past midnight), then 206 min and up
    caller_key(caller){ return `caller:${caller}`; }
    voice_session(sid, caller = RemoteMCP.CALLER){
        const store = this.servex.sessions;
        if (!store?.map) return null;   // Servex without its session layer: nowhere to file it, and no third store
        const ymd = TaskDirs.day().replaceAll("-", "");
        const slug = s => String(s).toLowerCase().replace(/^cloud-voice-?/, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
        const current_key = this.caller_key(caller);
        const titled = slug(this.sessions[sid]?.voice_name ?? ""), cur = this.sessions[current_key];
        const conv = this.sessions[sid]?.conversation ?? null, bound = conv ? this.sessions[`conv:${conv}`]?.id : null;
        /* A gap ends the record in use even when it is bound (2026-12-10): a call that names its conversation goes straight to
         * its own record (`bound`, below), so the exemption only ever caught calls that named NONE — measured, every bare
         * voice-app call for three weeks was filed in one 2026-11-19 conversation's record, and read its place. */
        const live = cur?.id && store.map[cur.id] && Date.now() - Date.parse(cur.last) < RemoteMCP.IDLE_MS;
        const app = `${slug(caller.replace(/^voice-/, "")) || "app"}-${ymd}`;
        const name = bound && store.map[bound] ? slug(bound) : titled || (conv ? (live && !cur.conversation ? slug(cur.id) : `${app}-${slug(conv).slice(-6)}`) : live ? slug(cur.id) : app);
        // an id the store already has keeps its own folder (the day it began): a later day's call must not open a second folder for it
        const id = `cloud-voice-${name}`, file = store.map[id]?.file ?? `${DatedFiles.url(DatedFiles.sessions.path(Date.now(), id))}session.jsonl`, home = file.replace(/session\.jsonl$/, ""), abs = path.join(this.root, "public", file);
        const now = new Date().toISOString(), moved = cur?.id !== id;
        this.sessions[current_key] = { id, last: now, conversation: conv ?? (moved ? null : cur?.conversation ?? null) };
        const bind = conv && this.sessions[`conv:${conv}`]?.id !== id;
        if (bind) this.sessions[`conv:${conv}`] = { id };
        if (bind || moved || !cur?.saved || Date.now() - Date.parse(cur.saved) > 60e3) this.sessions[current_key].saved = now, this.save_sessions();   // at most once a minute while it stays put
        else this.sessions[current_key].saved = cur.saved;
        if (!store.map[id]){
            const at = Date.now();
            store.map[id] = { id, home, file, kind: "cloud-voice-agent", caller, at, cost: null, visited: [], fast: null, smart: null, backing: { fast: null, smart: null } };
            store.save?.();
        }
        // The one creator (core/Session/SessionFolders.mjs create); `dir` because a cloud-voice id is not a session uuid. Line 1 only when it has no record.
        if (!fs.existsSync(abs)) DatedFiles.sessions.session_folders().create(id, { dir: path.dirname(abs), first: { session: { id, kind: "cloud-voice-agent", caller, at: Date.now() } } });
        this.point_caller(id, caller);
        return { id, file };
    }

    /* Children a named caller spawns take Agents.session_of(caller) as parent_session, so that row must name the
     * record being used now — generalized from the single hardcoded "voice-app" (ask 2, round 2, 2026-12-07). */
    point_caller(id, caller = RemoteMCP.CALLER){
        try {
            const ext = this.servex.external;
            if (!ext || ext.row(caller)?.session_id === id) return;
            ext.register({ id: caller, session_id: id });
        } catch (e) { console.error("remote-mcp: point caller:", e.message); }
    }

    // the voice agent has no SDK accounting: it may state its own cost by hand, on the row and as a line
    set_cost(v, usd){
        const n = Number(usd);
        if (!Number.isFinite(n)) return;
        const row = this.servex.sessions?.map?.[v.id];
        if (row){ row.cost = n; this.servex.sessions.save?.(); }
        fs.appendFileSync(path.join(this.root, "public", v.file), JSON.stringify({ cost: { usd: n, at: new Date().toISOString() } }) + "\n");
    }

    // a spawned agent is logged by code with its id and task dir (owner, 2026-10-19), read from the tool's own result
    after(tool, sid, result, args, caller = RemoteMCP.CALLER){
        result = this.hint(tool, result, sid, caller);
        if (tool !== "spawn_agent") return result;
        try {
            const v = this.voice_session(sid, caller), text = result?.content?.[0]?.text ?? "", j = JSON.parse(text);
            const id = j.id ?? j.agent?.id, dir = args?.task?.dir ?? j.task_dir ?? j.task?.dir ?? j.dir;
            if (v && id) fs.appendFileSync(path.join(this.root, "public", v.file), JSON.stringify({ spawned: { at: new Date().toISOString(), agent: id, task_dir: dir ?? null, caller } }) + "\n");
        } catch {}
        return result;
    }

    // catch-up.md item 1: when the cursor is behind, every other tool result says so in one line (nothing when nothing is new)
    // the pending check uses the SAME key `updates` would: the conversation bound to this connection, else the caller, and for the
    // shared caller with none, its 30-minute window (External.read) — so the hint never disagrees with what updates() finds
    hint(tool, result, sid, caller = RemoteMCP.CALLER){
        try {
            if (tool === "updates" || !result?.content) return result;
            result = this.ride(result, sid);
            const conversation = this.sessions[sid]?.conversation ?? null, placeless = caller === RemoteMCP.CALLER && !conversation;
            const n = this.servex.external?.ensure?.(caller)?.pending?.(caller, conversation, caller === RemoteMCP.CALLER) ?? 0;
            const text = placeless ? `${n} update${n === 1 ? "" : "s"} for ${caller} in the last 30 minutes: call updates. Pass conversation (your claude.ai conversation id) on every call to be told only what is new for you.`
                : `${n} new update${n === 1 ? "" : "s"} for you: call updates.`;
            if (n > 0) return { ...result, content: [...result.content, { type: "text", text }] };
        } catch {}
        return result;
    }

    // one line for the words (only cloud_voice_log passes any), one for every call (name + args hash): a call with no owner_words line before it is a visible gap
    record(v, tool, words, call, sid, caller = RemoteMCP.CALLER){
        if (!v) return;
        const abs = path.join(this.root, "public", v.file), at = new Date().toISOString();
        const text = words?.trim();
        try {
            if (text) fs.appendFileSync(abs, JSON.stringify({ owner_words: { at, words: text, caller } }) + "\n");
            // the same words as numbered sentences, split by code with secrets withheld (Server/Ask.mjs): the line the voice model writes, `re` = the words line's `at`
            // then the one refiner (TurnRefiner: the parts brief) adds the sections that cite them, in the background
            if (text){ const put = line => fs.appendFileSync(abs, JSON.stringify(line) + "\n"); Ask.write(text, "voice", at, put); TurnRefiner.refine(text, "voice", at, put).then(r => { if (r.ok === false) console.error("remote-mcp: turn refine:", r.why); }); }
            const hash = crypto.createHash("sha256").update(JSON.stringify(call.args ?? {})).digest("hex").slice(0, 12);
            fs.appendFileSync(abs, JSON.stringify({ tool_call: { at, tool, args_hash: hash, caller } }) + "\n");
        } catch (e) { console.error("remote-mcp: voice log write failed:", e.message); }
    }

    // REMOTE_MCP_TARGET / this.target / the file remote.target still override everything: one fixed agent for every session
    override(){
        let named = this.target ?? process.env.REMOTE_MCP_TARGET;
        try { named ??= fs.readFileSync(path.join(path.dirname(this.token_file), "remote.target"), "utf8").trim() || undefined; } catch {}
        return named;
    }

    // who answers while this connection's own mastermind waits at the spawn gate: REMOTE_MCP_FALLBACK or the file remote.fallback (e.g. vscode-mastermind)
    fallback(){
        let named = process.env.REMOTE_MCP_FALLBACK;
        try { named ??= fs.readFileSync(path.join(path.dirname(this.token_file), "remote.fallback"), "utf8").trim() || undefined; } catch {}
        return named;
    }

    // why an agent cannot answer yet: the spawn gate's reason while it is still in the gate's queue (Servex.js queued_entry), else null
    queued_why(id){
        const held = this.servex.agents?.queued_entry?.(id);
        return held ? (held.card?.()?.reason ?? "queued at the spawn gate") : null;
    }

    dir_of(id){
        const a = this.servex.agents;
        return a.task_dir_for(a.registry_list().find(r => r.id === id) ?? { id });
    }

    // the agent for this voice session: the stored one, else spawn it (once, even for two simultaneous first asks)
    // `to` (an ask's own target) wins; a mastermind queued at the spawn gate hands the ask to the fallback, if one is named
    async agent_for(sid, to){
        if (to) return { id: to, dir: this.dir_of(to) };
        const named = this.override();
        if (named) return { id: named, dir: this.dir_of(named) };
        const s = this.sessions[sid] ??= { agent: null, dir: null, started: new Date().toISOString(), last: null };
        let own;
        if (s.agent) own = { id: s.agent, dir: s.dir };
        else {
            if (!this.spawning.has(sid)) this.spawning.set(sid, this.spawn(sid, s).finally(() => this.spawning.delete(sid)));
            own = await this.spawning.get(sid);
        }
        const why = this.queued_why(own.id), fb = why && this.fallback();
        if (fb && fb !== own.id) return { id: fb, dir: this.dir_of(fb), routed: `${own.id} is waiting to start (${why}), so ${fb} answers` };
        return own;
    }

    // 1:1 — a fresh mastermind for this session, with a task dir under ai/sessions/YYYY/MM/DD/ and a card
    async spawn(sid, s){
        const short = sid.replace(/^voice-/, "").replace(/-/g, "").slice(0, 8);
        const now = new Date(), day = TaskDirs.day(now);
        const dir = DatedFiles.sessions.path(now, `voice-${short}`);
        const when = `${day} ${now.toTimeString().slice(0, 5)}`;
        let card;
        try { card = JSON.parse(await this.servex.cards.tools().find(t => t.name === "create_card").handler({ title: `Voice session ${when}`, type: "note", by: "remote-mcp" })).id; } catch {}
        const prompt = `Load the voice-mastermind skill first. You are the mastermind of voice session ${sid}. Your task dir is ${dir}/ (task.jsonl is already open)${card ? ` and your card is ${card}` : ""}. Each owner question arrives as a message: say one plain sentence first, before any tool call (it is streamed to the voice agent), then write the full answer to the reply file the message names; follow that message's wording. The gateway already writes the question and answer chat lines into your task.jsonl, so skip that part of the skill and log your own work (agents, decisions) there. Wait for the first question.`;
        const agent = this.servex.agents.spawn({ role: "mastermind", name: `voice-${short}`, prompt, model: "claude-opus-5-5", dormant_after: 600, permission_mode: "bypassPermissions", task: { dir, ...(card ? { card } : {}) } });
        Object.assign(s, { agent: agent.id, dir });
        this.save_sessions();
        return { id: agent.id, dir };
    }

    async ask(question, sid, used = {}){
        let { id, dir, routed } = await this.agent_for(sid, used.to);
        const qid = crypto.randomBytes(4).toString("hex");
        const out = path.join(this.replies, qid + ".txt");
        fs.mkdirSync(this.replies, { recursive: true });
        const t = this.ticket(qid, { sid, agent: id, routed, ahead: this.ahead(id) });
        // say first (voice-bridge): the sentence before the first tool call is streamed to the voice agent as it is written. Only a Servex
        // agent streams; a VS Code tab (reached through its inbox file) streams nothing, so it always writes the reply file.
        const streams = !!this.servex.agents?.live?.get?.(id);
        const answer = `the full answer for the voice agent, which will decide how to say it aloud: the answer first, then the context it needs to hold a conversation (what it is, where it lives, what is open, alternatives, a link or two); a few short paragraphs at most. Write it as plain text to ${out} (one file write)`;
        const msg = `The owner asks by voice (question ${qid}): "${question}"\n` + (streams
            ? `SAY FIRST: begin your reply with ONE plain sentence, before any tool call: the answer if you know it, else what you are doing and about how long. The voice agent hears it the moment you write it.\nThen, if more is needed, do it and write ${answer}. If your first sentence was the whole answer, skip the file.`
            : `Reply as soon as you can: write ${answer}. Always write the file, even for a one-sentence answer: it is the only way your answer reaches the voice agent.`);
        try { this.servex.agents.send(id, msg, { from: "owner (voice)" }); }
        catch (e) {
            // the stored agent was stopped on purpose or landed: this session gets a fresh one
            if (used.to || this.override() || !this.sessions[sid]) { this.tickets.delete(qid); throw e; }
            Object.assign(this.sessions[sid], { agent: null, dir: null });
            ({ id, dir, routed } = await this.agent_for(sid));
            Object.assign(t, { agent: id, routed, ahead: this.ahead(id) });
            this.servex.agents.send(id, msg, { from: "owner (voice)" });
        }
        used.agent = id;
        if (this.sessions[sid]) { this.sessions[sid].last = new Date().toISOString(); this.save_sessions(); }
        const file = dir ? path.resolve(this.root, dir, "task.jsonl") : null;
        const rel = dir ? path.relative(this.root, path.resolve(this.root, dir)).replace(/\\/g, "/") : null;
        const link = rel ? "/" + rel + "/" : "its task page";
        const chat = (from, text) => { if (file) try { fs.appendFileSync(file, JSON.stringify({ chat: { from, id: qid, text, at: new Date().toISOString() } }) + "\n"); } catch {} };
        chat("owner (voice)", question);
        used.ticket = qid;
        let sent = false;   // set once the answer is delivered anywhere (returned, or put in the inbox)
        const read = () => { try { return fs.existsSync(out) ? fs.readFileSync(out, "utf8").trim() : ""; } catch { return ""; } };
        // every answer goes to the inbox, returned or not: a call the app dropped can swallow what we return.
        // The answer is the reply file, else (once the turn has ended) the words the agent said: say-first may be the whole answer.
        const deliver = () => {
            const text = read() || (t.turn_done ? t.words.trim() : "");
            if (!text || sent) return null;
            sent = true;
            chat("voice-mastermind", text);
            this.give(qid, text);
            Object.assign(t, { answer: text, done: true });
            this.changed(t);
            return text;
        };
        t.deliver = deliver;   // the listener calls it when the agent's turn ends
        // keep watching after we stop waiting: the answer goes to the caller's inbox, which `updates` delivers
        const watch = () => {
            const until = Date.now() + this.late_ms;
            const tick = () => { if (deliver() || Date.now() > until) return; setTimeout(tick, 1000).unref?.(); };
            setTimeout(tick, 500).unref?.();
        };
        const ack = `the answer will arrive through updates (ticket ${qid}; the question is logged at ${link})`;
        if (used.wait === false){ watch(); return JSON.stringify({ ...this.view(t), note: ack }); }
        const until = Date.now() + this.wait_ms;
        while (Date.now() < until && !used.cancelled?.()){
            await this.until_change(t, Math.min(250, until - Date.now()));   // a stream event wakes it at once; the 250 ms tick reads the reply file
            const text = deliver() ?? (t.done ? t.answer : null);   // the listener may have finished the ticket first
            if (text) return this.mark(t), text;
        }
        watch();
        this.mark(t);
        const v = this.view(t);
        return `Not answered yet (ticket ${qid}). ${v.to} is ${v.status}.${v.first ? ` Its first words: "${v.first}"` : ""} Say that, keep talking; the answer rides along on your next tool result, or call voice_hear. (${ack})`;
    }

    /* THE BRIDGE (voice-bridge, 2026-11-01; plan: public/framework/ai/sessions/2026/10/20/session-e00f55c9/voice-bridge/plan.md).
     * One ticket per ask: what the agent has said so far. `first` is its text before its first tool call (the say-first sentence),
     * `words` all its text this ask, `doing` its latest tool, `rev` bumps on every change so voice_hear and ride() know what is new.
     * `ahead` counts the turns the agent must finish before this ask's own turn (the one running, plus messages queued before ours):
     * their words are about other work, so the ticket ignores them, and every turn end counts one off. */
    ticket(qid, { sid, agent, routed, ahead = 0 }){
        const now = Date.now();
        for (const [k, x] of this.tickets) if (now - x.at > this.late_ms) this.tickets.delete(k);
        const t = { id: qid, sid, agent, routed: routed ?? null, ahead, at: now, first: "", words: "", doing: null, tools: 0, answer: null, done: false, turn_done: false, rev: 0, heard: 0, rode: { first: 0, answer: false }, waiters: new Set() };
        this.tickets.set(qid, t);
        return t;
    }

    changed(t){ t.rev++; for (const w of [...t.waiters]) w(); }

    // resolves on the ticket's next change, after ms, or when gone() says the caller hung up
    until_change(t, ms, gone){
        return new Promise(res => {
            let tm, iv;
            const w = () => { clearTimeout(tm); clearInterval(iv); t.waiters.delete(w); res(); };
            t.waiters.add(w);
            tm = setTimeout(w, Math.max(0, ms));
            if (gone) iv = setInterval(() => { if (gone()) w(); }, 250);
        });
    }

    // the honest state of one ask, in words the voice agent can say
    view(t){
        const why = this.queued_why(t.agent), row = why ? null : this.servex.agents?.live?.get?.(t.agent);
        const status = t.stopped && !t.answer ? "stopped before answering" : t.done ? "done" : why ? `waiting to start: ${why}` : t.doing ? `working (${t.doing})` : row?.state === "working" ? "working" : row ? `${row.state}: the question is queued for it` : "asked";
        return { ticket: t.id, to: t.agent, status, routed: t.routed, first: t.first.trim() || null, answer: t.answer, done: t.done, seconds: Math.round((Date.now() - t.at) / 100) / 10 };
    }

    // what this caller has now been told: ride() only repeats what is new
    mark(t){ t.heard = t.rev; t.rode = { first: t.first.trim().length, answer: !!t.answer }; }

    // turns an agent must finish before a message sent now is answered: the running one plus every message already waiting.
    // `queue.kinds` gains one entry per message sent and loses one per turn end (Agents.js, AgentQueue.push and Agent.emit), so it
    // also counts messages already handed to the Claude process, which `queue.items` no longer holds. If the count is ever high
    // (a priority message jumped the queue), heard_event's idle fallback gives the ask the last turn's words.
    ahead(id){
        const a = this.servex.agents?.live?.get?.(id);
        if (a?.state !== "working") return 0;
        return a.queue?.kinds?.length || 1 + (a.queue?.items?.length ?? 0);
    }

    // the open tickets of an agent, oldest first: its stream belongs to the oldest ask it has not finished
    open_for(agent_id){ return [...this.tickets.values()].filter(t => t.agent === agent_id && !t.done); }

    // agents.watch is the host's one seam for every agent event (Sessions.listen wraps it the same way)
    listen(){
        const agents = this.servex?.agents;
        if (typeof agents?.watch !== "function") return;
        const watch = agents.watch.bind(agents);
        agents.watch = (event, agent) => {
            watch(event, agent);
            try { this.heard_event(event, agent); } catch (e){ console.error("remote-mcp: bridge:", e.message); }
        };
    }

    heard_event(event, agent){
        if (event.nested || !this.tickets.size || !["delta", "tool", "result"].includes(event.type)) return;
        const open = this.open_for(agent?.id);
        if (!open.length) return;
        const t = open.find(x => !x.ahead);   // the oldest ask whose turn has come; asks still behind other turns ignore this one
        const turn = this.turn_words.get(agent.id) ?? { first: "", words: "", tools: 0 };   // this turn's words, whoever they belong to
        this.turn_words.set(agent.id, turn);
        if (event.type === "result"){
            this.turn_words.delete(agent.id);
            const behind = open.filter(x => x.ahead);   // every ask still waiting: a turn ahead of each of them just ended
            if (t && event.stopped) Object.assign(t, { done: true, stopped: true }), this.changed(t);   // cut off mid-turn: closed, and its partial words are not an answer
            // the turn's words go to the oldest open ask only; a later ask the same turn answered arrives by its reply file
            else if (t) for (const x of open) if (!x.ahead && (x === t || x.words)){ x.turn_done = true; x.deliver?.() || this.changed(x); }
            for (const x of behind) x.ahead--;
            // idle fallback: the agent has nothing left to run, so an ask still counting turns was over-counted and this last turn was its own
            const left = agent.state === "working" ? [] : behind;
            if (left.length && !event.stopped) Object.assign(left[0], { ahead: 0, first: turn.first, words: turn.words, tools: turn.tools, turn_done: true }), left[0].deliver?.() || this.changed(left[0]);
            for (const x of left) x.ahead = 0;
            return;
        }
        if (event.type === "delta"){ if (!turn.tools) turn.first += event.text; turn.words += event.text; }
        if (event.type === "tool") turn.tools++;
        if (!t) return;
        t.turn_done = false;   // a new turn: its words are not an answer until it ends
        if (event.type === "delta"){ if (!t.tools) t.first += event.text; t.words += event.text; return this.changed(t); }
        if (event.type === "tool"){ t.tools++; t.doing = `${String(event.name).replace(/^mcp__\w+__/, "")} ${event.input ?? ""}`.trim().slice(0, 80); return this.changed(t); }
    }

    /* voice_hear: a short long-poll on one ticket (default: this connection's latest). Returns at the first change, at wait_s,
     * or when the app hangs up; every reply carries the whole state, so a call cut off by noise loses nothing. */
    async hear({ ticket, wait_s } = {}, sid, gone){
        const t = ticket ? this.tickets.get(String(ticket)) : [...this.tickets.values()].filter(x => x.sid === sid).at(-1);
        if (!t) return { ok: false, error: ticket ? `no open ask with ticket ${ticket} (answers older than 30 minutes are in updates)` : "no ask yet on this connection" };
        const ms = Math.min(20, Math.max(0, Number(wait_s ?? 8))) * 1000, seen = t.heard, start = Date.now();
        if (t.rev === seen && !t.done) await this.until_change(t, ms, gone);
        if (!t.done) t.deliver?.();   // a reply file written since the last tick
        this.mark(t);
        return { ok: true, ...this.view(t), new: t.rev !== seen, waited_ms: Date.now() - start };
    }

    // answers ride along: any tool result on the remote route carries what an open ask of this connection said since the caller last heard
    ride(result, sid){
        if (!result?.content || !sid) return result;
        const lines = [];
        for (const t of this.tickets.values()){
            if (t.sid !== sid) continue;
            const first = t.first.trim();
            if (t.answer && !t.rode.answer) lines.push(`Answer from ${t.agent} (ticket ${t.id}): ${t.answer}`);
            else if (!t.answer && first.length > t.rode.first) lines.push(`${t.agent} so far (ticket ${t.id}, ${this.view(t).status}): "${first}"`);
            else continue;
            this.mark(t);
        }
        return lines.length ? { ...result, content: [...result.content, { type: "text", text: lines.join("\n") }] } : result;
    }

    /* Put an answer in the caller's inbox (from voice-mastermind, reply_to = ticket) and mark its reply file delivered. */
    give(qid, text){
        try {
            if (!this.servex.external?.ensure) return false;   // Servex without its inbox layer
            this.servex.external.ensure(RemoteMCP.CALLER).deliver(RemoteMCP.CALLER, text, { from: "voice-mastermind", reply_to: qid });
            fs.writeFileSync(path.join(this.replies, qid + ".delivered"), new Date().toISOString());
            return true;
        } catch (e) { console.error("remote-mcp: answer to inbox:", e.message); return false; }
    }

    /* At boot: any remote-replies/<qid>.txt with no <qid>.delivered marker goes to the inbox once. The first sweep only marks
     * what already exists (answers from before this change were handled by the old code), so nothing old is replayed. */
    sweep(){
        try {
            if (!this.servex.external?.ensure || !fs.existsSync(this.replies)) return;
            const sentinel = path.join(this.replies, ".swept"), first = !fs.existsSync(sentinel);
            for (const f of fs.readdirSync(this.replies)){
                const m = /^(.+)\.txt$/.exec(f);
                if (!m) continue;
                const qid = m[1], mark = path.join(this.replies, qid + ".delivered"), file = path.join(this.replies, f);
                if (fs.existsSync(mark)) continue;
                if (first || Date.now() - fs.statSync(file).mtimeMs > 86400000){ fs.writeFileSync(mark, first ? "before-sweep" : "stale"); continue; }
                const text = fs.readFileSync(file, "utf8").trim();
                if (text) this.give(qid, text);
            }
            if (first) fs.writeFileSync(sentinel, new Date().toISOString());
        } catch (e) { console.error("remote-mcp: sweep:", e.message); }
    }

    // one line per call, never the token
    log(question, ms, session, agent){
        const line = JSON.stringify({ remote_mcp: { who: "owner (voice)", tool: "ask_mastermind", what: question.slice(0, 200), at: new Date().toISOString(), ms, session, agent } }) + "\n";
        try { fs.appendFileSync(path.join(this.root, "public/framework/ai/log.jsonl"), line); } catch {}
    }
}
