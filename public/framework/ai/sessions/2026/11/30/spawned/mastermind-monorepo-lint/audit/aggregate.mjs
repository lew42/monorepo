// Aggregate the raw lint-out/*.json files into summary.json: per-page counts, per-check totals,
// and root-cause buckets (check + normalised selector key) for P0 and P1 separately.
// node public/framework/ai/sessions/2026/11/30/spawned/mastermind-monorepo-lint/audit/aggregate.mjs
import fs from "fs";
import path from "path";
import { fileURLToPath, pathToFileURL } from "url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
function repoRoot(){
	let dir = HERE;
	for (let i = 0; i < 20; i++){
		if (fs.existsSync(path.join(dir, ".git"))) return dir;
		dir = path.dirname(dir);
	}
	throw new Error("repo root not found");
}
const REPO = repoRoot();
const OUT_DIR = path.join(REPO, "public", "framework", "ai", "local", "lint-out", process.env.AUDIT_OUT || "monorepo-audit");
const { default: L42Lint } = await import(pathToFileURL(path.join(REPO, "public", "framework", "lew42", "lint", "L42Lint.mjs")).href);

const pages = JSON.parse(fs.readFileSync(path.join(HERE, "pages.json"), "utf8"));

// A normalised selector key: the last 1-2 class names, ids and nth-child stripped.
// e.g. "div.card.pad > span#foo:nth-child(3)" -> ".card.pad > span"
function selectorKey(sel){
	if (!sel) return "(no-selector)";
	const parts = sel.split(">").map(s => s.trim());
	const last2 = parts.slice(-2).map(p => p
		.replace(/:nth-child\(\d+\)/g, "")
		.replace(/#[^.\s[]+/g, "")
		.replace(/\[[^\]]*\]/g, "")
	);
	const joined = last2.join(" > ").trim();
	return joined || "(no-selector)";
}

const pageRows = [];
const checkTotals = {}; // check -> {P0,P1}
const bucketsP0 = new Map(); // "check|key" -> {check,key,count,pages:Set,example_url,example_selector}
const bucketsP1 = new Map();

function bucketOf(map, check, key){
	const bk = `${check}|${key}`;
	let b = map.get(bk);
	if (!b){
		b = { check, key, count: 0, pages: new Set(), example_url: null, example_selector: null };
		map.set(bk, b);
	}
	return b;
}

let sumPagePdZero = 0; // sanity: sum of per-page P0 across 1000+1920

for (const { url } of pages){
	const full = `http://monorepo.localhost${url}`;
	const slug = L42Lint.slug(full);
	const row = { url, P0_1000: null, P0_1920: null, P1_1000: null, P1_1920: null, error: null };
	for (const width of [1000, 1920]){
		const file = path.join(OUT_DIR, `${slug}-${width}-light.json`);
		if (!fs.existsSync(file)){ row.error = (row.error ? row.error + "; " : "") + `missing ${width}`; continue; }
		let data;
		try { data = JSON.parse(fs.readFileSync(file, "utf8")); } catch (e){ row.error = (row.error ? row.error + "; " : "") + `bad json ${width}: ${e.message}`; continue; }
		if (data.error) row.error = (row.error ? row.error + "; " : "") + `${width}: ${data.error}`;
		row[`P0_${width}`] = data.count?.P0 ?? 0;
		row[`P1_${width}`] = data.count?.P1 ?? 0;
		sumPagePdZero += row[`P0_${width}`] ?? 0;
		for (const f of data.findings ?? []){
			checkTotals[f.check] ??= { P0: 0, P1: 0 };
			checkTotals[f.check][f.level]++;
			const key = selectorKey(f.selector);
			const map = f.level === "P0" ? bucketsP0 : bucketsP1;
			const b = bucketOf(map, f.check, key);
			b.count++;
			b.pages.add(url);
			if (!b.example_url){
				b.example_url = url;
				b.example_selector = f.selector;
				b.example_width = width;
				b.example_rect = f.rect;
			}
		}
	}
	pageRows.push(row);
}

pageRows.sort((a, b) => ((b.P0_1000 ?? 0) + (b.P0_1920 ?? 0)) - ((a.P0_1000 ?? 0) + (a.P0_1920 ?? 0)));

function finishBuckets(map){
	return [...map.values()]
		.map(b => ({ check: b.check, key: b.key, count: b.count, pages: b.pages.size, example_url: b.example_url, example_selector: b.example_selector, example_width: b.example_width, example_rect: b.example_rect }))
		.sort((a, b) => b.count - a.count);
}
const bucketListP0 = finishBuckets(bucketsP0);
const bucketListP1 = finishBuckets(bucketsP1);

const totalP0 = pageRows.reduce((s, r) => s + (r.P0_1000 ?? 0) + (r.P0_1920 ?? 0), 0);
const totalP1 = pageRows.reduce((s, r) => s + (r.P1_1000 ?? 0) + (r.P1_1920 ?? 0), 0);
const bucketP0Sum = bucketListP0.reduce((s, b) => s + b.count, 0);
const bucketP1Sum = bucketListP1.reduce((s, b) => s + b.count, 0);
const erroredPages = pageRows.filter(r => r.error).length;

const summary = {
	pages_run: pageRows.length,
	errored_pages: erroredPages,
	total_P0: totalP0,
	total_P1: totalP1,
	bucket_P0_sum: bucketP0Sum,
	bucket_P1_sum: bucketP1Sum,
	numbers_agree: totalP0 === bucketP0Sum,
	check_totals: checkTotals,
	pages: pageRows,
	buckets_P0: bucketListP0,
	buckets_P1: bucketListP1,
};

fs.writeFileSync(path.join(HERE, process.env.AUDIT_SUMMARY_FILE || "summary.json"), JSON.stringify(summary, null, 2) + "\n");
console.log(`pages_run=${summary.pages_run} errored=${erroredPages} total_P0=${totalP0} total_P1=${totalP1}`);
console.log(`bucket_P0_sum=${bucketP0Sum} (agree: ${summary.numbers_agree}) bucket_P1_sum=${bucketP1Sum}`);
console.log(`top 5 P0 buckets:`, bucketListP0.slice(0, 5).map(b => `${b.check}/${b.key} x${b.count}`));
