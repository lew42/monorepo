/* node Servex/TaskLoop-close.test.mjs — close_task with `outcome` writes one `complete` line before the close; without it the task is only stopped. */
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const { default: TaskLoop } = await import("./TaskLoop.js");
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "taskloop-close-"));
const servex = { lifecycle: { closeout: async () => ({ ok: true, closed: [], left: [] }) } };
const loop = new TaskLoop({ root: dir, servex, quiet_min: 9999 });
const lines = d => fs.readFileSync(path.join(dir, d, "task.jsonl"), "utf8").trim().split("\n").map(l => JSON.parse(l));
const make = d => { fs.mkdirSync(path.join(dir, d), { recursive: true }); fs.writeFileSync(path.join(dir, d, "task.jsonl"), JSON.stringify({ assign: { now: "x" } }) + "\n"); };

make("landed");
const r = await loop.close_task({ dir: "landed", by: "t", outcome: "built it", evidence: "test ok" });
assert.equal(r.ok, true);
const l = lines("landed"), ci = l.findIndex(x => x.complete), ai = l.findIndex(x => x.assign?.closed_by);
assert.ok(ci > 0 && ai > ci, "complete line written before the close line");
assert.deepEqual(l[ci].complete.evidence, ["test ok"], "evidence string becomes a list");
assert.equal(l[ci].complete.outcome, "built it");

await loop.close_task({ dir: "landed", by: "t", outcome: "again" });
assert.equal(lines("landed").filter(x => x.complete).length, 1, "a second call does not write a second complete");

make("stopped");
await loop.close_task({ dir: "stopped", by: "t", why: "dropped" });
assert.equal(lines("stopped").filter(x => x.complete).length, 0, "no outcome: no complete line");

// the lint gate (Server/LintGate.mjs, run by lint_gate): a NEW P0 refuses the landing and writes nothing; lint_override lands it, logged
const gate = { record: { ok: false, P0: 3, P1: 1, new: 1, pages: [] }, refusal: "1 new layout-law P0 finding(s)" };
loop.lint_gate = async () => gate;
make("regressed");
const refused = await loop.close_task({ dir: "regressed", by: "t", outcome: "built it" });
assert.equal(refused.ok, false, "a new P0 refuses the close");
assert.match(refused.why, /new layout-law P0/);
assert.equal(lines("regressed").length, 1, "nothing written: the task stays open");
const forced = await loop.close_task({ dir: "regressed", by: "t", outcome: "built it", lint_override: "the P0 is the checker's false positive on X" });
assert.equal(forced.ok, true);
const done = lines("regressed").find(x => x.complete);
assert.equal(done.complete.lint.new, 1, "P0/P1 counts on the complete line");
assert.match(done.complete.lint.override, /false positive/, "the override's reason is logged");
loop.lint_gate = async () => ({ record: { ok: true, P0: 2, P1: 5, new: 0, pages: [] } });
make("legacy");
await loop.close_task({ dir: "legacy", by: "t", outcome: "built it" });
assert.deepEqual(lines("legacy").find(x => x.complete).complete.lint, { ok: true, P0: 2, P1: 5, new: 0, pages: [] }, "a pass records P0 and P1");

// Layout law 1 ("look before you report"): the gate found a page the landing touched, so closing without evidence
// naming real screenshot files at 1920 AND 3440 is refused — citing Law 1 — even though the lint itself passed.
loop.lint_gate = async () => ({ record: { ok: true, P0: 0, P1: 0, new: 0, pages: [{ url: "http://design.localhost/", P0: 0, P1: 0 }] } });
make("no-shots");
const noShots = await loop.close_task({ dir: "no-shots", by: "t", outcome: "built it", evidence: "looks good" });
assert.equal(noShots.ok, false, "a page touched with no shot evidence refuses");
assert.match(noShots.why, /law 1/i);
assert.equal(lines("no-shots").length, 1, "nothing written: the task stays open");

const shot1920 = path.join(dir, "1920.png"), shot3440 = path.join(dir, "3440.png");
fs.writeFileSync(shot1920, "x"); fs.writeFileSync(shot3440, "x");
make("with-shots");
const withShots = await loop.close_task({ dir: "with-shots", by: "t", outcome: "built it", evidence: [shot1920, shot3440] });
assert.equal(withShots.ok, true, "real 1920 and 3440 screenshot files in evidence pass the law 1 gate");

make("one-shot");
const oneShot = await loop.close_task({ dir: "one-shot", by: "t", outcome: "built it", evidence: [shot1920] });
assert.equal(oneShot.ok, false, "only 1920 named, no 3440: still refused");

make("override-no-shots");
const overridden = await loop.close_task({ dir: "override-no-shots", by: "t", outcome: "built it", lint_override: "shots taken by hand, not filed as evidence" });
assert.equal(overridden.ok, true, "lint_override also lifts the law 1 evidence gate, logged the same way");

console.log("TaskLoop close_task outcome: ok");
try { fs.rmSync(dir, { recursive: true, force: true }); } catch {}
process.exit(0);
