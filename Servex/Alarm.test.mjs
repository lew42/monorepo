/* node Servex/Alarm.test.mjs — one alarm reaches the owner's Inbox and the voice app, and repeats only while it lasts. */
import assert from "node:assert/strict";
import Alarm from "./Alarm.js";

const notes = [], delivered = [], lines = [];
const servex = {
	cards: { owner_note: n => { notes.push(n); return Promise.resolve(); } },
	agents: { external: { has: id => id === "voice-app", deliver: (id, text, note) => delivered.push({ id, text, from: note.from }) } },
	log: { append: (_name, e) => { lines.push(e); return Promise.resolve(); } }
};
const a = new Alarm({ servex, every_ms: 10 * 60000, to: "voice-app,not-registered" });
const T = 1_000_000_000;

assert.equal(a.raise("memory", { title: "Memory is low", text: "8 GB left" }, T), true);
assert.equal(notes.length, 1); assert.equal(notes[0].kind, "risk"); assert.equal(notes[0].by, "servex-alarm");
assert.deepEqual(delivered.map(d => d.id), ["voice-app"], "only a registered id is delivered to");
assert.match(delivered[0].text, /Memory is low\. 8 GB left/);
assert.deepEqual(lines[0].to, ["voice-app"]);

assert.equal(a.raise("memory", { title: "Memory is low", text: "7 GB left" }, T + 5 * 60000), false, "no repeat inside 10 minutes");
assert.equal(a.raise("gate", { title: "Queued", text: "x" }, T + 5 * 60000), true, "another key posts on its own clock");
assert.equal(a.raise("memory", { title: "Memory is low", text: "7 GB left" }, T + 10 * 60000), true, "repeats every 10 minutes while it lasts");
a.clear("memory");
assert.equal(a.raise("memory", { title: "Memory is low", text: "9 GB left" }, T + 11 * 60000), true, "a new episode posts at once");
assert.equal(notes.length, 4); assert.deepEqual(a.active().sort(), ["gate", "memory"]);
console.log("Alarm.test: 13 checks pass");
