// Core test of RelativeImports: a temp site with a framework folder, a pages folder and a stand-in public/app.js. Run: node tools/relative-imports.test.mjs
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import Test from "../public/framework/core/Test/Test.js";
import RelativeImports from "./relative-imports.mjs";
import ImportsCheck from "./imports-check.mjs";

const t = new Test("tools/RelativeImports");
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "relative-imports-"));
const put = (rel, text) => { const f = path.join(dir, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, text); };
const get = rel => fs.readFileSync(path.join(dir, rel), "utf8");
const FW = "public/framework";

try {
	put("public/app.js", [
		'export default {};',
		'export * from "./framework/core/App/App.js";',
		'export { default as md, marked } from "./framework/ext/md.js";',
		'export { Doc } from "./framework/ext/Doc/Doc.js";',
		"",
	].join("\n"));
	put(`${FW}/core/App/App.js`, 'export * from "../View/View.js";\nexport class Page {}\n');
	put(`${FW}/core/View/View.js`, "export default class View {}\nexport const { div, span } = {};\nexport { View };\n");
	put(`${FW}/ext/md.js`, "export default function md(){}\nexport const marked = 1;\n");
	put(`${FW}/ext/Doc/Doc.js`, "export class Doc {}\n");
	put(`${FW}/ext/Doc/Doc.css`, ".doc { background: url(/framework/ext/Doc/pic.png); }\n@import \"/framework/ext/Doc/base.css?v=2\";\n");
	put(`${FW}/ext/Doc/pic.png`, "x");
	put(`${FW}/ext/Doc/base.css`, ".b {}\n");
	put(`${FW}/ext/Doc/use.js`, [
		'import View from "/framework/core/View/View.js?v=3";',
		'import { Page, div, md, Doc } from "/app.js";',
		'import {',
		'\tspan,',
		'\tmarked as m',
		'} from "/app.js";',
		'View.stylesheet("/framework/ext/Doc/Doc.css");',
		'const lazy = () => import("/framework/ext/md.js");',
		'const label = "/framework/ext/md.js";   // not an import',
		"",
	].join("\n"));
	put(`${FW}/ext/Doc/hand.js`, 'import app, { div } from "/app.js";\nimport "/app.js";\nconst x = await import("/app.js");\n');
	put(`${FW}/ext/Doc/page.js`, 'import { Page } from "/app.js";\nimport View from "/framework/core/View/View.js";\n');
	put(`${FW}/ext/Doc/probe.mjs`, 'await page.evaluate(() => import("/framework/core/View/View.js"));\n');
	put(`${FW}/ext/Doc/shots/old.js`, 'import View from "/framework/core/View/View.js";\n');

	const tool = new RelativeImports({ repo: dir });
	const plan = tool.plan();
	t.eq(plan.files.map(f => f.file).sort(), [`${FW}/ext/Doc/Doc.css`, `${FW}/ext/Doc/use.js`].sort(), "pages, .mjs scripts, shots folders and files with only hand-fix cases are not edited");
	t.eq(plan.hand.map(h => h.why).sort(), ["default import of /app.js", "dynamic import of /app.js", "side-effect-only import of /app.js"], "default, side-effect and dynamic /app.js imports are listed for hand-fix");
	t.eq([plan.counts.framework, plan.counts.app, plan.counts.stylesheet], [4, 2, 1], "counted by kind");

	const before = new ImportsCheck({ root: FW, base: dir }).run().broken.length;
	const manifest = tool.apply(plan);
	t.ok(/^Server\/moves\/\d{4}-\d\d-\d\d-relative-imports\.json$/.test(manifest) && JSON.parse(get(manifest)).status === "done", "the manifest is in Server/moves/");

	const use = get(`${FW}/ext/Doc/use.js`).split("\n");
	t.eq(use[0], 'import View from "../../core/View/View.js?v=3";', "a /framework path becomes relative and keeps its ?query");
	t.eq(use.slice(1, 4), ['import { Page, div } from "../../core/App/App.js";', 'import md from "../md.js";', 'import { Doc } from "./Doc.js";'], "/app.js names split by where they really live; a default export becomes a default import");
	t.eq(use.slice(4, 6), ['import { span } from "../../core/App/App.js";', 'import { marked as m } from "../md.js";'], "a multi-line import is rewritten and the alias kept");
	t.ok(get(`${FW}/ext/Doc/use.js`).includes('View.stylesheet(import.meta, "./Doc.css");'), "a root-path stylesheet() call takes import.meta and a relative path");
	t.ok(get(`${FW}/ext/Doc/use.js`).includes('import("../md.js")') && get(`${FW}/ext/Doc/use.js`).includes('const label = "/framework/ext/md.js"'), "a dynamic import follows, a plain string does not");
	t.eq(get(`${FW}/ext/Doc/Doc.css`), '.doc { background: url(./pic.png); }\n@import "./base.css?v=2";\n', "css url() and @import follow");
	t.eq(get(`${FW}/ext/Doc/page.js`), 'import { Page } from "/app.js";\nimport View from "/framework/core/View/View.js";\n', "a page.js is untouched");
	t.eq(get(`${FW}/ext/Doc/probe.mjs`), 'await page.evaluate(() => import("/framework/core/View/View.js"));\n', "a .mjs script is untouched: its import runs in a browser page");
	t.eq(new ImportsCheck({ root: FW, base: dir }).run().broken.length, before, "the checker finds nothing newly broken");
	t.eq(new RelativeImports({ repo: dir }).plan().counts.edits, 0, "a second run has nothing left to do");
} finally {
	fs.rmSync(dir, { recursive: true, force: true });
}
t.done();
