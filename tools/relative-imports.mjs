#!/usr/bin/env node
// tools/relative-imports.mjs — inside public/framework, every "/framework/…" and "/app.js" import becomes a relative one.
//
//   node tools/relative-imports.mjs [--dry-run] [--repo <dir>] [--root public/framework]
// Dry run prints `file:line  old → new` for every edit and the counts, and writes nothing. Applying writes the manifest
// Server/moves/<date>-relative-imports.json (every file, line, old and new) BEFORE it touches a file. Reverting is one `git revert` of the commit.
// Rules and the cases it leaves alone: tools/readme.md. The specifier finder is ImportsCheck's (tools/imports-check.mjs); there is no second parser.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ImportsCheck from "./imports-check.mjs";

export default class RelativeImports {
	static HERE = path.dirname(fileURLToPath(import.meta.url));
	// Pages and page fixtures are consumers: they keep /framework/… and /app.js. A .mjs file is a node script or test whose
	// import("/framework/…") strings run inside a browser page (page.evaluate), where a relative path would resolve against the page.
	static SKIP_FILE = /(^|\/)(page\.js|[^/]*\.fixture\.js|[^/]*\.mjs)$/;
	static SKIP_DIR = /(^|\/)(scratch|shots)\//;

	constructor({ repo = path.join(RelativeImports.HERE, ".."), root = "public/framework", site = "public" } = {}){
		this.repo = path.resolve(repo);
		this.site = path.join(this.repo, site);
		this.check = new ImportsCheck({ root, site, base: this.repo });
		this.exports_cache = new Map();
	}

	rel(abs){ return path.relative(this.repo, abs).split(path.sep).join("/"); }
	site_rel(abs){ return path.relative(this.site, abs).split(path.sep).join("/"); }

	// "/framework/a/b.js?x#y" read from `file` -> "../a/b.js?x#y", always starting with ./ or ../
	relative(spec, file){
		const m = /^([^?#]*)(.*)$/.exec(spec);
		let r = path.posix.relative(path.posix.dirname(this.site_rel(file)), m[1].replace(/^\//, ""));
		if (!r.startsWith(".")) r = "./" + r;
		return r + m[2];
	}

	// The files in scope.
	files(){
		return this.check.files().filter(f => { const r = this.site_rel(f); return !RelativeImports.SKIP_FILE.test(r) && !RelativeImports.SKIP_DIR.test(r); });
	}

	// ---- what a module exports: Map name -> {file, name}, found by reading its export statements (re-exports followed, not drilled into) ----

	static word(t, ...vs){ return t && t.t === "word" && (!vs.length || vs.includes(t.v)); }
	static punct(t, ...vs){ return t && t.t === "p" && vs.includes(t.v); }

	// The names in `{ a, b as c, default as d }` starting at the "{" token k: [{from, to}], and the index after the "}".
	static braces(tk, k){
		const out = []; let i = k + 1;
		while (i < tk.length && !RelativeImports.punct(tk[i], "}")){
			if (RelativeImports.word(tk[i]) && RelativeImports.word(tk[i + 1], "as") && tk[i + 2]?.t === "word"){ out.push({ from: tk[i].v, to: tk[i + 2].v }); i += 3; }
			else if (RelativeImports.word(tk[i])){ out.push({ from: tk[i].v, to: tk[i].v }); i++; }
			else i++;   // commas
		}
		return { names: out, next: i + 1 };
	}

	exports_of(file){
		if (this.exports_cache.has(file)) return this.exports_cache.get(file);
		const map = new Map(); this.exports_cache.set(file, map);
		let src; try { src = fs.readFileSync(file, "utf8"); } catch { return map; }
		const tk = ImportsCheck.lex(src), target = spec => this.resolve_spec(spec, file);
		const { word, punct } = RelativeImports;
		for (let k = 0; k < tk.length; k++){
			if (!word(tk[k], "export")) continue;
			const t = tk[k + 1];
			if (punct(t, "*")){
				if (word(tk[k + 2], "as")){ map.set(tk[k + 3].v, { file, name: tk[k + 3].v }); continue; }
				const t2 = tk[k + 3]?.t === "str" ? tk[k + 3] : null, f = t2 && target(t2.v);
				if (f) for (const [n, v] of this.exports_of(f)) if (n !== "default" && !map.has(n)) map.set(n, { file: f, name: n });
			} else if (punct(t, "{")){
				const { names, next } = RelativeImports.braces(tk, k + 1);
				const t2 = word(tk[next], "from") && tk[next + 1]?.t === "str" ? tk[next + 1] : null;
				const f = t2 ? target(t2.v) : null;
				for (const n of names) map.set(n.to, f ? { file: f, name: n.from } : { file, name: n.from, local: true });
			} else if (word(t, "default")) map.set("default", { file, name: "default", local: true });
			else if (word(t, "const", "let", "var", "function", "class") || word(t, "async")){
				let j = k + 1; while (word(tk[j], "async", "function", "const", "let", "var", "class") || punct(tk[j], "*")) j++;
				if (punct(tk[j], "{")){ for (const n of RelativeImports.braces(tk, j).names) map.set(n.to, { file, name: n.to, local: true }); }   // export const { a, b } = …
				else if (word(tk[j])) map.set(tk[j].v, { file, name: tk[j].v, local: true });
			}
		}
		return map;
	}

	// An absolute specifier ("/x.js") or a relative one, read from `file`, to an absolute path; null for anything else.
	resolve_spec(spec, file){
		if (spec.startsWith("/")) return path.join(this.site, spec);
		if (spec.startsWith(".")) return path.resolve(path.dirname(file), spec);
		return null;
	}

	// ---- planning ----

	// Where each name that /app.js offers really lives: Map name -> {file, name}. Names it only defines itself (default, `app`) are absent.
	app_exports(){
		if (this._app) return this._app;
		const map = new Map(), app = path.join(this.site, "app.js");
		for (const [n, v] of this.exports_of(app)) if (!v.local) map.set(n, v);
		return this._app = map;
	}

	// One file -> {edits, hand}. An edit is {start, end, line, old, new}; `hand` lists what was left alone and why.
	plan_file(file){
		const src = fs.readFileSync(file, "utf8");
		const tk = ImportsCheck.lex(src), starts = ImportsCheck.line_starts(src), css = file.endsWith(".css");
		const edits = [], hand = [];
		const line = i => ImportsCheck.line_of(starts, i);
		const eol = src.includes("\r\n") ? "\r\n" : "\n";
		const add = (start, end, to, kind) => edits.push({ start, end, line: line(start), old: src.slice(start, end), new: to, kind });
		const is_app = s => s === "/app.js" || /^\/app\.js[?#]/.test(s);

		if (css){
			for (const s of ImportsCheck.css_specs(src)) if (s.spec.startsWith("/framework/")) add(s.index, s.index + s.spec.length, this.relative(s.spec, file), "framework");
			return { edits, hand };
		}

		const specs = new Map(ImportsCheck.js_specs(src).map(s => [s.index, s]));
		const { word, punct } = RelativeImports;
		tk.forEach((t, k) => {
			if (t.t !== "str") return;
			const spec = t.v, at = t.i + 1;
			const stylesheet = word(tk[k - 2], "stylesheet") && punct(tk[k - 1], "(");
			if (stylesheet && spec.startsWith("/framework/") && /\.css([?#].*)?$/.test(spec)){
				if (src.slice(at, at + spec.length) !== spec) return hand.push({ line: line(t.i), why: "stylesheet path with an escape", text: spec });
				add(t.i, t.i + spec.length + 2, `import.meta, ${JSON.stringify(this.relative(spec, file))}`, "stylesheet");
				return;
			}
			const found = specs.get(t.i);
			if (!found) return;
			if (is_app(spec)){
				const r = this.plan_app(tk, k, src, file, eol);
				if (r.hand) hand.push({ line: line(t.i), why: r.hand, text: src.slice(src.lastIndexOf("\n", t.i) + 1, src.indexOf("\n", t.i) < 0 ? undefined : src.indexOf("\n", t.i)).trim() });
				else add(r.start, t.i + spec.length + 2, r.text, "app");
				return;
			}
			if (spec.startsWith("/framework/")){
				if (src.slice(at, at + spec.length) !== spec) return hand.push({ line: line(t.i), why: "specifier with an escape", text: spec });
				add(at, at + spec.length, this.relative(spec, file), "framework");
			}
		});
		return { edits, hand };
	}

	// The import/export statement whose string is token k and which names /app.js -> {start, text} or {hand: why}.
	plan_app(tk, k, src, file, eol){
		const { word, punct } = RelativeImports;
		const p1 = tk[k - 1];
		if (punct(p1, "(")) return { hand: "dynamic import of /app.js" };
		if (word(p1, "import")) return { hand: "side-effect-only import of /app.js" };
		if (!word(p1, "from")) return { hand: "unrecognised form" };
		let j = k - 2; while (j >= 0 && !word(tk[j], "import", "export")) j--;
		if (j < 0) return { hand: "unrecognised form" };
		const kw = tk[j].v, head = tk[j + 1];
		if (!punct(head, "{")) return { hand: punct(head, "*") ? "namespace import of /app.js" : "default import of /app.js" };
		const { names, next } = RelativeImports.braces(tk, j + 1);
		if (!word(tk[next], "from") || next + 1 !== k) return { hand: "unrecognised form" };
		const body = src.slice(tk[j].i, tk[k].i);
		if (/\/\/|\/\*/.test(body)) return { hand: "comment inside the import" };
		const app = this.app_exports(), by = new Map();   // target file -> {def, named: []}
		for (const n of names){
			const v = app.get(n.from);
			if (!v) return { hand: `/app.js itself defines ${n.from}` };
			if (!by.has(v.file)) by.set(v.file, { def: null, named: [] });
			const g = by.get(v.file);
			if (v.name === "default") g.def = n.to; else g.named.push(v.name === n.to ? n.to : `${v.name} as ${n.to}`);
		}
		const lines = [...by].map(([f, g]) => {
			let r = path.posix.relative(path.posix.dirname(this.site_rel(file)), this.site_rel(f)); if (!r.startsWith(".")) r = "./" + r;
			const parts = [g.def, g.named.length ? `{ ${g.named.join(", ")} }` : null].filter(Boolean);
			if (kw === "export") return g.def ? `export { default as ${g.def}${g.named.length ? ", " + g.named.join(", ") : ""} } from "${r}"` : `export { ${g.named.join(", ")} } from "${r}"`;
			return `import ${parts.join(", ")} from "${r}"`;
		});
		const ls = src.lastIndexOf("\n", tk[j].i) + 1, indent = /^\s*/.exec(src.slice(ls, tk[j].i))[0];
		if (src.slice(ls, tk[j].i).trim()) return { hand: "statement shares its line" };
		return { start: tk[j].i, text: lines.join(";" + eol + indent) };
	}

	plan(){
		const files = [], hand = [], counts = { files: 0, edits: 0, framework: 0, app: 0, stylesheet: 0, scanned: 0 };
		for (const file of this.files()){
			counts.scanned++;
			const { edits, hand: h } = this.plan_file(file);
			const f = this.rel(file);
			for (const x of h) hand.push({ file: f, ...x });
			if (!edits.length) continue;
			files.push({ file: f, abs: file, edits });
			counts.files++; counts.edits += edits.length;
			for (const e of edits) counts[e.kind]++;
		}
		return { files, hand, counts };
	}

	manifest_file(){
		const dir = path.join(this.repo, "Server", "moves"), day = new Date().toISOString().slice(0, 10);
		let file = path.join(dir, `${day}-relative-imports.json`);
		for (let n = 2; fs.existsSync(file); n++) file = path.join(dir, `${day}-relative-imports-${n}.json`);
		return file;
	}

	// Writes the manifest first, then the files. Returns the repo-relative manifest path.
	apply(plan){
		const manifest = this.manifest_file();
		fs.mkdirSync(path.dirname(manifest), { recursive: true });
		const record = { tool: "tools/relative-imports.mjs", at: new Date().toISOString(), status: "applying", counts: plan.counts, hand_fix: plan.hand,
			files: plan.files.map(f => ({ file: f.file, edits: f.edits.map(e => ({ line: e.line, kind: e.kind, old: e.old, new: e.new })) })) };
		fs.writeFileSync(manifest, JSON.stringify(record, null, "\t") + "\n");
		for (const f of plan.files){
			let text = fs.readFileSync(f.abs, "utf8");
			for (const e of [...f.edits].sort((a, b) => b.start - a.start)) text = text.slice(0, e.start) + e.new + text.slice(e.end);
			fs.writeFileSync(f.abs, text);
		}
		record.status = "done";
		fs.writeFileSync(manifest, JSON.stringify(record, null, "\t") + "\n");
		return this.rel(manifest);
	}

	static report(plan, log = console.log){
		for (const f of plan.files) for (const e of f.edits) log(`${f.file}:${e.line}  ${e.old.replace(/\s*\r?\n\s*/g, " ⏎ ")} → ${e.new.replace(/\s*\r?\n\s*/g, " ⏎ ")}`);
		for (const h of plan.hand) log(`HAND-FIX ${h.file}:${h.line}  ${h.why}: ${h.text}`);
		const c = plan.counts;
		log(`${c.edits} edits in ${c.files} of ${c.scanned} files: ${c.framework} /framework paths, ${c.app} /app.js imports, ${c.stylesheet} stylesheet calls; ${plan.hand.length} left for hand-fix`);
	}

	static main(argv){
		const val = n => argv.includes(n) ? argv[argv.indexOf(n) + 1] : undefined;
		const tool = new RelativeImports({ repo: val("--repo"), root: val("--root") });
		const plan = tool.plan();
		RelativeImports.report(plan);
		if (argv.includes("--dry-run")) return console.log("dry run: nothing written");
		console.log(`manifest: ${tool.apply(plan)}`);
	}
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) RelativeImports.main(process.argv.slice(2));
