// Server/ModuleMoveJson.mjs — ModuleMove, plus: in files.jsonl and page.jsonl (outside dated history) EVERY json string value that names the moved
// item is rewritten, not only the "class" key. A value counts when it is a repo path (public/framework/…), a site url (/framework/…) or a path relative
// to the .jsonl's own folder (with or without a leading ./, as files.jsonl writes them: {"file":"nest/page.js"}). Keys are never touched, and each
// line stays one json object. Everything else (other files, other .jsonl, the move itself, undo) is ModuleMove's, unchanged: the dev server's Files tab
// keeps using ModuleMove; tools/move.mjs uses this.
import fs from "node:fs";
import path from "node:path";
import ModuleMove from "./ModuleMove.mjs";

export default class ModuleMoveJson extends ModuleMove {
	static OWN = /(^|\/)(files|page)\.jsonl$/;
	static STRING = /"((?:[^"\\]|\\.)*)"/g;
	static PLAIN = /^[\w.~@-]+(\/[\w.~@-]*)*$/;   // a relative path written without ./ (and not prose)

	// A json string value -> its replacement, or null. `key` is the key it sits under, if any.
	relink_value(value, key, file, moved){
		const o = { moved, history: true, code: false };
		if (value.startsWith("/") || value.startsWith("public/") || value.includes("://") || value.startsWith(".")) return this.relink(value, file, o);
		// "nest/page.js" or "nest/": relative to this file's folder. A bare word ("nest") is only a path under the "file" key.
		if (!ModuleMoveJson.PLAIN.test(value) || (!/[/.]/.test(value) && key !== "file")) return null;
		const r = this.relink("./" + value, file, o);
		return r == null ? null : r.startsWith("./") ? r.slice(2) : r;
	}

	plan(){
		const changes = super.plan().filter(c => !ModuleMoveJson.OWN.test(c.file));
		for (const file of this.files()){
			if (!ModuleMoveJson.OWN.test(file)) continue;
			const moved = this.inside(file, this.from);
			if (ModuleMove.HISTORY.test(file) && !moved) continue;
			let text; try { text = fs.readFileSync(path.join(this.repo, file), "utf8"); } catch (e){ if (e.code === "ENOENT") continue; throw e; }
			const lines = text.split("\n"), edits = [];
			lines.forEach((line, n) => {
				let out = "", last = 0;
				for (const m of line.matchAll(ModuleMoveJson.STRING)){
					if (/^\s*:/.test(line.slice(m.index + m[0].length))) continue;   // a key
					if (m[1].includes("\\")) continue;
					const key = /"([^"\\]*)"\s*:\s*$/.exec(line.slice(0, m.index))?.[1];
					const r = this.relink_value(m[1], key, file, moved);
					if (r == null) continue;
					out += line.slice(last, m.index + 1);
					edits.push({ line: n, col: out.length, from: m[1], to: r });
					out += r; last = m.index + 1 + m[1].length;
				}
				if (last) lines[n] = out + line.slice(last);
			});
			if (edits.length) changes.push({ file, moved, edits, before: text, text: lines.join("\n") });
		}
		return changes;
	}
}
