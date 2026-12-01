/* node Servex/Lifecycle-foreign.test.mjs — closing a task never refuses over a pool slot another agent holds now (2026-11-30).
 * Cause it guards: task A used qf-2, gave it back, task B took it; A's close_task then hit "qf-2 is in use — B (working)" from give_back,
 * never wrote its close line, and the heartbeat kept poking A. is_mine / foreign_holder decide whose a slot is; closeout drops a foreign one.
 * No git, no browser, no real Servex: a fake agents registry. (The whole close with real worktrees and processes is closeout.test.mjs.) */
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const home = fs.mkdtempSync(path.join(os.tmpdir(), "lifecycle-foreign-test-"));
process.env.SERVEX_HOME = home;
const { default: Lifecycle } = await import("./Lifecycle.js");

const dir = path.join(home, "task"); fs.mkdirSync(dir);
fs.writeFileSync(path.join(dir, "task.jsonl"), JSON.stringify({ assign: { agent: "owner-a", session_id: "s-a" } }) + "\n");

const live = new Map([["owner-a", { parent: "boss" }], ["helper-of-a", { parent: "owner-a" }], ["other-b", { parent: "somebody" }]]);
const reg = { "boss": {}, "old-gone": { parent: "somebody" } };
const lc = new Lifecycle({ servex: { agents: { live, reg: () => ({ read: () => reg }) } } });

/* is_mine: the owner, its parent, a child of it, and the closer are the task's own; an unrelated agent is not */
assert.equal(lc.is_mine("owner-a", dir, null), true, "the task's owner");
assert.equal(lc.is_mine("boss", dir, null), true, "the owner's parent");
assert.equal(lc.is_mine("helper-of-a", dir, null), true, "a worker the owner spawned");
assert.equal(lc.is_mine("other-b", dir, null), false, "an unrelated agent");
assert.equal(lc.is_mine("other-b", dir, "other-b"), true, "the closer itself");
live.set("sibling-c", { parent: "boss" });
assert.equal(lc.is_mine("sibling-c", dir, null), false, "a sibling under the same parent is NOT the task's own (qf-3 held by mastermind-layout-law, 2026-11-30)");
console.log("ok  is_mine: the owner, its parent, its children and the closer are the task's own; others are not");

/* foreign_holder: a live or registered agent that is not the task's own; else null (so a dead holder is still reclaimed by give_back) */
assert.equal(lc.foreign_holder({ taken_by: "other-b" }, dir, null), "other-b", "a live unrelated holder");
assert.equal(lc.foreign_holder({ taken_by: "old-gone" }, dir, null), "old-gone", "a registered (not live) unrelated holder");
assert.equal(lc.foreign_holder({ taken_by: "owner-a" }, dir, null), null, "the task's own holder is returned normally");
assert.equal(lc.foreign_holder({ taken_by: "helper-of-a" }, dir, null), null, "so is its child's");
assert.equal(lc.foreign_holder({ taken_by: "nobody-known" }, dir, null), null, "an unknown holder is left to give_back");
assert.equal(lc.foreign_holder({}, dir, null), null, "no holder");
assert.equal(new Lifecycle({}).foreign_holder({ taken_by: "other-b" }, dir, null), null, "no agents registry: nothing to judge by");
console.log("ok  foreign_holder: another agent's slot is named; the task's own, unknown and no holder are null");

fs.rmSync(home, { recursive: true, force: true });
