#!/usr/bin/env node
/* lint.mjs — the layout-law CLI.
 *   node public/framework/lew42/lint/lint.mjs <url> [--widths 500,1920] [--modes light] [--out dir] [--framework dir] [--site dir] [--json]
 * Prints one line per width x mode, then the P0 findings. Exit 1 when any P0.
 * --site <dir>: route any same-origin path to <dir>/<path> when that file exists (a worktree's whole public/,
 * so a design-site page can lint against another repo's checkout), falling through to the network otherwise.
 */
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const { default: L42Lint } = await import(pathToFileURL(path.join(HERE, "L42Lint.mjs")).href);

const args = process.argv.slice(2);
const url = args.find(a => !a.startsWith("--"));
if (!url){ console.error("usage: node lint.mjs <url> [--widths 500,1920] [--modes light] [--out dir] [--framework dir] [--site dir] [--json]"); process.exit(2); }

const flag = name => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : null; };
const widths = flag("widths")?.split(",").map(Number);
const modes = flag("modes")?.split(",");
const out = flag("out") ?? path.join(HERE, "..", "..", "ai", "local", "lint-out");
const framework = flag("framework");
const site = flag("site");
const asJson = args.includes("--json");

const results = await L42Lint.run(url, { widths, modes, out, framework, site });

if (asJson){
	console.log(JSON.stringify(results, null, 2));
} else {
	for (const r of results){
		if (r.error){ console.log(`${r.width} ${r.mode}  FAILED: ${r.error}`); continue; }
		console.log(`${r.width} ${r.mode}  P0 ${r.count.P0}  P1 ${r.count.P1}  shot: ${r.shot ?? "(none)"}`);
	}
	const p0 = results.flatMap(r => r.findings.filter(f => f.level === "P0"));
	if (p0.length){
		console.log("\nP0 findings:");
		for (const f of p0) console.log(`  Law ${f.law}: ${f.check} — ${f.msg} (${f.selector})`);
	}
}

process.exit(results.some(r => r.count.P0 > 0) ? 1 : 0);
