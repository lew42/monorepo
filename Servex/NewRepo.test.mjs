/* node Servex/NewRepo.test.mjs — new_repo refuses a taken name, and makes, names, registers and starts a free one.
 * GitHub, git and Servex are fakes; the template is a few files written into a temp folder. */
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import NewRepo from "./NewRepo.js";

const root = fs.mkdtempSync(path.join(os.tmpdir(), "newrepo-"));
const calls = [], github = new Set(["design"]), added = [];
const template = {
	"package.json": `{\n  "name": "starter",\n  "description": "starter.localhost: this repo"\n}\n`,
	"public/index.html": "<title>starter</title>",
	"public/page.jsonl": `{"title":"starter"}\n{"content":{"add":{"text":"item({path: \\"starter.localhost/\\"})"}}}\n`,
	"README.md": "# starter\n\nRuns at http://starter.localhost/, made from the `lew42/starter` template. Start: start_server({name: \"starter\"}). Cloud: add_repo lew42/starter\n"
};
const fetch = async (url, o = {}) => {
	calls.push(`${o.method ?? "GET"} ${url.replace(NewRepo.API, "")}`);
	const m = /\/repos\/lew42\/([^/]+)$/.exec(url);
	if (m && (o.method ?? "GET") === "GET") return { status: github.has(m[1]) ? 200 : 404, ok: github.has(m[1]), json: async () => ({}) };
	if (/\/generate$/.test(url)){ const b = JSON.parse(o.body); github.add(b.name); return { status: 201, json: async () => ({ html_url: `https://github.com/lew42/${b.name}`, clone_url: `https://github.com/lew42/${b.name}.git`, private: b.private }) }; }
	return { status: 200, ok: true, json: async () => ({}) };   // the started server's home page
};
let empty_clones = 1;   // the first clone comes back empty, as GitHub's can
const run = (cmd, args, opts = {}) => {
	calls.push(`${cmd} ${args[0]}`);
	if (args[0] === "credential") return "protocol=https\nhost=github.com\nusername=x\npassword=tok123\n";
	if (args[0] === "clone"){
		const dir = args[2]; fs.mkdirSync(dir, { recursive: true });
		if (empty_clones-- > 0) return "";
		for (const [f, s] of Object.entries(template)){ fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true }); fs.writeFileSync(path.join(dir, f), s); }
	}
	return "";
};
const servex = {
	projects: [{ name: "monorepo" }],
	project(n){ return this.projects.find(p => p.name === n); },
	add(dir){ const p = { name: path.basename(dir), port: 3199 }; this.projects.push(p); added.push(dir); return p; },
	command: async (n, verb) => calls.push(`servex ${verb} ${n}`),
	url: n => `http://${n}.localhost/`
};
const nr = new NewRepo({ servex, root, fetch, run, wait_ms: 1 });

assert.match(await nr.refuse("Bad_Name"), /not a usable name/);
assert.match(await nr.refuse("design"), /github.com\/lew42\/design already exists/);
assert.match(await nr.refuse("monorepo"), /Servex already has a project/);
fs.mkdirSync(path.join(root, "taken"));
assert.match(await nr.refuse("taken"), /already exists/);
await assert.rejects(nr.create({ name: "design" }), /already exists/, "create refuses too, before making anything");
assert.ok(!calls.some(c => c.includes("/generate")), "a refused name never reaches generate");

const r = await nr.create({ name: "garden" });
assert.equal(r.url, "http://garden.localhost/");
assert.equal(r.repo, "https://github.com/lew42/garden");
assert.equal(r.private, true, "private by default");
assert.equal(r.dir, path.join(root, "garden").split(path.sep).join("/"));
const read = f => fs.readFileSync(path.join(root, "garden", f), "utf8");
assert.match(read("package.json"), /"name": "garden"/);
assert.match(read("package.json"), /garden\.localhost/);
assert.equal(read("public/index.html"), "<title>garden</title>");
assert.match(read("public/page.jsonl"), /"title":"garden".*\n.*garden\.localhost/);
assert.match(read("README.md"), /^# garden\n[\s\S]*garden\.localhost[\s\S]*made from the `lew42\/starter` template[\s\S]*\{name: "garden"\}[\s\S]*add_repo lew42\/garden/, "names itself, keeps where it came from");
assert.equal(calls.filter(c => c === "git clone").length, 2, "an empty clone is tried again");
assert.deepEqual(calls.filter(c => /^git (add|commit|push)$/.test(c)), ["git add", "git commit", "git push"]);
assert.deepEqual(added, [path.resolve(root, "garden")]);
assert.ok(calls.includes("servex start garden"));
assert.ok(!JSON.stringify(r).includes("tok123"), "the token never leaves the class");

fs.rmSync(root, { recursive: true, force: true });
console.log("NewRepo.test: 22 checks pass");
