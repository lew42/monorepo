// node Servex/ext/remote/RemoteMCP.test.mjs — gateway on a private port, a fake agent host, plain HTTP calls
import fs from "fs";
import os from "os";
import path from "path";
import assert from "assert";
import { fileURLToPath } from "url";
import express from "express";
import RemoteMCP from "./RemoteMCP.js";
import MCP from "../../MCP.js";
import { page_tools } from "../../agents/page_tools.js";
import FileTools from "../../files.js";
import ImageTool from "../../ImageTool.js";
import zlib from "zlib";
import External from "../../agents/External.js";

const root = fs.mkdtempSync(path.join(os.tmpdir(), "remote-test-"));
fs.mkdirSync(path.join(root, "public/framework/ai"), { recursive: true });
const token_file = path.join(root, "state", "remote.token");
const spawned = [], sent = [], seen = [];
let slow_ms = 0;
const mcp = new MCP({ router: express.Router() });   // the REAL registry class; the real page tools and one marker tool go in through its own seam
for (const tool of page_tools()) mcp.tool(tool);
for (const tool of FileTools.tools()) mcp.tool(tool);
for (const tool of ImageTool.tools()) mcp.tool(tool);
mcp.tool({ name: "spawn_agent", description: "t", handler: () => JSON.stringify({ id: "mastermind-x", state: "working" }) });
mcp.tool({ name: "whoami_test", description: "test", handler: (a, ctx) => (seen.push(a), `caller=${ctx.caller}`) });
const servex = {
    mcp,
    sessions: { map: {}, save(){} },
    cards: { tools: () => [{ name: "create_card", handler: async () => JSON.stringify({ ok: true, id: "2026/10/15/voice" }) }] },
    agents: {
        registry_list: () => spawned.map(a => ({ id: a.id, task_dir: a.dir })),
        task_dir_for: row => spawned.find(a => a.id === row.id)?.dir ?? null,
        spawn(spec){
            const id = `mastermind-${spec.name}-${spawned.length}`;
            fs.mkdirSync(path.join(root, spec.task.dir), { recursive: true });
            fs.writeFileSync(path.join(root, spec.task.dir, "task.jsonl"), "{}\n");
            assert.equal(spec.role, "mastermind"); assert.equal(spec.dormant_after, 600);
            spawned.push({ id, dir: spec.task.dir });
            return { id };
        },
        send(id, text){
            sent.push(id);
            const out = /to (\S+\.txt)/.exec(text)[1];
            if (slow_ms) setTimeout(() => fs.writeFileSync(out, `late answer from ${id}`), slow_ms);   // slow_ms: the answer misses the wait window
            else fs.writeFileSync(out, `answer from ${id}`);
        },
    },
};
const make = () => {
    const app = express(); const gw = new RemoteMCP({ servex, root, router: app, token_file, wait_ms: 3000 });
    return new Promise(r => { const srv = app.listen(0, "127.0.0.1", () => r({ gw, srv, url: `http://127.0.0.1:${srv.address().port}${RemoteMCP.PATH}/${gw.token}` })); });
};
const live_dir = "live-test-" + process.pid;   // page_add writes under the repo public/, so a throwaway page stands in for /live/
let { gw, srv, url } = await make();
// ASK 2 (round 2, 2026-12-07): every `tools/call` now names a caller — this whole file predates that, and tests
// "voice-app" behaviour throughout, so `as: "voice-app"` is injected here by default (the ONE central chokepoint
// every call in this file goes through) rather than touching every one of its call sites. `no_as: true` opts a
// call out, for the new ask-2 block below that deliberately tests minting on a fresh, unnamed connection.
const rpc = async (body, sid, { no_as = false } = {}) => {
    if (body?.method === "tools/call" && !no_as){
        const args = body.params?.arguments ?? {};
        if (!("as" in args)) body = { ...body, params: { ...body.params, arguments: { ...args, as: "voice-app" } } };
    }
    const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json", ...(sid ? { "mcp-session-id": sid } : {}) }, body: JSON.stringify({ jsonrpc: "2.0", ...body }) });
    return { sid: r.headers.get("mcp-session-id"), json: await r.json() };
};
const ask = (q, sid) => rpc({ id: 2, method: "tools/call", params: { name: "ask_mastermind", arguments: { question: q } } }, sid).then(r => r.json.result.content[0].text);
const chats = agent => fs.readFileSync(path.join(root, spawned.find(a => a.id === agent).dir, "task.jsonl"), "utf8").split("\n").filter(l => l.includes('"chat"')).map(l => JSON.parse(l).chat);

const s1 = (await rpc({ id: 1, method: "initialize", params: {} })).sid;
const s2 = (await rpc({ id: 1, method: "initialize", params: {} })).sid;
assert.ok(s1 && s2 && s1 !== s2, "initialize returns a distinct session id");
{ const { default: R } = await import("./RemoteMCP.js"); assert.ok(/NO PUSH/.test(R.INSTRUCTIONS) && /Never block on an agent/.test(R.INSTRUCTIONS) && /`conversation` on every call/.test(R.INSTRUCTIONS), "cloud agents are told: no push, pull updates every turn, never block"); }
{ const { default: R } = await import("./RemoteMCP.js"); assert.ok(R.INSTRUCTIONS.includes("send_to_agent") && R.INSTRUCTIONS.includes("spawn_agent") && R.INSTRUCTIONS.includes("updates") && /ask_mastermind is deprecated/.test(R.INSTRUCTIONS), "voice-agent directives are in INSTRUCTIONS: hand off with spawn_agent/send_to_agent, read updates, ask_mastermind deprecated"); }

const [a1, a2] = await Promise.all([ask("one", s1), ask("two", s1)]);   // simultaneous first asks: one agent
assert.equal(spawned.length, 1, "two simultaneous asks in one session spawn one agent");
assert.equal(chats(spawned[0].id).length, 4, "both chat pairs are in the agent's task.jsonl");
assert.match(a1 + a2, /answer from mastermind-voice-/);

await ask("three", s2);
assert.equal(spawned.length, 2, "a second session spawns a second agent");
await ask("day one");
await ask("day two");
assert.equal(spawned.length, 3, "no session id: one day agent");
assert.ok(spawned[2].dir.includes(`voice-${new Date().toISOString().slice(0, 10).replace(/-/g, "").slice(0, 8)}`) || spawned[2].dir.includes("voice-"), "day agent dir");

srv.close();
const before = spawned.length, first_agent = gw.sessions[s1].agent;
({ gw, srv, url } = await make());   // simulated restart: a new gateway reloads remote.sessions.json
assert.equal(gw.sessions[s1].agent, first_agent, "sessions reload from disk");
await ask("after restart", s1);
assert.equal(spawned.length, before, "same session routes to the same agent after a restart");
assert.equal(sent.at(-1), first_agent);

gw.target = "mastermind-fixed";   // override beats everything
await ask("override", s1);
assert.equal(sent.at(-1), "mastermind-fixed");

const log = fs.readFileSync(path.join(root, "public/framework/ai/log.jsonl"), "utf8").trim().split("\n").map(l => JSON.parse(l).remote_mcp);
assert.ok(log.every(l => l.session && l.agent), "every log line names session and agent");
assert.ok(!JSON.stringify(log).includes(gw.token), "token never logged");
// the remote route LISTS a few tools (Servex/Listed.js REMOTE + cloud_voice_log) and answers every registered one; calls are attributed to voice-app
{
    const tools = (await rpc({ id: 5, method: "tools/list" })).json.result.tools, list = tools.map(t => t.name);
    assert.ok(list.includes("call") && list.includes("cloud_voice_log") && list.includes("item"), "call, cloud_voice_log and item are listed");
    assert.ok(!list.includes("ask_mastermind") && !list.includes("page_add") && !list.includes("whoami_test"), "deprecated and unlisted tools are hidden");
    assert.ok(list.length <= 11, `about ten tools listed, got ${list.length}`);
    assert.equal(new Set(list).size, list.length, "no duplicates");
    assert.match(tools.find(t => t.name === "call").description, /page_add.*whoami_test|whoami_test.*page_add/, "call's description names the hidden tools");
    const call = (name, args) => rpc({ id: 6, method: "tools/call", params: { name, arguments: args } });
    const catalog = (await call("call", { tool: "list" })).json.result.content[0].text;
    assert.ok(/^ask_mastermind: /m.test(catalog) && /^page_add: /m.test(catalog), "call list names every tool, one line each");
    assert.match((await call("call", { tool: "list", args: { name: "page_add" } })).json.result.content[0].text, /"inputSchema"/, "call list with a name gives that schema");
    const bad = (await call("call", { tool: "write_file", args: {} })).json.result;
    assert.ok(bad.isError && /missing/.test(bad.content[0].text) && /Its schema:/.test(bad.content[0].text), "bad args through call answer with the schema: " + bad.content[0].text);
    assert.equal((await call("whoami_test", {})).json.result.content[0].text, "caller=voice-app");
    assert.equal((await call("nope_tool", {})).json.error.code, -32602, "unknown tool is an error");
    const text = r => r.json.result.content[0].text;
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ft-"));
    const w = JSON.parse(text(await call("write_file", { root: dir, path: "a/b.txt", content: "one two" })));
    assert.ok(w.ok);
    assert.ok(JSON.parse(text(await call("edit_file", { root: dir, path: "a/b.txt", old_string: "two", new_string: "2" }))).ok);
    assert.equal(JSON.parse(text(await call("read_file", { root: dir, path: "a/b.txt" }))).text, "one 2");
    assert.ok(JSON.parse(text(await call("glob", { root: dir, pattern: "**/*.txt" }))).matches.includes("a/b.txt"));
    assert.deepEqual(JSON.parse(text(await call("list_dir", { root: dir }))).entries, ["a/"]);
    assert.equal(JSON.parse(text(await call("write_file", { root: dir, path: "x.jsonl", content: "{}" }))).ok, false, "jsonl write refused");
    const sh = JSON.parse(text(await call("shell", { root: dir, command: "echo hi" })));
    assert.ok(sh.ok && sh.stdout.trim() === "hi" && sh.exit_code === 0, "shell runs");
    const who = JSON.parse(text(await call("shell", { root: dir, command: 'echo "$SERVEX_SESSION_ID"' }))).stdout.trim();
    assert.ok(/^cloud-voice-/.test(who), "the shell names its caller's record for the git hooks (CommitLog.shell_caller): " + who);
    assert.equal(JSON.parse(text(await call("shell", { command: "sleep 5", timeout_s: 0.3 }))).timed_out, true, "timeout kills");
    assert.equal(text(await call("call", { tool: "whoami_test", args: {} })), "caller=voice-app", "generic call dispatches");
    fs.rmSync(dir, { recursive: true, force: true });
    const file = path.join(fileURLToPath(new URL("../../../public/" + live_dir + "/page.jsonl", import.meta.url)));
    try {
        const out = JSON.parse((await call("page_add", { path: `/${live_dir}/`, item: { type: "part-card", title: "Hello", text: "from the voice app" } })).json.result.content[0].text);
        assert.ok(out.ok, "page_add through the remote route succeeds");
        const add = JSON.parse(fs.readFileSync(file, 'utf8').trim().split(/\r?\n/)[0]).content.add;
        assert.equal(add.title, "Hello"); assert.equal(add.by, "voice-app");
    } finally { fs.rmSync(path.dirname(file), { recursive: true, force: true }); }
}
// voice logging: owner_words is in every schema, stripped before dispatch, filed by code; every call leaves a line
{
    const tools = (await rpc({ id: 7, method: "tools/list" })).json.result.tools;
    assert.ok(tools.some(t => t.name === "cloud_voice_log") && tools.every(t => !t.inputSchema.properties?.owner_words), "one cloud_voice_log tool; no owner_words on any other schema");
    const first = RemoteMCP.INSTRUCTIONS.split(/\r?\n/)[0];
    assert.ok(first.includes("doc/cloud-voice-agent.md") && first.length < 220, "one short pointer line to the guide at the top");
    const sid = (await rpc({ id: 1, method: "initialize", params: {} })).sid;
    const call = (name, args) => rpc({ id: 8, method: "tools/call", params: { name, arguments: args } }, sid);
    const reg = JSON.parse((await call("register_session", { title: "Live Page!", cost: 1.5 })).json.result.content[0].text);
    assert.ok(reg.ok && reg.session === "cloud-voice-live-page", "named from the title");
    assert.equal(servex.sessions.map[reg.session].cost, 1.5, "cost on the store row");
    seen.length = 0;
    await call("whoami_test", { x: 1 });
    const logged = JSON.parse((await call("cloud_voice_log", { words: "make it blue, please" })).json.result.content[0].text);
    assert.ok(logged.ok && logged.session === "cloud-voice-live-page", "cloud_voice_log files the words");
    await call("cloud_voice_log", { words: "via the tool, twice" });
    await call("whoami_test", {});
    await call("call", { tool: "whoami_test", args: {} });
    assert.equal(seen.length, 3, "cloud_voice_log is answered here, never dispatched to the registry");
    await call("spawn_agent", { task: { dir: "public/framework/ai/x" } });
    const lines = fs.readFileSync(path.join(root, "public", reg.file), "utf8").trim().split(/\r?\n/).map(l => JSON.parse(l));
    assert.ok(reg.file.endsWith("/cloud-voice-live-page/session.jsonl"), "folder named cloud-voice-<name>"); assert.equal(lines[0].session.kind, "cloud-voice-agent");
    assert.ok(lines.some(l => l.spawned?.agent === "mastermind-x" && l.spawned.task_dir), "a spawn is logged with agent id and task dir"); assert.equal(lines[0].session.caller, "voice-app");
    const words = lines.filter(l => l.owner_words).map(l => l.owner_words.words);
    assert.deepEqual(words, ["make it blue, please", "via the tool, twice"], "words filed verbatim, one line per call");
    const turns = lines.filter(l => l.refined);
    assert.equal(turns.length, 2, "each words line leaves ONE refined line of raw sentences (Server/Ask.mjs), the voice-app channel");
    assert.ok(turns.every((t, i) => t.refined.re === lines.filter(l => l.owner_words)[i].owner_words.at && t.refined.via === "voice" && t.refined.by === "code" && t.refined.sentences[0].n === 1 && Array.isArray(t.refined.sections)), "re = the words line at; via voice; sentences numbered from 1");
    assert.equal(turns[0].refined.sentences.map(x => x.text).join(" "), "Make it blue, please.", "split by code");
    assert.equal(lines.find(l => l.cost).cost.usd, 1.5, "cost line");
    // the app reconnects every few calls: a new connection with no title stays on the record in use (one record per conversation, past midnight too)
    const other = (await rpc({ id: 1, method: "initialize", params: {} })).sid;
    const cont = JSON.parse((await rpc({ id: 9, method: "tools/call", params: { name: "register_session", arguments: {} } }, other)).json.result.content[0].text);
    assert.equal(cont.session, "cloud-voice-live-page", "a reconnect without a title continues the conversation's record, not a new dated one");
    assert.equal(cont.file, reg.file, "in the same folder");
    gw.sessions[RemoteMCP.CURRENT].last = new Date(Date.now() - RemoteMCP.IDLE_MS - 1000).toISOString();   // a long silence: the next call is a new conversation
    const later = (await rpc({ id: 1, method: "initialize", params: {} })).sid;
    const dflt = JSON.parse((await rpc({ id: 9, method: "tools/call", params: { name: "register_session", arguments: {} } }, later)).json.result.content[0].text);
    assert.match(dflt.session, /^cloud-voice-app-[0-9]{8}$/, "after a long gap, default name = caller + date");
    // a record from an earlier day keeps its folder: the store's row decides where it lives, never today's date
    servex.sessions.map["cloud-voice-old-chat"] = { id: "cloud-voice-old-chat", file: "/framework/ai/sessions/2026/10/01/cloud-voice-old-chat/session.jsonl" };
    const named = (await rpc({ id: 1, method: "initialize", params: {} })).sid;
    const old = JSON.parse((await rpc({ id: 9, method: "tools/call", params: { name: "register_session", arguments: { title: "old chat" } } }, named)).json.result.content[0].text);
    assert.equal(old.file, "/framework/ai/sessions/2026/10/01/cloud-voice-old-chat/session.jsonl", "a known id is filed in its own folder, not a second one today");
    // keyed by the claude.ai conversation id (2026-11-08): a title adopts a record, a bound record outlives any gap, another id gets its own
    const reg_on = async args => { const c = (await rpc({ id: 1, method: "initialize", params: {} })).sid; return JSON.parse((await rpc({ id: 9, method: "tools/call", params: { name: "register_session", arguments: args } }, c)).json.result.content[0].text); };
    const adopt = await reg_on({ title: "old chat", conversation: "session_01AAA" });
    assert.equal(adopt.session, "cloud-voice-old-chat", "a title with a conversation id binds that id to the titled (existing) record");
    gw.sessions[RemoteMCP.CURRENT].last = new Date(Date.now() - 10 * RemoteMCP.IDLE_MS).toISOString();   // hours of silence
    assert.match((await reg_on({})).session, /^cloud-voice-app-[0-9]{8}$/, "a long gap ends even a bound record for a call that names no conversation (2026-12-10: one 11-19 record caught every bare call for three weeks)");
    assert.equal((await reg_on({ conversation: "session_01AAA" })).session, "cloud-voice-old-chat", "the same id finds its record");
    const b = await reg_on({ conversation: "session_01BBBxyz" });
    assert.match(b.session, /^cloud-voice-app-[0-9]{8}-bbbxyz$/, "another conversation id opens its own record");
    assert.equal((await reg_on({ conversation: "session_01AAA" })).session, "cloud-voice-old-chat", "and the first id still goes back to its own");
    assert.equal(gw.sessions["conv:session_01BBBxyz"].id, b.session, "the binding is kept with the connections (saved in remote.sessions.json)");
    delete gw.sessions[RemoteMCP.CURRENT];   // the cases below start a fresh conversation
    const calls = lines.filter(l => l.tool_call).map(l => l.tool_call);
    assert.ok(calls.length >= 6 && calls.every(c => c.args_hash.length === 12), "every call logged with a hash (a call with no words line before it is the gap)");
}
// `updates`: a cursor per caller over the caller's inbox (External.updates); a scratch folder stands in for Servex's home
{
    let rows = {};
    const ext = new External({ servex: { mcp, agents: { live: new Map() } } });
    ext.reg = () => ({ read: () => rows, save: r => { rows = r; } });
    ext.file = id => path.join(root, "inbox", `${id}.jsonl`); ext.cursor_file = id => path.join(root, "inbox", `${id}.cursor`);
    fs.mkdirSync(path.join(root, "inbox"), { recursive: true });
    ext.tool(); servex.external = ext;
    const call = (name, args) => rpc({ id: 7, method: "tools/call", params: { name, arguments: args } }).then(r => r.json.result.content);
    const add = n => fs.appendFileSync(ext.file("voice-app"), Array.from({ length: n }, (_, i) => JSON.stringify({ text: "m" + i })).join("\n") + "\n");
    const up = async args => JSON.parse((await call("updates", args))[0].text);
    assert.equal((await up({ conversation: "conv-main" })).count, 0, "nothing new: empty (and this connection is now bound to conv-main, so the bare calls below keep its place)");
    // children of the voice app hang under today's cloud voice record: opening it points voice-app's registry session_id at it
    {
        rows["voice-app"] = { id: "voice-app", kind: "external", state: "external", session_id: "voice-20261019-live-page", keep: "me" };
        const session_of = id => ext.reg().read()[id]?.session_id ?? null;   // Agents.session_of's registry branch (Agents.js:66); importing Agents needs the SDK package
        assert.equal(session_of("voice-app"), "voice-20261019-live-page", "before: the stale October id");
        const sid = (await rpc({ id: 1, method: "initialize", params: {} })).sid;
        await rpc({ id: 9, method: "tools/call", params: { name: "whoami_test", arguments: {} } }, sid);
        const today = session_of("voice-app");
        assert.match(today, /^cloud-voice-app-[0-9]{8}/, "a dated cloud-voice id, not the October one");
        assert.ok(servex.sessions.map[today], "and it is a row in the Sessions store");
        assert.equal(session_of("voice-app"), today, "after: session_of(voice-app) is today's record");
        assert.equal(rows["voice-app"].keep, "me", "nothing else in the row changes");
        const child = { parent: "voice-app" };
        if (child.parent && child.parent_session === undefined) child.parent_session = session_of(child.parent);
        assert.equal(child.parent_session, today, "a child spawned after gets that parent_session (Agents.register's rule)");
    }
    assert.ok(ext.has("voice-app"), "the caller is registered so follow can address it");
    add(3);
    assert.equal((await call("whoami_test", {})).at(-1).text, "3 new updates for you: call updates.", "hint when behind");
    assert.equal((await up({ peek: true })).count, 3, "peek reads");
    assert.equal((await up({ peek: true })).count, 3, "peek does not advance");
    const first = await up({ raw: true });
    assert.deepEqual(first.updates.map(u => u.text), ["m0", "m1", "m2"]); assert.equal(first.more, false);
    assert.equal((await up({})).count, 0, "cursor advanced");
    assert.equal((await call("whoami_test", {})).length, 1, "no hint when caught up");
    add(60);
    const page1 = await up({ raw: true }); assert.equal(page1.count, 50); assert.equal(page1.more, true, "capped at 50 with more");
    const page2 = await up({ raw: true }); assert.equal(page2.count, 10); assert.equal(page2.more, false); assert.equal(page2.updates[0].text, "m50", "second page continues");
    fs.appendFileSync(ext.file("voice-app"), '{"text":"half'); assert.equal((await up({})).count, 0, "an unfinished line waits");
    fs.writeFileSync(ext.file("voice-app"), ""); fs.writeFileSync(ext.cursor_file("voice-app"), "0");   // fresh inbox for the async-ask cases
    gw.target = undefined; gw.wait_ms = 600; slow_ms = 1500;
    // 1) the answer lands after the wait window: the call says so, the answer reaches the inbox and the chat log
    const timed = await ask("slow one", s1);
    assert.match(timed, /arrive through updates/, "a timed-out ask says the answer will come through updates");
    assert.equal((await up({})).count, 0, "nothing yet");
    await new Promise(r => setTimeout(r, 1800));
    const late = (await up({})).updates;
    assert.equal(late.length, 1, "the late answer is in the inbox");
    assert.match(late[0].text, /^late answer from /); assert.equal(late[0].from, "voice-mastermind"); assert.ok(late[0].reply_to, "reply_to is the question id");
    assert.ok(chats(gw.sessions[s1].agent).some(c => c.from === "voice-mastermind" && c.id === late[0].reply_to), "the late answer has its chat line");
    // 2) wait:false returns a ticket at once; the answer arrives through updates
    const t0 = Date.now();
    const r = await rpc({ id: 9, method: "tools/call", params: { name: "ask_mastermind", arguments: { question: "no wait", wait: false } } }, s1);
    const ticket = JSON.parse(r.json.result.content[0].text);
    assert.ok(Date.now() - t0 < 400 && ticket.ticket && /updates/.test(ticket.note), "wait:false returns a ticket at once");
    await new Promise(r => setTimeout(r, 2200));
    const got = (await up({})).updates;
    assert.equal(got.length, 1); assert.equal(got[0].reply_to, ticket.ticket, "the ticket matches the delivered answer");
    // 3) a notifications/cancelled stops the wait at once; the answer still reaches updates
    gw.wait_ms = 3000; slow_ms = 1500;
    const t1 = Date.now();
    const pending = rpc({ id: 77, method: "tools/call", params: { name: "ask_mastermind", arguments: { question: "cancel me" } } }, s1);
    await new Promise(r => setTimeout(r, 300));
    const note = await fetch(url, { method: "POST", headers: { "content-type": "application/json", "mcp-session-id": s1 }, body: JSON.stringify({ jsonrpc: "2.0", method: "notifications/cancelled", params: { requestId: 77 } }) });
    assert.equal(note.status, 202);
    const cancelled = (await pending).json.result.content[0].text;
    assert.ok(Date.now() - t1 < 1400 && /arrive through updates/.test(cancelled), "a cancelled ask stops waiting before the answer exists");
    assert.equal(gw.open.size, 0, "the open-call map is cleaned up");
    await new Promise(r => setTimeout(r, 2000));
    const canc = (await up({})).updates;
    assert.equal(canc.length, 1, "the cancelled ask's answer is in the inbox"); assert.match(canc[0].text, /^late answer from /);
    // 4) a quick answer is returned in the call AND put in the inbox (a dropped call can swallow the returned one)
    slow_ms = 0;
    const quick = await ask("fast", s1);
    assert.match(quick, /^answer from /);
    const inbox = (await up({})).updates;
    assert.equal(inbox.length, 1, "an answer returned in time is also in the inbox");
    assert.equal(inbox[0].text, quick); assert.ok(inbox[0].reply_to && inbox[0].from === "voice-mastermind");
    // 5) the boot sweep: a reply file with no delivered marker goes to the inbox once; marked and stale files are skipped
    const rd = gw.replies;
    gw.sweep();   // first sweep marks what exists (and writes the sentinel) without delivering
    assert.equal((await up({})).count, 0, "the first sweep replays nothing old");
    fs.writeFileSync(path.join(rd, "feedbeef.txt"), "written while Servex was down");
    fs.writeFileSync(path.join(rd, "oldold01.txt"), "two days old");
    const two_days = new Date(Date.now() - 2 * 86400000); fs.utimesSync(path.join(rd, "oldold01.txt"), two_days, two_days);
    gw.sweep(); gw.sweep();
    const swept = (await up({})).updates;
    assert.equal(swept.length, 1, "exactly one swept answer: a marker stops a second delivery, a stale file is skipped");
    assert.equal(swept[0].text, "written while Servex was down"); assert.equal(swept[0].reply_to, "feedbeef");
    assert.ok(fs.existsSync(path.join(rd, "feedbeef.delivered")), "delivery is marked");

    // SHARED NAME, NO CONVERSATION (2026-12-10): a bare voice-app call has no stored place — it reads the last 30 minutes and moves nothing
    {
        const old_at = new Date(Date.now() - 3 * 3600e3).toISOString(), now_at = new Date().toISOString();
        fs.writeFileSync(ext.file("voice-app"), ["o0", "o1"].map(t => JSON.stringify({ from: "idle-minion", text: t, at: old_at })).join("\n") + "\n"
            + ["r0", "r1", "r2"].map(t => JSON.stringify({ from: "minion-tts", text: t, at: now_at })).join("\n") + "\n");
        const map0 = JSON.stringify(ext.load_cursors("voice-app"));
        const bare = async (args = {}) => { const s = (await rpc({ id: 1, method: "initialize", params: {} })).sid; return JSON.parse((await rpc({ id: 7, method: "tools/call", params: { name: "updates", arguments: args } }, s)).json.result.content[0].text); };
        const b1 = await bare();
        assert.deepEqual(b1.updates.map(u => u.text), ["r0", "r1", "r2"], "a cold bare call gets the last 30 minutes, never the older backlog");
        assert.match(b1.note, /shared by every chat/, "and is told why, and what to pass");
        assert.deepEqual((await bare()).updates.map(u => u.text), ["r0", "r1", "r2"], "a second chat's bare call still sees them: the first read consumed nothing");
        assert.equal((await bare({ after: b1.next })).count, 0, "after: next pages on from exactly there");
        fs.appendFileSync(ext.file("voice-app"), JSON.stringify({ from: "minion-tts", text: "r3", at: now_at }) + "\n");
        assert.deepEqual((await bare({ after: b1.next })).updates.map(u => u.text), ["r3"], "and sees the next line, with no place stored");
        assert.equal(JSON.stringify(ext.load_cursors("voice-app")), map0, "no bare read wrote any cursor — conv-main's place is untouched");
        // a conversation named at the TOP of any call (here the `call` wrapper) is its own place, starting at now
        const s = (await rpc({ id: 1, method: "initialize", params: {} })).sid;
        const wrapped = args => rpc({ id: 7, method: "tools/call", params: { name: "call", arguments: { tool: "updates", args, conversation: "conv-x" } } }, s).then(r => JSON.parse(r.json.result.content[0].text));
        assert.equal((await wrapped({})).count, 0, "a new conversation starts at now, not at the 30-minute window");
        fs.appendFileSync(ext.file("voice-app"), JSON.stringify({ from: "minion-tts", text: "r4", at: now_at }) + "\n");
        seen.length = 0;
        const hinted = await rpc({ id: 7, method: "tools/call", params: { name: "whoami_test", arguments: { conversation: "conv-x" } } }, s);
        assert.equal(hinted.json.result.content.at(-1).text, "1 new update for you: call updates.", "the hint counts this conversation's own place");
        assert.ok(!("conversation" in seen[0]), "a top-level conversation is stripped from a tool that does not declare one");
        assert.deepEqual((await wrapped({})).updates.map(u => u.text), ["r4"], "conv-x reads only what arrived after it started");
        const cold = (await rpc({ id: 1, method: "initialize", params: {} })).sid;
        assert.match((await rpc({ id: 7, method: "tools/call", params: { name: "whoami_test", arguments: {} } }, cold)).json.result.content.at(-1).text, /^5 updates for voice-app in the last 30 minutes: .*Pass conversation/, "a bare connection's hint says it is a window, and what to pass");
        // a reply from a child spawned by conv-y (stamped by Agents.conversation_of) reaches conv-y's place, not conv-x's
        ext.deliver("voice-app", "for y", { from: "minion-y", conversation: "conv-y" });
        ext.deliver("voice-app", "for all", { from: "owner" });
        assert.deepEqual((await wrapped({})).updates.map(u => u.text), ["for all"], "conv-x is passed over another chat's child's reply");
        const sy = (await rpc({ id: 1, method: "initialize", params: {} })).sid;
        const y = r => rpc({ id: 7, method: "tools/call", params: { name: "updates", arguments: { conversation: "conv-y", ...r } } }, sy).then(r => JSON.parse(r.json.result.content[0].text));
        assert.ok((await y({})).missed.some(m => m.from === "minion-y"), "conv-y's first call is told about its own child's reply (missed)");
        assert.ok(!(await y({ peek: true })).missed?.some?.(m => m.from === "minion-x"), "and never about another chat's");
        assert.ok((await bare()).updates.some(u => u.text === "for y"), "a placeless read cannot tell chats apart: it sees every line of its window");
    }

    // STEP 1 — one place per conversation (the owner, 2026-11-09): the cursor key is `conversation`, not just the caller
    {
        fs.writeFileSync(ext.file("voice-app"), ""); fs.writeFileSync(ext.cursor_file("voice-app"), "0");
        fs.rmSync(ext.cursors_file("voice-app"), { force: true });
        let c_next = 0;
        const addc = n => { fs.appendFileSync(ext.file("voice-app"), Array.from({ length: n }, () => JSON.stringify({ from: "mastermind-a", text: "c" + (c_next++) })).join("\n") + "\n"); };
        addc(2);   // c0, c1 — already in the inbox before either conversation key below has ever called
        const a0 = await up({ conversation: "conv-a" });
        assert.equal(a0.count, 0, "a BRAND NEW conversation key starts at now, not the backlog");
        assert.ok(Array.isArray(a0.missed) && a0.missed.length === 1 && a0.missed[0].count === 2, "…but is told what it missed, digested (c0+c1, one sender)");
        addc(1);   // c2
        const a1 = await up({ conversation: "conv-a", raw: true });
        assert.deepEqual(a1.updates.map(u => u.text), ["c2"], "conversation a now reads only what arrived after IT started");
        const b0 = await up({ conversation: "conv-b" });
        assert.equal(b0.count, 0, "conversation b is also new: it starts at now too, missing nothing conv-a already read");
        addc(1);   // c3
        const b1 = await up({ conversation: "conv-b", raw: true });
        assert.deepEqual(b1.updates.map(u => u.text), ["c3"], "conversation b sees exactly what arrived after it started");
        const a2 = await up({ conversation: "conv-a", raw: true });
        assert.deepEqual(a2.updates.map(u => u.text), ["c3"], "conversation a's own place was never moved by b's read — it also gets c3, once, independently");
    }
    // STEP 3 — every line by default (ask 5, 2026-12-07), `latest: true` for one row per sender
    {
        fs.writeFileSync(ext.file("voice-app"), ""); fs.writeFileSync(ext.cursor_file("voice-app"), "0");
        fs.rmSync(ext.cursors_file("voice-app"), { force: true });
        // warm both keys on the still-empty inbox, so they are no longer "brand new" once the real lines below land —
        // a brand-new key starts at now and would otherwise treat these lines as backlog it skips (step 1's own rule)
        await up({ conversation: "conv-digest" }); await up({ conversation: "conv-raw" }); await up({ conversation: "conv-digest-old" });
        fs.appendFileSync(ext.file("voice-app"), [
            { from: "minion-a", text: "first" }, { from: "minion-a", text: "second" }, { from: "minion-b", text: "hello" }
        ].map(l => JSON.stringify(l)).join("\n") + "\n");
        const r = await up({ conversation: "conv-raw" });
        assert.equal(r.count, 3, "count is every raw line read either way");
        assert.equal(r.updates.length, 3, "every line is the default now, uncompacted");
        const d = await up({ conversation: "conv-digest", latest: true });
        assert.equal(d.updates.length, 2, "latest:true collapses to the newest line per sender");
        assert.deepEqual(d.updates.map(u => u.text).sort(), ["hello", "second"], "the newest per sender, not the first");
        const senders = new Map(d.digest.map(r => [r.from, r]));
        assert.equal(senders.get("minion-a").count, 2); assert.equal(senders.get("minion-a").latest.text, "second");
        assert.equal(senders.get("minion-b").count, 1);
        const old_way = await up({ raw: false, conversation: "conv-digest-old" });
        assert.equal(old_way.updates.length, 2, "the old `raw: false` spelling still asks for the one-row-per-sender view");
    }
    // STEP 2 — a followed log is read at `updates` time, not pushed to the inbox
    {
        const repo_root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
        const follow_rel = "Servex/agents/tmp-follow-test.jsonl", follow_abs = path.join(repo_root, follow_rel);
        fs.writeFileSync(follow_abs, JSON.stringify({ by: "minion-x", log: { msg: "step 1 done" } }) + "\n");
        ext.servex.follow = { list: id => id === "voice-app" ? [{ agent: "voice-app", path: follow_rel }] : [] };
        try {
            const f0 = await up({ conversation: "conv-f", raw: true });
            assert.equal(f0.count, 0, "a followed file's EXISTING content is not replayed on the first read of it");
            fs.appendFileSync(follow_abs, JSON.stringify({ by: "minion-x", log: { msg: "step 2 done" } }) + "\n");
            const before = fs.readFileSync(ext.file("voice-app"), "utf8");
            const f1 = await up({ conversation: "conv-f", raw: true });
            assert.equal(f1.count, 1, "the followed file's new line arrives through updates");
            assert.equal(f1.updates[0].path, follow_rel); assert.equal(f1.updates[0].agent, "minion-x");
            assert.equal(f1.updates[0].line.log.msg, "step 2 done");
            assert.equal(fs.readFileSync(ext.file("voice-app"), "utf8"), before, "…and never lands in the inbox file itself (Follow.flush's own external skip)");
            const f2 = await up({ conversation: "conv-f", raw: true });
            assert.equal(f2.count, 0, "nothing left to read a second time");
            // fix B: a line with no `by` is tagged agent:null, never the FOLLOWER's own id ("voice-app")
            fs.appendFileSync(follow_abs, JSON.stringify({ log: { msg: "no by field" } }) + "\n");
            const f3 = await up({ conversation: "conv-f", raw: true });
            assert.equal(f3.updates[0].agent, null, "no `by` on the line — agent is null, not the follower's own id");
            // fix B: a `of`-tailed sub (a parent tailing a child) applies worth_waking — "other" lines dropped, state/pointer kept, tagged as the CHILD (`of`), not the follower
            ext.servex.follow = { list: id => id === "voice-app" ? [{ agent: "voice-app", path: follow_rel, of: "minion-child" }] : [] };
            fs.appendFileSync(follow_abs, JSON.stringify({ decision: "picked option a" }) + "\n" + JSON.stringify({ complete: {} }) + "\n");
            const f4 = await up({ conversation: "conv-f", raw: true });
            assert.equal(f4.count, 1, "the `decision` line is `other`-kind and dropped by worth_waking; only `complete` (state) survives");
            assert.equal(f4.updates[0].agent, "minion-child", "tagged as the CHILD being tailed, not the follower (\"voice-app\")");
            // the truncated/replaced branch (External.js:200-ish): a followed file shrinks below the stored offset — catch up, resend nothing old
            fs.writeFileSync(follow_abs, "");   // a fresh file, own conversation key below, so an earlier scenario's offset in this same file never interferes
            ext.servex.follow = { list: id => id === "voice-app" ? [{ agent: "voice-app", path: follow_rel }] : [] };
            await up({ conversation: "conv-trunc" });   // warm the key while the file is empty
            fs.appendFileSync(follow_abs, JSON.stringify({ by: "minion-t", n: "a" }) + "\n" + JSON.stringify({ by: "minion-t", n: "b" }) + "\n");
            const f5 = await up({ conversation: "conv-trunc", raw: true });
            assert.equal(f5.count, 2, "both lines of the file arrive, bringing the offset up to its current end");
            fs.writeFileSync(follow_abs, JSON.stringify({ by: "minion-t", n: "x" }) + "\n");   // truncated: shorter than the offset conv-trunc had reached
            const f6 = await up({ conversation: "conv-trunc", raw: true });
            assert.equal(f6.count, 0, "a shrunk file is never read from its old (now out-of-range) offset — nothing old is resent");
            fs.appendFileSync(follow_abs, JSON.stringify({ by: "minion-t", n: "y" }) + "\n");
            const f7 = await up({ conversation: "conv-trunc", raw: true });
            assert.equal(f7.count, 1, "and a real new line appended after the truncation arrives normally");
            assert.equal(f7.updates[0].line.n, "y", "not \"x\" — the catch-up point was the truncated file's new end, not its start");
            // the half-written last line (the `nl === -1` break): an unfinished trailing line waits, arrives whole once the rest lands
            fs.writeFileSync(follow_abs, ""); await up({ conversation: "conv-half" });   // warm a fresh key on the empty file
            fs.appendFileSync(follow_abs, JSON.stringify({ by: "minion-h", text: "whole" }) + "\n" + '{"by":"minion-h","text":"cut off');   // no closing brace, no newline
            const h0 = await up({ conversation: "conv-half", raw: true });
            assert.equal(h0.count, 1, "only the complete line arrives; the unfinished trailing one waits");
            assert.equal(h0.updates[0].line.text, "whole");
            fs.appendFileSync(follow_abs, '"}' + "\n");   // the rest of the cut-off line lands
            const h1 = await up({ conversation: "conv-half", raw: true });
            assert.equal(h1.count, 1, "the line that was half-written arrives now, whole, not split and not lost");
            assert.equal(h1.updates[0].line.text, "cut off");
        } finally { fs.rmSync(follow_abs, { force: true }); delete ext.servex.follow; }
    }
    // fix A — a followed burst bigger than the remaining budget: nothing lost, nothing repeated
    {
        const repo_root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
        const follow_rel = "Servex/agents/tmp-follow-budget.jsonl", follow_abs = path.join(repo_root, follow_rel);
        fs.writeFileSync(follow_abs, "");
        ext.servex.follow = { list: id => id === "voice-app" ? [{ agent: "voice-app", path: follow_rel }] : [] };
        try {
            await up({ conversation: "conv-budget" });   // warm the key while the file is empty, so its first read starts at 0 new bytes, not "now"
            fs.appendFileSync(follow_abs, Array.from({ length: 60 }, (_, i) => JSON.stringify({ by: "minion-y", n: i })).join("\n") + "\n");
            const p1 = await up({ conversation: "conv-budget", raw: true, cap: 50 });
            assert.equal(p1.count, 50, "the first page is capped at 50, same as the inbox");
            assert.equal(p1.more, true, "and says there is more");
            assert.deepEqual(p1.updates.map(u => u.line.n), Array.from({ length: 50 }, (_, i) => i), "lines 0..49, in order");
            const p2 = await up({ conversation: "conv-budget", raw: true, cap: 50 });
            assert.equal(p2.count, 10, "the second page picks up exactly where the first one's budget stopped");
            assert.equal(p2.more, false);
            assert.deepEqual(p2.updates.map(u => u.line.n), Array.from({ length: 10 }, (_, i) => i + 50), "lines 50..59, not one lost, not one repeated");
        } finally { fs.rmSync(follow_abs, { force: true }); delete ext.servex.follow; }
    }
    // review note 3 — the inbox alone fills `cap` (budget 0 for the follow): `more` must still say true when a followed file has unread bytes
    {
        const repo_root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
        const follow_rel = "Servex/agents/tmp-follow-zero-budget.jsonl", follow_abs = path.join(repo_root, follow_rel);
        fs.writeFileSync(follow_abs, "");
        ext.servex.follow = { list: id => id === "voice-app" ? [{ agent: "voice-app", path: follow_rel }] : [] };
        try {
            await up({ conversation: "conv-zero" });   // warm both the inbox key and the follow key while both are empty
            fs.writeFileSync(ext.file("voice-app"), ""); fs.writeFileSync(ext.cursor_file("voice-app"), "0");
            const map = ext.load_cursors("voice-app");
            map["conv-zero"].offset = 0;   // so the inbox alone supplies the full cap below
            ext.save_cursors("voice-app", map);
            fs.appendFileSync(ext.file("voice-app"), JSON.stringify({ from: "x", text: "inbox line" }) + "\n");
            fs.appendFileSync(follow_abs, JSON.stringify({ by: "minion-z", n: 0 }) + "\n");   // unread, but the inbox fills cap:1 first
            const z = await up({ conversation: "conv-zero", raw: true, cap: 1 });
            assert.equal(z.count, 1, "cap:1 is filled by the inbox line alone, none of the budget left for the follow");
            assert.equal(z.more, true, "…but `more` still says true: the followed file has an unread line, not reading it does not mean there is none");
            const z2 = await up({ conversation: "conv-zero", raw: true });
            assert.equal(z2.count, 1, "and the next call reads it, untouched");
            assert.equal(z2.updates[0].line.n, 0);
        } finally { fs.rmSync(follow_abs, { force: true }); delete ext.servex.follow; }
    }
    // STEP 5 — rotation: the already-read part moves to the archive, nothing unread is ever lost
    {
        fs.writeFileSync(ext.file("voice-app"), ""); fs.writeFileSync(ext.cursor_file("voice-app"), "0");
        fs.rmSync(ext.cursors_file("voice-app"), { force: true });
        const old1 = JSON.stringify({ from: "mastermind-a", text: "old one", at: "2025-01-15T09:00:00-05:00" }) + "\n";
        const old2 = JSON.stringify({ from: "mastermind-a", text: "old two", at: "2025-01-15T09:05:00-05:00" }) + "\n";
        fs.appendFileSync(ext.file("voice-app"), old1 + old2);
        const r1 = await up({ conversation: "voice-app", raw: true }); assert.equal(r1.count, 2, "the caller's own key reads both old lines");
        // a second conversation key, by hand, at a byte offset that has read only the FIRST old line — rotation must not outrun it
        const map = ext.load_cursors("voice-app");
        map["conv-r"] = { offset: Buffer.byteLength(old1, "utf8"), at: new Date().toISOString() };   // fresh (not stale): it must still pin rotation
        ext.save_cursors("voice-app", map);
        fs.appendFileSync(ext.file("voice-app"), JSON.stringify({ from: "x", text: "new one", at: new Date().toISOString() }) + "\n");
        ext.deliver("voice-app", "trigger rotation", { from: "owner" });   // deliver() runs rotate() first: its first line is from last January
        const archive_file = path.join(path.dirname(ext.file("voice-app")), "archive", "voice-app-2025-01.jsonl");
        assert.ok(fs.existsSync(archive_file), "the already-read part moved to the archive (never deleted)");
        const archived = fs.readFileSync(archive_file, "utf8").trim().split("\n").map(l => JSON.parse(l));
        assert.deepEqual(archived.map(l => l.text), ["old one"], "only the line EVERY cursor had read — conv-r had not read old two yet");
        const remaining = fs.readFileSync(ext.file("voice-app"), "utf8").trim().split("\n").map(l => JSON.parse(l));
        assert.deepEqual(remaining.map(l => l.text), ["old two", "new one", "trigger rotation"], "nothing unread is lost");
        const r2 = await up({ conversation: "conv-r", raw: true });
        assert.deepEqual(r2.updates.map(u => u.text), ["old two", "new one", "trigger rotation"], "conv-r's rebased cursor reads exactly what it had not read yet — no replay, no gap");
    }
    // fix D — a cursor nobody has touched in 7+ days does not pin rotation forever
    {
        fs.writeFileSync(ext.file("voice-app"), ""); fs.writeFileSync(ext.cursor_file("voice-app"), "0");
        fs.rmSync(ext.cursors_file("voice-app"), { force: true });
        const old1 = JSON.stringify({ from: "mastermind-a", text: "stale old one", at: "2025-02-15T09:00:00-05:00" }) + "\n";
        const old2 = JSON.stringify({ from: "mastermind-a", text: "stale old two", at: "2025-02-15T09:05:00-05:00" }) + "\n";
        fs.appendFileSync(ext.file("voice-app"), old1 + old2);
        await up({ conversation: "voice-app", raw: true });   // reads both, offset = end
        const map = ext.load_cursors("voice-app");
        const nine_days_ago = new Date(Date.now() - 9 * 86400000).toISOString();
        map["conv-stale"] = { offset: Buffer.byteLength(old1, "utf8"), at: nine_days_ago };   // 9 days untouched: stale, must not pin
        ext.save_cursors("voice-app", map);
        fs.appendFileSync(ext.file("voice-app"), JSON.stringify({ from: "x", text: "fresh one", at: new Date().toISOString() }) + "\n");
        ext.deliver("voice-app", "trigger stale rotation", { from: "owner" });
        const archive_file = path.join(path.dirname(ext.file("voice-app")), "archive", "voice-app-2025-02.jsonl");
        const archived = fs.readFileSync(archive_file, "utf8").trim().split("\n").map(l => JSON.parse(l));
        assert.deepEqual(archived.map(l => l.text), ["stale old one", "stale old two"], "a 9-day-stale cursor does not pin rotation: both old lines archive despite conv-stale never having read the second one");
        const stale_now = ext.load_cursors("voice-app")["conv-stale"];
        assert.equal(stale_now.offset, 0, "conv-stale's own offset rebases to 0 (its unread line is in the archive now, not the live file — a conscious tradeoff for a conversation nobody resumed in a week)");
    }
}
// THE BRIDGE (voice-bridge, 2026-11-01): a fake agent streams through the host's real seam, agents.watch(event, agent)
{
    const live = new Map(), standin = { id: "mastermind-voice-queued", queued: true, card: () => ({ state: "queued", reason: "only 1200 MB of memory is free; waiting for 2560 MB" }) };
    let queue_next = false, script = null;
    const in_queue = new Set();   // the gate's queue (Servex.js queued_entry): an id leaves it when the gate admits it
    const agents2 = {
        live, watch(){},
        queued_entry: id => in_queue.has(id) ? standin : null,
        registry_list: () => [], task_dir_for: () => null,
        spawn(spec){
            if (queue_next){ in_queue.add(standin.id); return standin; }
            const a = { id: `mastermind-${spec.name}`, state: "idle", effort: spec.effort };
            live.set(a.id, a); return a;
        },
        // the agent: say-first words, a tool, more words, then the reply file (or none) and the turn's end, on the timing given
        send(id, text){
            if (!live.has(id)){   // a VS Code tab: no stream, it answers only by writing the reply file
                assert.ok(!/skip the file/.test(text) && /Always write the file/.test(text), "a non-streaming target is told to always write the file");
                const out = /plain text to (\S+\.txt)/.exec(text)[1];
                return setTimeout(() => fs.writeFileSync(out, "From the tab, by file."), 200);
            }
            const a = live.get(id) ?? { id };
            const out = /plain text to (\S+\.txt)/.exec(text)?.[1];
            // like Agents.js: queue.kinds gains one entry per message and loses one per turn end; the agent is idle once nothing is left
            // (`idle: true` forces it, as the CLI's queued_turn_count does when a count drifted); queue.items stays empty, as it does
            // once the Claude process has taken the messages
            const q = a.queue ??= { items: [], kinds: [] };
            q.kinds.push(false);
            const ev = (ms, e) => setTimeout(() => { if (e.type === "result"){ q.kinds.shift(); if (e.idle || !q.kinds.length) a.state = "idle"; } agents2.watch(e, a); }, ms);
            a.state = "working";
            for (const [ms, e] of script(out)) e === "file" ? setTimeout(() => fs.writeFileSync(out, "the full answer, from the file"), ms) : ev(ms, e);
        },
    };
    const servex2 = { mcp, sessions: { map: {}, save(){} }, cards: servex.cards, agents: agents2, external: servex.external };
    const app2 = express(), gw2 = new RemoteMCP({ servex: servex2, root, router: app2, token_file, wait_ms: 1000 });
    const srv2 = await new Promise(r => { const s = app2.listen(0, "127.0.0.1", () => r(s)); });
    const url2 = `http://127.0.0.1:${srv2.address().port}${RemoteMCP.PATH}/${gw2.token}`;
    const rpc2 = async (body, sid) => {
        const r = await fetch(url2, { method: "POST", headers: { "content-type": "application/json", ...(sid ? { "mcp-session-id": sid } : {}) }, body: JSON.stringify({ jsonrpc: "2.0", ...body }) });
        return { sid: r.headers.get("mcp-session-id"), text: (await r.json()).result?.content?.map(c => c.text).join("\n") };
    };
    const tool2 = (name, args, sid) => rpc2({ id: 3, method: "tools/call", params: { name, arguments: args } }, sid);
    const b1 = (await rpc2({ id: 1, method: "initialize", params: {} })).sid;
    // 6) slow agent: the ack comes in under a second with status; first words arrive through voice_hear before the answer
    script = out => [[300, { type: "delta", text: "Checking the handover, " }], [350, { type: "delta", text: "about ten seconds." }], [500, { type: "tool", name: "Read", input: "handover.md" }], [900, { type: "delta", text: "thinking aloud" }], [1800, "file"], [1900, { type: "result" }]];
    let t0 = Date.now();
    const fire = JSON.parse((await tool2("ask_mastermind", { question: "what landed?", wait: false }, b1)).text);
    const ack_ms = Date.now() - t0;
    assert.ok(ack_ms < 1000 && fire.ticket && fire.status, `ack under 1 s with a status (${ack_ms} ms, ${fire.status})`);
    const h1 = JSON.parse((await tool2("voice_hear", { ticket: fire.ticket, wait_s: 5 }, b1)).text);
    const first_ms = Date.now() - t0;
    assert.ok(h1.new && /^Checking the handover/.test(h1.first) && !h1.done && first_ms < 900, `voice_hear returns the first words as soon as they are said (${first_ms} ms)`);
    let h = h1;
    while (!h.done && Date.now() - t0 < 5000) h = JSON.parse((await tool2("voice_hear", { ticket: fire.ticket, wait_s: 5 }, b1)).text);
    assert.equal(h.answer, "the full answer, from the file", "the reply file is the answer");
    assert.equal(h.first, "Checking the handover, about ten seconds.", "first words are only the text before the first tool call");
    const answer_ms = Date.now() - t0;
    // 7) say-first was the whole answer: no file, the turn's words are the answer, and it rides on cloud_voice_log
    script = () => [[200, { type: "delta", text: "Two branches are ready to merge." }], [400, { type: "result" }]];
    const quick = await tool2("ask_mastermind", { question: "anything to merge?", wait: false }, b1);
    const qt = JSON.parse(quick.text).ticket;
    await new Promise(r => setTimeout(r, 600));
    const logged = (await tool2("cloud_voice_log", { words: "and what else" }, b1)).text;
    assert.match(logged, new RegExp(`Answer from mastermind-voice-\\w+ \\(ticket ${qt}\\): Two branches are ready to merge\\.`), "the answer rides on the next tool result");
    assert.ok(!/Answer from/.test((await tool2("cloud_voice_log", { words: "again" }, b1)).text), "and rides only once");
    // 8) the default short wait: a quick say-first answer comes back inline, a slow one returns the ticket and first words
    script = () => [[150, { type: "delta", text: "Yes, it is up." }], [250, { type: "result" }]];
    assert.equal((await tool2("ask_mastermind", { question: "is the site up?" }, b1)).text, "Yes, it is up.", "a fast answer is returned in the call");
    script = () => [[150, { type: "delta", text: "Starting a minion for that." }], [200, { type: "tool", name: "spawn_agent" }], [3000, { type: "result" }]];
    t0 = Date.now();
    const slow = (await tool2("ask_mastermind", { question: "fix the layout" }, b1)).text;
    assert.ok(Date.now() - t0 < 1500 && /Not answered yet/.test(slow) && /Starting a minion for that\./.test(slow), "a slow ask returns within the short wait, with its first words");
    // 9) a mastermind queued at the spawn gate: the status says why, and the fallback answers instead
    queue_next = true;
    const b2 = (await rpc2({ id: 1, method: "initialize", params: {} })).sid;
    const held = JSON.parse((await tool2("ask_mastermind", { question: "hello?", wait: false }, b2)).text);
    assert.ok(/waiting to start: only 1200 MB/.test(held.status), `a queued mastermind's status says why (${held.status})`);
    live.set("vscode-mastermind", { id: "vscode-mastermind", state: "idle" });
    process.env.REMOTE_MCP_FALLBACK = "vscode-mastermind";
    script = () => [[100, { type: "delta", text: "The tab here, answering." }], [200, { type: "result" }]];
    const routed = JSON.parse((await tool2("ask_mastermind", { question: "hello again?", wait: false }, b2)).text);
    delete process.env.REMOTE_MCP_FALLBACK;
    assert.equal(routed.to, "vscode-mastermind"); assert.match(routed.routed, /waiting to start/, "routed to the fallback, and says so");
    // the gate admits it: the next ask goes to the connection's own mastermind again, and says nothing about waiting
    in_queue.delete(standin.id); live.set(standin.id, { id: standin.id, state: "idle" });
    await new Promise(r => setTimeout(r, 300));
    process.env.REMOTE_MCP_FALLBACK = "vscode-mastermind";
    script = () => [[100, { type: "delta", text: "Started now." }], [150, { type: "result" }]];
    const own = JSON.parse((await tool2("ask_mastermind", { question: "now?", wait: false }, b2)).text);
    delete process.env.REMOTE_MCP_FALLBACK;
    assert.ok(own.to === standin.id && !/waiting/.test(own.status), `an admitted mastermind is asked directly (${own.to}, ${own.status})`);
    await new Promise(r => setTimeout(r, 300));
    // a busy agent: the words of the turn it was already in are not this ask's answer; the next turn's are
    const vb = live.get("vscode-mastermind");
    vb.state = "working"; (vb.queue ??= { items: [], kinds: [] }).kinds.push(false);   // the running turn, counted as Agents.js counts it
    script = () => [[50, { type: "delta", text: "unrelated work" }], [100, { type: "result" }], [200, { type: "delta", text: "Your answer." }], [250, { type: "result" }]];
    const busy = (await tool2("ask_mastermind", { question: "busy?", to: "vscode-mastermind" }, b1)).text;
    assert.equal(busy, "Your answer.", "words from the turn already running are skipped");
    // stopped mid-turn: partial words are not an answer
    live.get("vscode-mastermind").state = "idle";
    script = () => [[50, { type: "delta", text: "half a thou" }], [100, { type: "result", stopped: true }]];
    const cut = (await tool2("ask_mastermind", { question: "stop?", to: "vscode-mastermind", wait: false }, b1)).text;
    await new Promise(r => setTimeout(r, 300));
    const ch = JSON.parse((await tool2("voice_hear", { ticket: JSON.parse(cut).ticket, wait_s: 0 }, b1)).text);
    assert.ok(ch.done && ch.answer === null && /stopped/.test(ch.status), `a stopped turn closes its ask with no answer (${ch.status})`);
    // 10) `to` asks a named agent directly
    await new Promise(r => setTimeout(r, 400));   // one question at a time: a turn's words belong to the oldest open ask of that agent
    script = () => [[100, { type: "delta", text: "Direct." }], [150, { type: "result" }]];
    assert.equal((await tool2("ask_mastermind", { question: "you?", to: "vscode-mastermind" }, b1)).text, "Direct.");
    // 11) the real fallback kind: a tab reached through its inbox, which streams nothing; its reply file is the answer
    assert.equal((await tool2("ask_mastermind", { question: "tab?", to: "vscode-tab-test" }, b1)).text, "From the tab, by file.", "a non-streaming target's file answer is returned");
    // 12) two asks in a row: the second is sent while the first's turn runs; each gets its own turn's words, none by file
    script = () => [[50, { type: "delta", text: "Answer A." }], [300, { type: "result" }]];
    const qa = JSON.parse((await tool2("ask_mastermind", { question: "first?", to: "vscode-mastermind", wait: false }, b1)).text).ticket;
    script = () => [[400, { type: "delta", text: "Answer B." }], [450, { type: "result" }]];
    const qb = JSON.parse((await tool2("ask_mastermind", { question: "second?", to: "vscode-mastermind", wait: false }, b1)).text).ticket;
    await new Promise(r => setTimeout(r, 650));
    const heard = async q => JSON.parse((await tool2("voice_hear", { ticket: q, wait_s: 0 }, b1)).text);
    assert.equal((await heard(qa)).answer, "Answer A.", "the first ask gets its own turn's words");
    assert.equal((await heard(qb)).answer, "Answer B.", "the second ask, sent mid-turn, gets the next turn's words");
    // 13) a helper's report is already waiting inside the Claude process (queue.items empty, queue.kinds counts it): its words are not the answer
    const vm = live.get("vscode-mastermind");
    vm.state = "working"; vm.queue.kinds.push(false, false);   // the running turn, plus the helper's report
    script = () => [[50, { type: "delta", text: "Other work." }], [100, { type: "result" }], [150, { type: "delta", text: "Helper report." }], [200, { type: "result" }], [250, { type: "delta", text: "Answer C." }], [300, { type: "result" }]];
    const qc = JSON.parse((await tool2("ask_mastermind", { question: "third?", to: "vscode-mastermind", wait: false }, b1)).text).ticket;
    await new Promise(r => setTimeout(r, 400));
    assert.equal((await heard(qc)).answer, "Answer C.", "a message held by the Claude process counts as a turn ahead");
    // 14) the count came out one high (a priority message jumped the queue): when the agent goes idle, the last turn's words are the answer
    vm.state = "working"; vm.queue.kinds.push(false, false);
    script = () => [[50, { type: "delta", text: "Other work." }], [100, { type: "result" }], [150, { type: "delta", text: "Answer D." }], [200, { type: "result", idle: true }]];
    const qd = JSON.parse((await tool2("ask_mastermind", { question: "fourth?", to: "vscode-mastermind", wait: false }, b1)).text).ticket;
    await new Promise(r => setTimeout(r, 300));
    assert.equal((await heard(qd)).answer, "Answer D.", "an over-counted ask takes the last turn's words once the agent is idle");
    vm.queue.kinds.length = 0;
    console.log("bridge:", JSON.stringify({ ack_ms, first_ms, answer_ms }));
    srv2.close();
}
{   // view_image through the real door: an image content block comes back inline, a non-image is refused without being echoed
    const crc = b => { let r = ~0; for (const x of b){ r ^= x; for (let k = 0; k < 8; k++) r = r & 1 ? 0xedb88320 ^ (r >>> 1) : r >>> 1; } return ~r >>> 0; };
    const chunk = (type, data) => { const b = Buffer.concat([Buffer.from(type), data]); const o = Buffer.alloc(4); o.writeUInt32BE(data.length); const c = Buffer.alloc(4); c.writeUInt32BE(crc(b)); return Buffer.concat([o, b, c]); };
    const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(8, 0); ihdr.writeUInt32BE(6, 4); ihdr[8] = 8; ihdr[9] = 2;
    const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk("IHDR", ihdr), chunk("IDAT", zlib.deflateSync(Buffer.alloc(6 * (1 + 8 * 3)))), chunk("IEND", Buffer.alloc(0))]);
    fs.writeFileSync(path.join(root, "pic.png"), png); fs.writeFileSync(path.join(root, "secret.txt"), "TOPSECRET");
    const view = args => rpc({ id: 9, method: "tools/call", params: { name: "view_image", arguments: args } }).then(r => r.json.result);
    const ok = await view({ path: path.join(root, "pic.png") });
    assert.equal(ok.content[1].type, "image", "view_image returns an image content block");
    assert.equal(ok.content[1].mimeType, "image/png"); assert.ok(Buffer.from(ok.content[1].data, "base64").equals(png), "the original bytes, base64");
    const e = JSON.parse(ok.content[0].text);
    assert.deepEqual([e.width, e.height, e.bytes], [8, 6, png.length]);
    const via_call = await rpc({ id: 10, method: "tools/call", params: { name: "call", arguments: { tool: "view_image", args: { path: path.join(root, "pic.png") } } } }).then(r => r.json.result);
    assert.equal(via_call.content[1].type, "image", "the generic call door returns images too");
    const bad = await view({ path: path.join(root, "secret.txt") });
    assert.ok(bad.isError && !JSON.stringify(bad).includes("TOPSECRET"), "a non-image file is refused and never echoed");
}
// ASK 2 (round 2/3, fixed shape 2026-12-07): one name per caller, minted ONLY by `register_session` called
// with no `id` (never by a bare call on an unseen connection — that stays `voice-app`, unchanged; minting on
// every unseen sid made ~65 empty names a day, one per connection, not per conversation). The SAME sid then
// reuses the minted name on a later bare call; two different sids that each register mint two DIFFERENT
// names with separate inboxes; a brand-new connection can adopt an earlier name via `as` (a reconnect); and
// (round 3) any OTHER connection may act `as` that name too, with no check it ever minted or was told it —
// exactly what a cloud helper, calling on its own connection, needs to watch the session agent's own inbox.
{
    const ext2 = servex.external;   // the same External instance the `updates` block above wired onto servex
    const sid_of = () => "sidtest-" + Math.random().toString(36).slice(2) + Date.now();
    const call2 = (name, args, sid) => rpc({ id: 11, method: "tools/call", params: { name, arguments: args } }, sid, { no_as: true }).then(r => r.json.result);
    const up2 = async (args, sid) => JSON.parse((await call2("updates", args, sid)).content[0].text);

    const sidA = sid_of(), sidB = sid_of();
    const bare_before = await call2("whoami_test", {}, sidA);
    assert.equal(bare_before.content[0].text, "caller=voice-app", "a bare call on a never-registered connection stays voice-app, unchanged");

    const regA = JSON.parse((await call2("register_session", {}, sidA)).content[0].text);
    const nameA = regA.caller;
    assert.match(nameA, /^voice-[a-z0-9]{4}$/, "register_session with no id, no explicit as, mints a name: " + JSON.stringify(regA));
    assert.match(regA.note, new RegExp(`You are ${nameA}: pass as: "${nameA}"`), "the hint is in register_session's own note, once");
    const second = await call2("whoami_test", {}, sidA);
    assert.equal(second.content[0].text, `caller=${nameA}`, "the SAME sid, still no `as`, reuses the minted name on a later bare call");

    const regB = JSON.parse((await call2("register_session", {}, sidB)).content[0].text);
    const nameB = regB.caller;
    assert.ok(nameB && nameB !== nameA, "a different connection's register_session mints a DIFFERENT name");
    assert.ok(ext2.has(nameA) && ext2.has(nameB), "both minted names are registered External ids, exactly like a plain register_session({id}) call");

    const explicit_app = JSON.parse((await call2("register_session", { as: "voice-app" }, sid_of())).content[0].text);
    assert.equal(explicit_app.caller, "voice-app", "an explicit as: \"voice-app\" on a never-seen connection's register_session does NOT mint — it gets exactly what it asked for");

    // warm each key's cursor first (a BRAND NEW key starts at "now", not the backlog — same rule STEP 1 above tests for "voice-app")
    await up2({}, sidA); await up2({}, sidB);

    // separate inboxes: a line delivered to one name never shows up in the other's updates
    ext2.deliver(nameA, "for A only", { from: "tester" });
    assert.deepEqual((await up2({}, sidA)).updates.map(u => u.text), ["for A only"], "A's own updates sees its own line");
    assert.equal((await up2({}, sidB)).count, 0, "B's updates sees nothing meant for A");

    // a reconnect: a BRAND NEW sid, passing `as: nameA`, reads A's own place — not a third identity
    ext2.deliver(nameA, "second for A", { from: "tester" });
    const reconnect = JSON.parse((await call2("updates", { as: nameA }, sid_of())).content[0].text);
    assert.deepEqual(reconnect.updates.map(u => u.text), ["second for A"], "a new connection passing as: nameA picks up exactly where A left off");

    // round 3: `as` is honoured from ANY connection — no check it was ever told that name (a doorbell helper's own need)
    const helper_view = JSON.parse((await call2("updates", { as: nameA, peek: true }, sid_of())).content[0].text);
    assert.equal(helper_view.count, 0, "a third, unrelated connection acting `as` nameA sees exactly nameA's own (already caught-up) place");

    // a child a minted caller spawns reports into THAT caller's own voice session record (point_caller generalized, not just "voice-app")
    const spawned = JSON.parse((await call2("spawn_agent", { task: { dir: "public/framework/ai/caller-a-child" } }, sidA)).content[0].text);
    assert.ok(spawned.id, "spawn_agent through a minted caller still succeeds");
    const session_of = id => ext2.reg().read()[id]?.session_id ?? null;
    assert.match(session_of(nameA) ?? "", /^cloud-voice-/, "nameA's own registry row now names its own voice session record");
    assert.notEqual(session_of(nameA), session_of(nameB), "nameA and nameB each got their own record, never sharing one");
}
srv.close();
fs.rmSync(root, { recursive: true, force: true });
console.log("ok", log.length, "calls");
