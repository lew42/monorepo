// Copy of ../audit/run-audit.mjs for the "after" pass: lints the live pages but loads
// /framework/* from a worktree (--framework), and reads its own page list (AUDIT_PAGES)
// instead of ../audit/pages.json, so it only re-runs the pages this task's fixes touch.
// node public/framework/ai/sessions/2026/11/30/spawned/mastermind-monorepo-lint/fixes/run-after.mjs --framework <dir>
import fs from "fs";
import path from "path";
import { fileURLToPath, pathToFileURL } from "url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT_URL = "http://monorepo.localhost";
function repoRoot(){
	let dir = HERE;
	for (let i = 0; i < 20; i++){
		if (fs.existsSync(path.join(dir, ".git"))) return dir;
		dir = path.dirname(dir);
	}
	throw new Error("repo root not found");
}
const REPO = repoRoot();
const OUT_DIR = path.join(REPO, "public", "framework", "ai", "local", "lint-out", process.env.AUDIT_OUT || "monorepo-audit-after");
const WIDTHS = [1000, 1920];
const MODE = "light";
const CONCURRENCY = 4;

const args = process.argv.slice(2);
const flag = name => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : null; };
const framework = flag("framework");
const pagesFile = process.env.AUDIT_PAGES ?? path.join(HERE, "after-pages.json");

const { default: L42Lint } = await import(pathToFileURL(path.join(REPO, "public", "framework", "lew42", "lint", "L42Lint.mjs")).href);

fs.mkdirSync(OUT_DIR, { recursive: true });

// after-pages.json is a flat array of urls (../audit/pages.json is [{url}, ...]); accept either.
const raw = JSON.parse(fs.readFileSync(pagesFile, "utf8"));
const pages = raw.map(p => typeof p === "string" ? { url: p } : p);

function done(url){
	const slug = L42Lint.slug(url);
	return WIDTHS.every(w => fs.existsSync(path.join(OUT_DIR, `${slug}-${w}-${MODE}.json`)));
}

const todo = pages.filter(p => !done(`${ROOT_URL}${p.url}`));
console.log(`${pages.length} pages, ${pages.length - todo.length} already done, ${todo.length} to run`);

const errors = [];
let i = 0, okCount = 0;

async function worker(){
	while (i < todo.length){
		const idx = i++;
		const { url } = todo[idx];
		const full = `${ROOT_URL}${url}`;
		process.stdout.write(`[${idx + 1}/${todo.length}] ${url}\n`);
		try {
			const results = await L42Lint.run(full, { widths: WIDTHS, modes: [MODE], out: OUT_DIR, framework });
			for (const r of results){
				if (r.error) errors.push({ url, width: r.width, mode: r.mode, error: r.error });
			}
			okCount++;
		} catch (e){
			errors.push({ url, width: null, mode: null, error: e.message.split("\n")[0] });
			for (const w of WIDTHS){
				const slug = L42Lint.slug(full);
				const f = path.join(OUT_DIR, `${slug}-${w}-${MODE}.json`);
				if (!fs.existsSync(f)) fs.writeFileSync(f, JSON.stringify({ url: full, width: w, mode: MODE, count: { P0: 0, P1: 0 }, findings: [], error: e.message.split("\n")[0] }, null, 2));
			}
		}
	}
}

await Promise.all(Array.from({ length: CONCURRENCY }, worker));

fs.writeFileSync(path.join(HERE, process.env.AUDIT_ERRORS_FILE || "run-after-errors.json"), JSON.stringify(errors, null, 2) + "\n");
console.log(`done: ${okCount} ran clean, ${errors.length} errors. Errors written to run-after-errors.json. Output in ${OUT_DIR}`);
