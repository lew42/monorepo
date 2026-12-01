// Core test of Move: a temp git repo, a folder moved down a level then up two, and a dry run. Run: node tools/move.test.mjs
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import Test from "../public/framework/core/Test/Test.js";
import Move from "./move.mjs";

const t = new Test("tools/Move");
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "move-"));
const put = (rel, text) => { const f = path.join(dir, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, text); };
const get = rel => fs.readFileSync(path.join(dir, rel), "utf8");
const git = (...args) => execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", "-c", "core.autocrlf=false", ...args], { cwd: dir, encoding: "utf8", windowsHide: true });
const snapshot = () => {
	const out = {}, walk = d => { for (const e of fs.readdirSync(d, { withFileTypes: true })){ const p = path.join(d, e.name); if (e.name === ".git") continue; if (e.isDirectory()) walk(p); else out[path.relative(dir, p)] = fs.readFileSync(p, "utf8"); } };
	walk(dir);
	return out;
};
const NEST = "public/framework/ui";

try {
	put("public/app.js", "export default class App {}\n");
	put("public/framework/core/A/A.js", "export default class A {}\n");
	put("public/framework/core/A/pic.png", "png");
	put(`${NEST}/deep/nest/Thing.js`, [
		'import App from "/app.js";',
		'import A from "/framework/core/A/A.js";',
		'import B from "../../../core/A/A.js";',
		'export const css = new URL("./Thing.css", import.meta.url);',
		"",
	].join("\n"));
	put(`${NEST}/deep/nest/Thing.css`, ".thing { background: url(../../../core/A/pic.png); }\n");
	put(`${NEST}/deep/nest/readme.md`, "# Thing\n");
	put(`${NEST}/readme.md`, "# ui\n\n- [Thing](./deep/nest/readme.md)\n");
	put(`${NEST}/deep/files.jsonl`, '{"file":"nest/Thing.js"}\n{"file":"nest/readme.md"}\n');
	put(`${NEST}/page.jsonl`, '{"class":"/framework/ui/deep/nest/Thing.js","title":"the deep nest","css":"public/framework/ui/deep/nest/Thing.css"}\n{"note":"unrelated nest text"}\n');
	put("public/framework/use-abs.js", 'import Thing from "/framework/ui/deep/nest/Thing.js";\n');
	put("public/framework/core/use-rel.js", 'import Thing from "../ui/deep/nest/Thing.js";\n');
	git("init", "-q");
	git("add", "-A");
	git("commit", "-q", "-m", "fixture");

	const check = () => new Move({ repo: dir, from: "x", to: "y" }).check();
	t.eq(check().broken, [], "the fixture starts clean");

	// A dry run changes nothing at all.
	const before = snapshot();
	const dry = new Move({ repo: dir, from: "/framework/ui/deep/nest", to: "/framework/ui/deep/more/nest" }).run({ dry: true });
	t.eq([dry.from, dry.to], [`${NEST}/deep/nest`, `${NEST}/deep/more/nest`], "a site url becomes a repo path");
	t.ok(dry.summary.paths >= 8, "the dry run planned the edits");
	t.eq(snapshot(), before, "a dry run changes nothing on disk");
	t.ok(!fs.existsSync(path.join(dir, "Server/moves")) && git("status", "--porcelain") === "", "no manifest, and git sees nothing");

	// Down a level.
	let r = new Move({ repo: dir, from: `${NEST}/deep/nest`, to: `${NEST}/deep/more/nest` }).run();
	t.eq([r.ok, r.fresh.length, r.before.broken.length, r.after.broken.length], [true, 0, 0, 0], "moved down: the checker passes before and after");
	t.ok(get("public/framework/use-abs.js").startsWith('import Thing from "/framework/ui/deep/more/nest/Thing.js"'), "an absolute import stays absolute");
	t.ok(get("public/framework/core/use-rel.js").startsWith('import Thing from "../ui/deep/more/nest/Thing.js"'), "a relative import stays relative");
	let thing = get(`${NEST}/deep/more/nest/Thing.js`);
	t.ok(thing.includes('"/app.js"') && thing.includes('"/framework/core/A/A.js"'), "inside the moved file, absolute imports are untouched");
	t.ok(thing.includes('"../../../../core/A/A.js"'), "and the relative one is re-aimed one level deeper");
	t.ok(get(`${NEST}/deep/more/nest/Thing.css`).includes("url(../../../../core/A/pic.png)"), "a css url() is re-aimed too");
	t.ok(get(`${NEST}/readme.md`).includes("(./deep/more/nest/readme.md)"), "the readme link follows");
	t.ok(get(`${NEST}/deep/files.jsonl`).startsWith('{"file":"more/nest/Thing.js"}\n{"file":"more/nest/readme.md"}'), "files.jsonl values follow, one object per line");
	let page = get(`${NEST}/page.jsonl`).split("\n");
	t.ok(page[0].includes('"class":"/framework/ui/deep/more/nest/Thing.js"') && page[0].includes('"css":"public/framework/ui/deep/more/nest/Thing.css"') && page[0].includes('"title":"the deep nest"'), "page.jsonl: the url and the repo path follow, a title that only looks similar does not");
	t.ok(page.every(l => !l || JSON.parse(l)), "every jsonl line is still valid json");
	t.ok(/^R/m.test(git("status", "--porcelain")) && !fs.existsSync(path.join(dir, `${NEST}/deep/nest`)), "git status shows a rename");
	t.ok(fs.existsSync(path.join(dir, r.manifest)) && /^Server\/moves\/\d{4}-\d\d-\d\d-/.test(r.manifest), "the manifest is in Server/moves/");

	// Up two.
	r = new Move({ repo: dir, from: `${NEST}/deep/more/nest`, to: `${NEST}/nest` }).run();
	t.eq([r.ok, r.fresh.length, r.after.broken.length], [true, 0, 0], "moved up two: the checker passes");
	t.ok(get("public/framework/use-abs.js").startsWith('import Thing from "/framework/ui/nest/Thing.js"'), "absolute again");
	t.ok(get("public/framework/core/use-rel.js").startsWith('import Thing from "../ui/nest/Thing.js"'), "relative again");
	thing = get(`${NEST}/nest/Thing.js`);
	t.ok(thing.includes('"/app.js"') && thing.includes('"../../core/A/A.js"') && thing.includes('"/framework/core/A/A.js"'), "inside the moved file: both styles kept, the relative one re-aimed");
	t.ok(get(`${NEST}/readme.md`).includes("(./nest/readme.md)"), "the readme link follows up");
	t.ok(get(`${NEST}/deep/files.jsonl`).startsWith('{"file":"../nest/Thing.js"}'), "files.jsonl follows up");
	t.ok(get(`${NEST}/page.jsonl`).includes('"class":"/framework/ui/nest/Thing.js"'), "page.jsonl follows up");
	t.ok(/^R/m.test(git("status", "--porcelain")), "git status shows a rename");

	// Undo puts the last move back, links and all.
	Move.undo(dir, r.manifest);
	t.ok(fs.existsSync(path.join(dir, `${NEST}/deep/more/nest/Thing.js`)) && get("public/framework/use-abs.js").includes("/framework/ui/deep/more/nest/Thing.js"), "--undo restores the move");
	t.eq(check().broken, [], "and the tree is clean again");
} finally {
	fs.rmSync(dir, { recursive: true, force: true });
}
t.done();
