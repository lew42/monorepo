/* node Server/LintGate.test.mjs — the lint gate on a landing (LintGate.mjs).
 * One scratch git repo with one page; a tiny static server serves it, and the REAL l42-lint runs in a headless browser:
 *   1. a change that ADDS a P0 (a painted card loses its padding) blocks,
 *   2. a P0 that was already there (legacy) does not block a change that leaves it alone,
 *   3. a change with no web file never runs the linter at all,
 *   4. task mode reads the task's own `commit` lines (files, base, head) and finds the same regression,
 *   5. a repo whose commits are not logged (design, a starter) is checked by date: its commits since the task began,
 *   6. a parent whose only web change came from a child minion's commit is linted too (the 2026-12-01 twins-round-2 gap),
 *   7. a commit named only in the close's evidence is linted; 8. a child named by a `task` line; 9. a second repo. */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import LintGate from "./LintGate.mjs";
import Browser from "./Browser.mjs";

const repo = fs.mkdtempSync(path.join(os.tmpdir(), "lintgate-"));
let when = Date.parse("2026-01-01T00:00:00Z");   // each commit an hour after the last, so a --since date falls between two
const git = (...a) => { const at = new Date(when).toISOString(), r = spawnSync("git", a, { cwd: repo, encoding: "utf8", windowsHide: true, env: { ...process.env, GIT_AUTHOR_DATE: at, GIT_COMMITTER_DATE: at } }); assert.equal(r.status, 0, r.stderr); return r.stdout.trim(); };
const write = (f, s) => { fs.mkdirSync(path.dirname(path.join(repo, f)), { recursive: true }); fs.writeFileSync(path.join(repo, f), s); };
const commit = msg => { when += 3600000; git("add", "-A"); git("-c", "user.name=t", "-c", "user.email=t@t", "commit", "-qm", msg); return git("rev-parse", "HEAD"); };

git("init", "-q");
// the page: one legacy P0 (.old: painted, no padding, text on its edge) and one good card
write("public/p/page.js", "// the page marker LintGate looks for\n");
write("public/p/index.html", `<!doctype html><link rel="stylesheet" href="/p/style.css"><body style="margin:0;padding:40px;font:16px sans-serif">
<div class="old">legacy text on the edge</div><div class="card">card text</div></body>`);
write("public/p/style.css", ".old{background:#ddd;padding:0}\n.card{background:#ddd;padding:24px;margin-top:40px}\n");
const c0 = commit("page");
write("public/p/style.css", ".old{background:#ddd;padding:0}\n.card{background:#ddd;padding:24px;margin-top:40px;color:#222}\n");
const c1 = commit("harmless change");   // touches the CSS, adds no P0
write("public/p/style.css", ".old{background:#ddd;padding:0}\n.card{background:#ddd;padding:0;margin-top:40px;color:#222}\n");
const c2 = commit("regression: the card loses its padding");
write("tools/build.txt", "not a web file\n");
const c3 = commit("no web change");

// a static server over the repo's public/ at HEAD (the gate swaps in each version of the changed files itself)
const server = http.createServer((req, res) => {
	let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
	if (p.endsWith("/")) p += "index.html";
	const f = path.join(repo, "public", p);
	if (!fs.existsSync(f)) { res.writeHead(404); return res.end(); }
	res.writeHead(200, { "content-type": f.endsWith(".css") ? "text/css" : "text/html" });
	res.end(fs.readFileSync(f));
});
await new Promise(r => server.listen(0, "127.0.0.1", r));
const origin = `http://127.0.0.1:${server.address().port}`;

try {
	// 1. a new P0 blocks
	const reg = await LintGate.check({ repo, base: c1, head: c2, origin });
	assert.equal(reg.ran, true);
	assert.equal(reg.ok, false, "the card losing its padding is a NEW P0: " + LintGate.sentence(reg));
	assert.ok(reg.new_p0.every(f => f.selector.includes("card")), "only the card is new, not the legacy .old: " + JSON.stringify(reg.new_p0));
	assert.ok(LintGate.refusal(reg)?.includes("new layout-law P0"), "a refusal names it");

	// 2. legacy P0 does not block: .old is P0 at both base and head
	const legacy = await LintGate.check({ repo, base: c0, head: c1, origin });
	assert.equal(legacy.ran, true);
	assert.ok(legacy.P0 > 0, "the legacy P0 is still reported: " + LintGate.sentence(legacy));
	assert.equal(legacy.ok, true, "but it does not block");
	assert.equal(LintGate.refusal(legacy), null);

	// 3. no web change: the linter never runs
	let calls = 0;
	const none = await LintGate.check({ repo, base: c2, head: c3, origin, lint: async () => { calls++; return []; } });
	assert.equal(none.ran, false);
	assert.equal(none.ok, true);
	assert.equal(calls, 0, "no web file changed, so nothing was linted");

	// 4. task mode: the task's own commit lines give the files, base (parent of the first) and head (the last)
	const task = path.join(repo, "task");
	fs.mkdirSync(task);
	fs.writeFileSync(path.join(task, "session.jsonl"), [
		{ assign: { agent: "t" } },
		{ commit: { hash: c1, files: ["public/p/style.css"], worktree: repo } },
		{ commit: { hash: c2, files: ["public/p/style.css"], worktree: repo } },
	].map(l => JSON.stringify(l)).join("\n") + "\n");
	const tc = LintGate.task_changes(task);
	assert.equal(tc.length, 1);
	assert.equal(tc[0].base, c0, "base = the parent of the task's first commit");
	assert.equal(tc[0].head, c2, "head = the task's last commit");
	const tr = await LintGate.check_task(task, { origin });
	assert.equal(tr.ok, false, "the task added the card's P0");

	// 5. no commit lines at all, but the agent's repo and the task's start: the commits after c1 (c2, c3) are the task's
	fs.writeFileSync(path.join(task, "session.jsonl"), JSON.stringify({ assign: { agent: "t" } }) + "\n");
	assert.equal((await LintGate.check_task(task, { origin })).ran, false, "nothing logged and no repo given: nothing to check");
	const since = new Date(Date.parse("2026-01-01T02:30:00Z")).toISOString();   // after c1 (02:00), before c2 (03:00)
	const sc = LintGate.since_changes(repo, since);
	assert.equal(sc.base, c1, "base = the last commit before the task began");
	const byDate = await LintGate.check_task(task, { origin, repo, since });
	assert.equal(byDate.ok, false, "the regression is found by date too: " + LintGate.sentence(byDate));

	// 6. a parent whose only web change came from a child minion: the child's log (a bare {"commit":"<short hash>"} line, as append.mjs writes it) is under the parent's folder
	const lines = (...ls) => ls.map(l => JSON.stringify(l)).join("\n") + "\n", mk = (d, ...ls) => { fs.mkdirSync(path.join(repo, d), { recursive: true }); fs.writeFileSync(path.join(repo, d, "session.jsonl"), lines(...ls)); return path.join(repo, d); };
	const short = c2.slice(0, 12);
	const parent = mk("parent", { assign: { agent: "mastermind" } }), kid = mk("parent/kid", { assign: { agent: "minion" } }, { commit: short });
	const pr = await LintGate.check_task(parent, { origin, main: repo });
	assert.equal(pr.ran, true, "the child's commit is the parent's: " + LintGate.sentence(pr));
	assert.equal(pr.ok, false, "and its regression blocks the parent's landing");
	assert.equal((await LintGate.check_task(mk("lonely", { assign: { agent: "mastermind" } }), { origin, main: repo })).ran, false, "a parent with no child and no commit is still skipped");

	// 7. a hash only in the evidence of the close (close_task passes the text: its own complete line is not written yet)
	const ev = await LintGate.check_task(mk("evidence-only", { assign: { agent: "mastermind" } }), { origin, main: repo, evidence: `monorepo (local): ${short}; design (pushed): 7ea9664` });
	assert.equal(ev.ok, false, "the evidence hash is linted: " + LintGate.sentence(ev));
	assert.equal((await LintGate.check_task(mk("evidence-words", { assign: { agent: "mastermind" } }), { origin, main: repo, evidence: "P0 0 on 72 rows, deadbeef, 20261201, facade" })).ran, false, "numbers and words that are no commit are ignored");

	// 8. a child placed elsewhere: the parent's {"task": "/<url>/"} line names its folder under public/
	mk("public/x/kid", { commit: short });
	const placed = mk("placed", { task: "/x/kid/", type: "Session" });
	assert.equal((await LintGate.check_task(placed, { origin, main: repo })).ok, false, "a child named by a task line is followed");

	// 9. a second repo (design, a starter): a hash in its evidence gets its own base and head
	const repo2 = fs.mkdtempSync(path.join(os.tmpdir(), "lintgate2-"));
	const git2 = (...a) => { const r = spawnSync("git", a, { cwd: repo2, encoding: "utf8", windowsHide: true }); assert.equal(r.status, 0, r.stderr); return r.stdout.trim(); };
	git2("init", "-q");
	fs.mkdirSync(path.join(repo2, "public/q"), { recursive: true });
	fs.writeFileSync(path.join(repo2, "public/q/page.js"), "// page\n"); git2("add", "-A"); git2("-c", "user.name=t", "-c", "user.email=t@t", "commit", "-qm", "one");
	fs.writeFileSync(path.join(repo2, "public/q/style.css"), "a{}\n"); git2("add", "-A"); git2("-c", "user.name=t", "-c", "user.email=t@t", "commit", "-qm", "two");
	const h2 = git2("rev-parse", "--short=10", "HEAD");
	try {
		const two = LintGate.task_changes(mk("two-repos", { assign: { agent: "mastermind" } }), repo, { repos: [repo2], evidence: `monorepo ${short}, design ${h2}` });
		assert.equal(two.length, 2, "one change per repo: " + JSON.stringify(two));
		const second = two.find(c => path.resolve(c.repo).toLowerCase() === path.resolve(repo2).toLowerCase());
		assert.deepEqual(second.files, ["public/q/style.css"], "the second repo's own files");
		assert.equal(second.base, git2("rev-parse", "HEAD~1"), "its base is the parent of its commit");
	} finally { try { fs.rmSync(repo2, { recursive: true, force: true }); } catch {} }
} finally {
	server.close();
	await Browser.close();
	try { fs.rmSync(repo, { recursive: true, force: true }); } catch {}
}
console.log("LintGate: a new P0 blocks, a legacy P0 does not, no web change means no run, task mode reads its commits: ok");
process.exit(0);
