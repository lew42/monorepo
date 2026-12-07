/* node Servex/Focus.test.mjs — one instance: set() validates and coalesces, get() always answers the
 * latest, and the `focus` tool reads the same value with no cursor. */
import assert from "node:assert/strict";
import Focus from "./Focus.js";

const tools = new Map();
const servex = { mcp: { tool: spec => tools.set(spec.name, spec) } };
const focus = new Focus({ servex }).install();

assert.equal(focus.get(), null, "nothing reported yet");

focus.set({ site: "design", page: "/system/mouse/", item: { id: "SM2-06" } });
focus.set({ site: "design", page: "/system/mouse/", item: { id: "SM2-07", label: "Exospine" } });   // coalesced: replaces, not queued

const got = focus.get();
assert.equal(got.item.id, "SM2-07", "get() is always the LATEST value, the first set() never leaked through");
assert.equal(got.item.label, "Exospine");
assert.ok(got.at, "stamped");

focus.set({ site: "monorepo", page: "/framework/core/Router/" });   // no item: a plain navigation
assert.equal(focus.get().item, null, "a navigation with no click clears the previous item, not carries it over");

assert.throws(() => focus.set({ page: "/x/" }), /site/, "set() refuses with no site");
assert.throws(() => focus.set({ site: "design" }), /page/, "set() refuses with no page");

const tool = tools.get("focus");
assert.ok(tool, "the `focus` MCP tool was registered");
assert.deepEqual(JSON.parse(tool.handler()), { ok: true, focus: focus.get() }, "the tool answers the same value get() does, with no cursor");

console.log("PASS Focus: set() validates and coalesces, get() is always the latest, the focus tool matches it");
