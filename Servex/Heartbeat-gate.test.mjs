/* node Servex/Heartbeat-gate.test.mjs — a spawn held at the gate for over a minute raises the alarm, with its reason (2026-11-30). */
import assert from "node:assert/strict";
import Heartbeat from "./Heartbeat.js";
import Alarm from "./Alarm.js";

const notes = [];
const servex = { cards: { owner_note: n => { notes.push(n); return Promise.resolve(); } }, log: { append: () => Promise.resolve() } };
const hb = { servex, gate_alert_ms: 60000 };
servex.alarm = new Alarm({ servex, to: "" });
const T = Date.parse("2026-11-30T18:00:00Z"), at = s => new Date(T - s * 1000).toISOString();
const alarm = (q, now = T) => Heartbeat.prototype.gate_alarm.call(hb, q, now);

assert.equal(alarm([{ spec: { id: "minion-a" }, at: at(30), reason: "working 8/8" }]), false, "held 30 s: quiet");
assert.equal(notes.length, 0);
assert.equal(alarm([{ spec: { id: "minion-a", parent: "mastermind-p" }, at: at(75), reason: "only 3.1 GB of commit headroom is left" }]), true, "held 75 s: the owner hears");
assert.match(notes[0].title, /1 agent is queued, not running/);
assert.ok(notes[0].text.includes("minion-a (for mastermind-p), 1 min: only 3.1 GB of commit headroom is left"), notes[0].text);
assert.equal(alarm([{ spec: { id: "minion-a" }, at: at(200), reason: "x" }], T + 120000), false, "not again inside 10 minutes");
assert.equal(alarm([], T + 180000), false, "nothing held: the episode ends");
assert.equal(alarm([{ spec: { id: "minion-b" }, at: at(0), reason: "y" }], T + 250000), true, "a new hold posts at once");
console.log("Heartbeat-gate: 7 checks pass");
