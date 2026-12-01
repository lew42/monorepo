// Splits the "after" drop into its two causes, over the same pages (after-pages.json), both widths, light:
//   v2           the phase-1 run (old checker, old CSS)            lint-out/monorepo-audit-v2/
//   checker      the clip() fix alone (new checker, old CSS)       lint-out/monorepo-audit-checkeronly/
//   fixes        the clip() fix + branch audit/layout-fixes CSS    lint-out/monorepo-audit-after/
// Writes compare.json beside this file: per page and per check P0 for each run, plus the totals.
// node public/framework/ai/sessions/2026/11/30/spawned/mastermind-monorepo-lint/fixes/compare.mjs
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(HERE.slice(0, HERE.lastIndexOf(`${path.sep}sessions${path.sep}`)), "local", "lint-out");
const RUNS = { v2: "monorepo-audit-v2", checker: "monorepo-audit-checkeronly", fixes: "monorepo-audit-after" };
const slug = url => `http://monorepo.localhost${url}`.replace(/^https?:\/\//, "").replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "") || "page";

const pages = JSON.parse(fs.readFileSync(path.join(HERE, "after-pages.json"), "utf8")).map(p => typeof p === "string" ? p : p.url);
const totals = Object.fromEntries(Object.keys(RUNS).map(k => [k, 0]));
const by_check = Object.fromEntries(Object.keys(RUNS).map(k => [k, {}]));
const missing = [];
const rows = pages.map(url => {
	const row = { url };
	for (const [run, dir] of Object.entries(RUNS)){
		row[run] = 0;
		for (const w of [1000, 1920]){
			const f = path.join(OUT, dir, `${slug(url)}-${w}-light.json`);
			if (!fs.existsSync(f)){ missing.push(`${run} ${url} ${w}`); continue; }
			for (const x of JSON.parse(fs.readFileSync(f, "utf8")).findings ?? []){
				if (x.level !== "P0") continue;
				row[run]++; totals[run]++;
				by_check[run][x.check] = (by_check[run][x.check] ?? 0) + 1;
			}
		}
	}
	return row;
});
const result = { pages: rows.length, totals, by_check, missing, rows };
fs.writeFileSync(path.join(HERE, "compare.json"), JSON.stringify(result, null, 1) + "\n");
console.log(JSON.stringify({ totals, by_check, missing: missing.length }, null, 1));
