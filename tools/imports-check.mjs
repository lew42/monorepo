#!/usr/bin/env node
// tools/imports-check.mjs — does every import, url() and new URL() in a folder point at a file that exists?
//
//   node tools/imports-check.mjs [root] [--site <dir>] [--json] [--all]
//   root   the folder scanned (default public/framework)
//   --site the folder "/" means, the way express.static("public") serves it (Server/server.js:43; default public)
//   --all  also scan dated history records (sessions/YYYY/…, ai/YYYY…), skipped by default
// Exit 0 when clean, 1 when anything is broken. Output and rules: tools/readme.md.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export default class ImportsCheck {
	static EXT = /\.(m?js|css)$/;
	static SKIP_DIRS = new Set(["node_modules", ".git"]);
	static HISTORY = /^framework\/ai\/(sessions\/\d{4}|\d{4})/;   // relative to the site folder; same idea as ModuleMove.HISTORY
	static SCHEME = /^[a-zA-Z][a-zA-Z0-9+.-]*:/;   // node:fs, https:, data:, blob: …
	static REGEX_AFTER = new Set(["return", "typeof", "case", "do", "else", "in", "of", "new", "delete", "void", "throw", "yield", "await", "instanceof"]);

	// base: what printed paths are relative to (default the current folder). root and site may be absolute or relative to base.
	constructor({ root = "public/framework", site = "public", base = process.cwd(), all = false } = {}){
		this.base = path.resolve(base);
		this.root = path.resolve(this.base, root);
		this.site = path.resolve(this.base, site);
		this.all = all;
		this.dirs = new Map();
	}

	shown(abs){ return path.relative(this.base, abs).split(path.sep).join("/"); }

	files(){
		const out = [];
		const walk = dir => {
			let list; try { list = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
			for (const e of list){
				const p = path.join(dir, e.name);
				if (e.isDirectory()){
					if (ImportsCheck.SKIP_DIRS.has(e.name)) continue;
					if (!this.all && this.history(p)) continue;
					walk(p);
				} else if (ImportsCheck.EXT.test(e.name)) out.push(p);
			}
		};
		if (fs.existsSync(this.root) && fs.statSync(this.root).isFile()) return [this.root];
		walk(this.root);
		return out;
	}

	history(abs){
		const rel = path.relative(this.site, abs).split(path.sep).join("/");
		return ImportsCheck.HISTORY.test(rel);
	}

	// ---- finding the specifiers: [{spec, index, kind}] ----

	static line_starts(src){ const a = [0]; for (let i = 0; i < src.length; i++) if (src[i] === "\n") a.push(i + 1); return a; }
	static line_of(starts, index){ let lo = 0, hi = starts.length - 1; while (lo < hi){ const m = (lo + hi + 1) >> 1; if (starts[m] <= index) lo = m; else hi = m - 1; } return lo + 1; }

	// A light lexer: words, punctuation and string literals, with comments, regex literals and template text left out.
	static lex(src){
		const out = [], n = src.length;
		let i = 0;
		const regex_allowed = () => {
			const p = out[out.length - 1];
			if (!p) return true;
			if (p.t === "word") return ImportsCheck.REGEX_AFTER.has(p.v);
			if (p.t === "str" || p.t === "num" || p.t === "regex" || p.t === "tpl") return false;
			return ![")", "]", "}"].includes(p.v);
		};
		const string = q => {
			const start = i; i++;
			let v = "";
			while (i < n && src[i] !== q && src[i] !== "\n"){ if (src[i] === "\\"){ v += src[i + 1] ?? ""; i += 2; } else v += src[i++]; }
			i++;
			out.push({ t: "str", v, i: start });
		};
		const template = () => {
			const start = i; i++;
			let v = "", dynamic = false;
			while (i < n && src[i] !== "`"){
				if (src[i] === "\\"){ v += src[i + 1] ?? ""; i += 2; }
				else if (src[i] === "$" && src[i + 1] === "{"){ dynamic = true; i += 2; code(true); }
				else v += src[i++];
			}
			i++;
			out.push(dynamic ? { t: "tpl", i: start } : { t: "str", v, i: start });
		};
		const regex = () => {
			const start = i; i++;
			let in_class = false;
			while (i < n && src[i] !== "\n"){
				const c = src[i];
				if (c === "\\"){ i += 2; continue; }
				if (c === "[") in_class = true; else if (c === "]") in_class = false;
				else if (c === "/" && !in_class){ i++; break; }
				i++;
			}
			while (/[a-z]/i.test(src[i] ?? "")) i++;
			out.push({ t: "regex", i: start });
		};
		const code = inside_template => {
			let depth = 0;
			while (i < n){
				const c = src[i], d = src[i + 1];
				if (c === "/" && d === "/"){ const e = src.indexOf("\n", i); i = e < 0 ? n : e; continue; }
				if (c === "/" && d === "*"){ const e = src.indexOf("*/", i + 2); i = e < 0 ? n : e + 2; continue; }
				if (c === '"' || c === "'"){ string(c); continue; }
				if (c === "`"){ template(); continue; }
				if (c === "/"){ if (regex_allowed()) regex(); else { out.push({ t: "p", v: c, i }); i++; } continue; }
				if (/[A-Za-z_$]/.test(c)){ const s = i; while (i < n && /[\w$]/.test(src[i])) i++; out.push({ t: "word", v: src.slice(s, i), i: s }); continue; }
				if (/[0-9]/.test(c)){ const s = i; while (i < n && /[\w.]/.test(src[i])) i++; out.push({ t: "num", i: s }); continue; }
				if (/\s/.test(c)){ i++; continue; }
				if (c === "{") depth++;
				else if (c === "}"){ if (inside_template && depth === 0){ i++; return; } depth--; }
				out.push({ t: "p", v: c, i }); i++;
			}
		};
		code(false);
		return out;
	}

	static js_specs(src){
		const tk = this.lex(src), found = [];
		const is = (t, ...vs) => t && (t.t === "word" || t.t === "p") && vs.includes(t.v);
		tk.forEach((s, k) => {
			if (s.t !== "str") return;
			const p1 = tk[k - 1], p2 = tk[k - 2], p3 = tk[k - 3];
			if (is(p1, "import") || is(p1, "from")) found.push({ spec: s.v, index: s.i, kind: "import" });
			else if (is(p1, "(") && is(p2, "import") && !is(p3, ".") && is(tk[k + 1], ")", ",")) found.push({ spec: s.v, index: s.i, kind: "import" });
			else if (is(p1, "(") && is(p2, "URL") && is(p3, "new") && is(tk[k + 1], ",") && is(tk[k + 2], "import") && is(tk[k + 3], ".") && is(tk[k + 4], "meta") && is(tk[k + 5], ".") && is(tk[k + 6], "url"))
				found.push({ spec: s.v, index: s.i, kind: "url" });
		});
		return found;
	}

	static css_specs(src){
		// Blank the comments (keeping newlines) and note where strings are, so a url( inside a string or comment is not read.
		let clean = "", i = 0;
		const strings = [];
		while (i < src.length){
			const c = src[i];
			if (c === "/" && src[i + 1] === "*"){ const e = src.indexOf("*/", i + 2), stop = e < 0 ? src.length : e + 2; clean += src.slice(i, stop).replace(/[^\n]/g, " "); i = stop; }
			else if (c === '"' || c === "'"){ const s = i; i++; while (i < src.length && src[i] !== c && src[i] !== "\n") i += src[i] === "\\" ? 2 : 1; i++; strings.push([s, i]); clean += src.slice(s, i); }
			else { clean += c; i++; }
		}
		const in_string = at => strings.some(([a, b]) => at > a && at < b);
		const found = [];
		for (const m of clean.matchAll(/@import\s+(["'])([^"'\n]*)\1/g)) found.push({ spec: m[2], index: m.index + m[0].indexOf(m[2], 7), kind: "css" });
		for (const m of clean.matchAll(/url\(\s*(["']?)([^"')]*?)\1\s*\)/g)) if (!in_string(m.index)) found.push({ spec: m[2], index: m.index + m[0].indexOf(m[2], 4), kind: "css" });
		return found.sort((a, b) => a.index - b.index);
	}

	// ---- checking one specifier ----

	// null when it is not ours to check (bare package, external url, fragment), else the absolute path it names.
	resolve(spec, file, kind){
		const s = spec.trim().replace(/[?#].*$/, "");
		if (!s || spec.trim().startsWith("#") || spec.includes("${")) return null;
		if (s.startsWith("//") || ImportsCheck.SCHEME.test(s)) return null;
		if (s.startsWith("/")) return path.join(this.site, s);
		if (s.startsWith("./") || s.startsWith("../") || s === "." || s === "..") return path.resolve(path.dirname(file), s);
		if (kind === "import") return null;   // a bare specifier: a package
		return path.resolve(path.dirname(file), s);   // css url(x) and new URL("x", import.meta.url) are relative without a "./"
	}

	listing(dir){
		if (!this.dirs.has(dir)){ let l = null; try { l = fs.readdirSync(dir); } catch {} this.dirs.set(dir, l); }
		return this.dirs.get(dir);
	}

	// Is there a file at exactly this path, capitals as written? Returns null when yes, else the reason.
	missing(abs, spec, kind){
		// Check each segment against the real directory listing, from the site folder down (above it, only plain existence).
		const rel = path.relative(this.site, abs);
		let at = abs, segs = [];
		if (!rel.startsWith("..") && !path.isAbsolute(rel)){ at = this.site; segs = rel.split(path.sep).filter(Boolean); }
		else if (!fs.existsSync(abs)) return "no such file";
		for (const seg of segs){
			const list = this.listing(at);
			if (!list) return "no such file";
			if (!list.includes(seg)){
				const near = list.find(n => n.toLowerCase() === seg.toLowerCase());
				return near ? `case mismatch: the real name is ${near}` : "no such file";
			}
			at = path.join(at, seg);
		}
		let st; try { st = fs.statSync(abs); } catch { return "no such file"; }
		if (st.isFile()) return null;
		if (st.isDirectory() && kind !== "import" && /(^|\/)\.{0,2}$/.test(spec.replace(/[?#].*$/, ""))) return null;
		return st.isDirectory() ? "a folder, not a file" : "not a file";
	}

	run(){
		const result = { scanned: 0, imports: 0, broken: [] };
		for (const file of this.files()){
			let src; try { src = fs.readFileSync(file, "utf8"); } catch { continue; }
			result.scanned++;
			const css = file.endsWith(".css");
			const specs = css ? ImportsCheck.css_specs(src) : ImportsCheck.js_specs(src);
			const starts = ImportsCheck.line_starts(src);
			for (const { spec, index, kind } of specs){
				const abs = this.resolve(spec, file, kind);
				if (!abs) continue;
				result.imports++;
				const why = this.missing(abs, spec, kind);
				if (why) result.broken.push({ file: this.shown(file), line: ImportsCheck.line_of(starts, index), spec, resolved: this.shown(abs), why });
			}
		}
		result.broken.sort((a, b) => a.file < b.file ? -1 : a.file > b.file ? 1 : a.line - b.line);
		return result;
	}

	static main(argv){
		const val = n => argv.includes(n) ? argv[argv.indexOf(n) + 1] : undefined;
		const root = argv.find((a, i) => !a.startsWith("--") && !["--site"].includes(argv[i - 1]));
		const check = new ImportsCheck({ root: root ?? "public/framework", site: val("--site") ?? "public", all: argv.includes("--all") });
		const r = check.run();
		if (argv.includes("--json")) console.log(JSON.stringify(r, null, 2));
		else {
			for (const b of r.broken) console.log(`${b.file}:${b.line}  ${b.spec}  (→ ${b.resolved}; ${b.why})`);
			console.log(`${r.broken.length} broken of ${r.imports} imports in ${r.scanned} files`);
		}
		process.exitCode = r.broken.length ? 1 : 0;
	}
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) ImportsCheck.main(process.argv.slice(2));
