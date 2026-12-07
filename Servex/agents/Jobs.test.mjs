/* Jobs.test.mjs — start_job's one delivery: a live agent gets a message, an outside caller gets an inbox line.
 *
 *   node Servex/agents/Jobs.test.mjs
 *
 * A fake host (no Servex, nothing written to disk): `live` holds one agent, `external` one inbox. */
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { start_job, job_result } from "./Jobs.js";

const store = { append: async () => {}, file: id => ({ path: `/logs/${id}.jsonl` }), names: () => [], tail: async () => [] };
const sent = [], inbox = [];
const host = {
	store: () => store,
	live: new Map([["agent-a", { state: "idle", send: (text, note) => sent.push({ text, ...note }) }]]),
	external: { has: id => id === "voice-app", deliver: (id, text, note) => inbox.push({ id, text, ...note }) }
};
const me = fileURLToPath(import.meta.url);
let checks = 0;

const a = start_job(host, { kind: "check", args: { files: [me] }, from: "agent-a" });
assert.match(a.job_id, /^job-\d+$/); checks++;
const b = start_job(host, { kind: "check", args: { files: [me] }, from: "voice-app" });
const c = start_job(host, { kind: "check", args: { files: [me] }, from: "nobody" });

const [ra, rb, rc] = await Promise.all([a, b, c].map(j => job_result(host, { job_id: j.job_id, wait_s: 5 })));
for (const r of [ra, rb, rc]){ assert.equal(r.state, "done"); assert.equal(r.ok, true); checks += 2; }

assert.equal(sent.length, 1); assert.match(sent[0].text, /^done: /); assert.equal(sent[0].from, a.job_id); checks += 3;   // the live agent: one message
assert.equal(inbox.length, 1); assert.equal(inbox[0].id, "voice-app"); assert.equal(inbox[0].from, b.job_id); checks += 3;   // the outside caller: one inbox line
assert.match(inbox[0].text, /^done: .* · full: \/logs\/job-\d+\.jsonl$/); checks++;
// "nobody" is neither: it reads job_result, and neither list grew for it
assert.equal(sent.length + inbox.length, 2); checks++;

console.log(`Jobs.test: ${checks} checks pass`);
process.exit(0);   // job_result's wait_s timer would hold the process ~5 s after the checks pass
