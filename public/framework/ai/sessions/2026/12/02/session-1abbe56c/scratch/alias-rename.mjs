// One-off scoped rename for css-theme-phase-5 step 2 (the alias ladders).
// Usage: node alias-rename.mjs [--apply]
// Renames var(--OLD) -> var(--NEW) for each ladder entry, but SKIPS any file that
// locally redeclares the OLD name itself (its own scoped token, unrelated to the
// framework.css alias) so an unrelated sandbox demo is never touched.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../../../../../../..");
const apply = process.argv.includes("--apply");

const LADDER = {
	"--prim": "--prime",
	"--bg": "--dark",
	"--lighten-1": "--paper-a08",
	"--lighten-2": "--paper-a16",
	"--lighten-3": "--paper-a32",
	"--darken-1": "--shade-a08",
	"--darken-2": "--shade-a16",
	"--darken-3": "--shade-a32",
};

const SKIP_DIRS = new Set(["node_modules", ".git", "public/framework/ai", "scratchpad"]);
function shouldSkipDir(rel) {
	for (const d of SKIP_DIRS) if (rel === d || rel.startsWith(d + "/") || rel.startsWith(d + "\\")) return true;
	return false;
}
function walk(dir, out = []) {
	for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
		const full = path.join(dir, e.name);
		const rel = path.relative(root, full).replaceAll("\\", "/");
		if (shouldSkipDir(rel)) continue;
		if (e.isDirectory()) walk(full, out);
		else if (/\.(js|mjs|css|html)$/.test(e.name)) out.push(full);
	}
	return out;
}

const files = walk(path.join(root, "public"));
const manifest = [];

for (const file of files) {
	let text = fs.readFileSync(file, "utf8");
	let changed = false;
	const rel = path.relative(root, file).replaceAll("\\", "/");
	for (const [oldName, newName] of Object.entries(LADDER)) {
		const varRe = new RegExp(`var\\(\\s*${oldName}\\s*\\)`, "g");
		const declRe = new RegExp(`(^|[^-\\w])${oldName}\\s*:`, "m");
		if (!varRe.test(text)) continue;
		// a file that redeclares the old name itself owns its own token; skip it entirely for that name
		if (file.endsWith("framework.css") ) continue; // the definition itself; handled separately
		if (declRe.test(text)) {
			manifest.push({ file: rel, old: oldName, skipped: "local redeclaration" });
			continue;
		}
		const before = text;
		text = text.replace(varRe, `var(${newName})`);
		if (text !== before) {
			changed = true;
			manifest.push({ file: rel, old: oldName, new: newName, applied: apply });
		}
	}
	if (changed && apply) fs.writeFileSync(file, text);
}

fs.writeFileSync(
	path.join(path.dirname(fileURLToPath(import.meta.url)), "alias-rename-manifest.json"),
	JSON.stringify(manifest, null, 2) + "\n"
);
console.log(`${apply ? "APPLIED" : "DRY RUN"}: ${manifest.filter(m => !m.skipped).length} renames, ${manifest.filter(m => m.skipped).length} skipped (local redeclaration). Manifest written.`);
