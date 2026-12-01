// Core test of ImportsCheck: a temp site, one clean pass, then one broken import, a comment, a bare package and a wrong-case path. Run: node tools/imports-check.test.mjs
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import Test from "../public/framework/core/Test/Test.js";
import ImportsCheck from "./imports-check.mjs";

const t = new Test("tools/ImportsCheck");
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "imports-check-"));
const put = (rel, text) => { const f = path.join(dir, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, text); };
const check = (root = "public/framework") => new ImportsCheck({ root, site: "public", base: dir }).run();
const cli = (...args) => spawnSync(process.execPath, [fileURLToPath(new URL("./imports-check.mjs", import.meta.url)), ...args], { cwd: dir, encoding: "utf8", windowsHide: true });

try {
	put("public/app.js", "export default class App {}\n");
	put("public/framework/a/A.js", "export default class A {}\n");
	put("public/framework/a/pic.png", "x");
	put("public/framework/Foo.js", "export default 1;\n");
	put("public/framework/a/use.js", [
		'import App from "/app.js";',
		'import A from "./A.js";',
		'import { x } from "../Foo.js";',
		'export * from "./A.js";',
		'const lazy = () => import("./A.js");',
		'const pic = new URL("./pic.png", import.meta.url);',
		'import fs from "node:fs";',
		'import express from "express";',
		'// import "/ghost.js";',
		'/* import "/ghost.js"; */',
		'const s = "http://example.com/ghost.js"; const r = /["\']\\/ghost.js/;',
		"const tpl = import(`./${name}.js`);",
		'const cat = import("/framework/" + name + ".js");',
		"",
	].join("\n"));
	put("public/framework/a/style.css", '@import "./base.css";\n/* url(/ghost.png) */\n.x { background: url(pic.png); content: "url(/ghost.png)"; }\n.y { background: url("data:image/png;base64,AAA"); mask: url(#m); }\n');
	put("public/framework/a/base.css", ".b {}\n");

	let r = check();
	t.eq(r.broken, [], "a clean tree has no broken imports");
	t.eq(r.scanned, 5, "it scanned the five js and css files under framework");
	t.eq(r.imports, 8, "it counted the eight real specifiers (not comments, packages, data: urls or built-up strings)");
	let c = cli("public/framework", "--site", "public");
	t.eq(c.status, 0, "the command exits 0 when clean");
	t.ok(/0 broken/.test(c.stdout), "and says 0 broken");

	put("public/framework/a/use.js", fs.readFileSync(path.join(dir, "public/framework/a/use.js"), "utf8") + 'import "/framework/missing.js";\n');
	r = check();
	t.eq(r.broken.length, 1, "one broken import");
	t.eq([r.broken[0].file, r.broken[0].line, r.broken[0].spec], ["public/framework/a/use.js", 14, "/framework/missing.js"], "named by file, line and specifier");
	t.eq(r.broken[0].resolved, "public/framework/missing.js", "with the path it resolved to");
	c = cli("public/framework", "--site", "public");
	t.eq(c.status, 1, "the command exits 1 when something is broken");
	t.ok(/use\.js:14 {2}\/framework\/missing\.js/.test(c.stdout), "and prints file:line  specifier");
	t.eq(JSON.parse(cli("public/framework", "--site", "public", "--json").stdout).broken.length, 1, "--json prints the same result");

	put("public/framework/a/use.js", 'import Foo from "../foo.js";\nimport "./nothing.js";\n');
	r = check();
	t.eq(r.broken.length, 2, "a wrong-case name and a missing name are both broken");
	t.ok(/case mismatch: the real name is Foo\.js/.test(r.broken[0].why), "the case mismatch says the real name");
	t.ok(/no such file/.test(r.broken[1].why), "a missing file says so");

	put("public/framework/a/use.js", 'import "./A.js";\n');
	put("public/framework/a/style.css", ".z { background: url(Pic.png); }\n");
	r = check();
	t.eq(r.broken.map(b => `${b.file}:${b.line}`), ["public/framework/a/style.css:1"], "a wrong-case css url() is caught too");
} finally {
	fs.rmSync(dir, { recursive: true, force: true });
}
t.done();
