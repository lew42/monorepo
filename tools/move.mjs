#!/usr/bin/env node
// tools/move.mjs — move or rename a framework file or folder, and relink everything that pointed at it.
//
//   node tools/move.mjs <from> <to> [--dry-run] [--repo <dir>]
//   node tools/move.mjs --undo <manifest> [--repo <dir>]
//   <from>/<to> are repo paths (public/framework/ui/foo) or site urls (/framework/ui/foo).
// A thin door over Server/ModuleMoveJson.mjs (Server/ModuleMove.mjs + every json value in files.jsonl/page.jsonl): it makes the plan, writes the manifest
// to Server/moves/<date>-<slug>.json, and runs tools/imports-check.mjs before and after. Exit 1 if the move leaves any import broken that was not broken before.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ModuleMoveJson from "../Server/ModuleMoveJson.mjs";
import ImportsCheck from "./imports-check.mjs";

export default class Move {
	static HERE = path.dirname(fileURLToPath(import.meta.url));

	constructor({ repo = path.join(Move.HERE, ".."), from, to, scan = "public", site = "public" } = {}){
		this.repo = path.resolve(repo);
		this.scan = scan;
		this.site = site;
		this.from = this.repo_path(from);
		this.to = this.repo_path(to);
		this.mover = new ModuleMoveJson(this.repo, this.from, this.to);
	}

	// A repo path, a site url (/framework/…) or an absolute path inside the repo -> the repo path.
	repo_path(p){
		if (!p) throw new Error("a path to move from and to are both needed");
		let r = String(p).replace(/\\/g, "/").replace(/[?#].*$/, "");
		if (/^[A-Za-z]:\//.test(r) || r.startsWith(this.repo.replace(/\\/g, "/") + "/")){
			r = path.relative(this.repo, path.resolve(r)).split(path.sep).join("/");
			if (r.startsWith("..")) throw new Error(`${p} is outside the repo`);
		} else if (r.startsWith("/")) r = "public" + r;
		return path.posix.normalize(r).replace(/^\.\//, "").replace(/\/$/, "");
	}

	check(){ return new ImportsCheck({ root: this.scan, site: this.site, base: this.repo }).run(); }

	// Where a path (a file, or what a specifier resolves to) lands after the move.
	after(p){ return p === this.from || p.startsWith(this.from + "/") ? this.to + p.slice(this.from.length) : p; }

	// Broken imports present after but not before (matched by file and what it resolves to, with moved files mapped to their new path).
	static fresh(before, after, map){
		const known = new Set(before.broken.map(b => `${map(b.file)}|${map(b.resolved)}`));
		return after.broken.filter(b => !known.has(`${b.file}|${b.resolved}`));
	}

	manifest_file(){
		const slug = `${path.posix.basename(this.from)}-to-${this.to.replace(/^public\/(framework\/)?/, "").replace(/[^A-Za-z0-9_.-]+/g, "-")}`.slice(0, 80);
		const dir = path.join(this.repo, "Server", "moves"), day = new Date().toISOString().slice(0, 10);
		let file = path.join(dir, `${day}-${slug}.json`);
		for (let n = 2; fs.existsSync(file); n++) file = path.join(dir, `${day}-${slug}-${n}.json`);
		return file;
	}

	// Plans and (unless dry) applies. Returns {from, to, dry, plan, summary, before, after, fresh, manifest, ok}; throws a sentence when the move is refused.
	run({ dry = false } = {}){
		this.mover.check();
		const before = this.check();
		const changes = this.mover.plan();
		const out = { from: this.from, to: this.to, dry, changes, summary: this.mover.summary(changes), before };
		if (dry) return out;
		const manifest = this.manifest_file();
		const m = this.mover.apply(manifest, undefined, changes);
		out.manifest = this.repo_rel(manifest);
		out.warnings = m.warnings;
		out.after = this.check();
		out.fresh = Move.fresh(before, out.after, p => this.after(p));
		out.ok = out.fresh.length === 0;   // any newly broken import fails the move, even if it also fixed another
		return out;
	}

	repo_rel(abs){ return path.relative(this.repo, abs).split(path.sep).join("/"); }

	static undo(repo, manifest){
		const root = path.resolve(repo);   // a manifest is named as the move printed it (Server/moves/…), by file name alone, or by a full path
		const file = [path.resolve(root, manifest), path.join(root, "Server", "moves", manifest)].find(f => fs.existsSync(f));
		if (!file) throw new Error(`no move record ${manifest}`);
		return ModuleMoveJson.undo(root, file);
	}

	static report(r, log = console.log){
		const { summary: s } = r;
		log(`${r.dry ? "dry run: " : ""}${r.from} -> ${r.to}`);
		for (const c of r.changes){
			log(`${c.moved ? "M" : " "} ${c.file}`);
			for (const e of c.edits) log(`     ${e.line + 1}: ${e.from}  ->  ${e.to}`);
		}
		log(`${s.files} files, ${s.paths} paths (${s.links} links in ${s.outside_files} other files, ${s.data_links} of them in .jsonl)`);
		log(`imports before: ${r.before.broken.length} broken of ${r.before.imports}`);
		if (r.dry) return log("nothing written; run again without --dry-run to apply");
		log(`imports after:  ${r.after.broken.length} broken of ${r.after.imports}`);
		for (const b of r.fresh) log(`NEW BROKEN ${b.file}:${b.line}  ${b.spec}  (→ ${b.resolved}; ${b.why})`);
		for (const w of r.warnings ?? []) log(`warning: ${w}`);
		log(`manifest: ${r.manifest}   (undo: node tools/move.mjs --undo ${r.manifest})`);
	}

	static main(argv){
		const val = n => argv.includes(n) ? argv[argv.indexOf(n) + 1] : undefined;
		const repo = val("--repo") ?? path.join(Move.HERE, "..");
		try {
			if (val("--undo")){
				const m = Move.undo(repo, val("--undo"));
				console.log(`undone: ${m.to} -> ${m.from}, ${m.files.length} files restored`);
				return;
			}
			const [from, to] = argv.filter((a, i) => !a.startsWith("--") && !["--repo", "--undo"].includes(argv[i - 1]));
			if (!from || !to){ console.error("usage: node tools/move.mjs <from> <to> [--dry-run] | --undo <manifest>"); process.exitCode = 2; return; }
			const r = new Move({ repo, from, to }).run({ dry: argv.includes("--dry-run") });
			Move.report(r);
			if (!r.dry && !r.ok) process.exitCode = 1;
		} catch (e){
			console.error(e.message);
			process.exitCode = 1;
		}
	}
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) Move.main(process.argv.slice(2));
