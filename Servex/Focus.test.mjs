/* node Servex/Focus.test.mjs — one instance, the top half of Focus.js: set/coalesce, since()'s per-key
 * cursor (peek vs consume), hint_line's one-shot sentence, and the `focus` tool handler. */
import assert from "node:assert/strict";
import Focus from "./Focus.js";

const tools = new Map();
const servex = { mcp: { tool: spec => tools.set(spec.name, spec) } };
const focus = new Focus({ servex }).install();

assert.equal(focus.get(), null, "nothing reported yet");
assert.equal(focus.since("voice-app"), null, "no value, nothing to see");

focus.set({ site: "design", page: "/system/mouse/", item: { id: "SM2-06" } });
focus.set({ site: "design", page: "/system/mouse/", item: { id: "SM2-07", label: "Exospine" } });   // coalesced: replaces, not queued

const got = focus.get();
assert.equal(got.item.id, "SM2-07", "get() is always the LATEST value, the first set() never leaked through");
assert.equal(got.item.label, "Exospine");

assert.equal(focus.since("voice-app", { peek: true })?.item.id, "SM2-07", "a peek sees the change");
assert.equal(focus.since("voice-app", { peek: true })?.item.id, "SM2-07", "peeking twice never consumes it");
assert.ok(focus.since("voice-app"), "a real (non-peek) read sees it once");
assert.equal(focus.since("voice-app"), null, "the SAME key asking again after a real read gets null — already shown");

assert.ok(focus.since("another-key"), "a DIFFERENT key has not been shown this value yet");

focus.set({ site: "design", page: "/system/head/" });   // a fresh change
assert.equal(focus.hint_line("voice-app"), "Owner is on /system/head/.", "hint_line formats the plain page, no item");
assert.equal(focus.hint_line("voice-app"), null, "hint_line consumes — the SAME change is not repeated on the next call");

focus.set({ site: "design", page: "/system/mouse/", item: { id: "SM2-06" } });
assert.equal(focus.hint_line("another-key"), "Owner is on /system/mouse/ (selected SM2-06).", "hint_line names the selected item when there is one");

assert.throws(() => focus.set({ page: "/x/" }), /site/, "set() refuses with no site");
assert.throws(() => focus.set({ site: "design" }), /page/, "set() refuses with no page");

const tool = tools.get("focus");
assert.ok(tool, "the `focus` MCP tool was registered");
assert.deepEqual(JSON.parse(tool.handler()), { ok: true, focus: focus.get() }, "the tool answers the same value get() does, with no cursor");

console.log("PASS Focus: coalesce, since()'s per-key cursor (peek vs consume), hint_line's one-shot line, the focus tool");
