/* CssDupCheck.mjs — class CssDupCheck: a STATIC check over .css source text, never a rendered page.
 * Two checks, both P1 for now (css-theme plan, "Catching a duplicate before it lands"):
 *   - dup: a new rule whose declarations equal an existing class's, or differ by only one.
 *   - raw-value: a hex/rgb/hsl/named colour or a raw px size in a component rule, instead of a `var(--…)` token.
 * data-scale (P0) already lives in LintChecks.js (phase 1, 2026-12-01) — not duplicated here.
 *
 * Parsing is a brace-walking regex scan in the style of Server/OwnCSS.mjs (no postcss, no new dependency):
 * it tells a selector (`.x {`) from an at-rule (`@media … {`) by whether the header starts with `@`, skips
 * @font-face/@page/@keyframes bodies whole (not component rules), and recurses through @layer/@media/@supports/
 * @container so a rule nested inside them is still found. "Equal" / "differs by one" compares declarations as
 * a prop→value map: 0 added+removed+changed is equal, exactly 1 of those is "differs by one".
 *
 *   node public/framework/lew42/lint/CssDupCheck.mjs --census [--top N] [--json]
 *   node public/framework/lew42/lint/CssDupCheck.mjs --diff <base> <head> [--repo dir] [--json]
 *
 * Doc: public/framework/lew42/lint/readme.md, "CssDupCheck". Test: CssDupCheck.test.mjs.
 */
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

export default class CssDupCheck {
	// Never scanned: scratch/session snapshots.
	static SKIP = /(^|\/)(node_modules|ai\/sessions|shots)\//;
	// A near-duplicate ("differs by one") only counts when both rules are at least this big — a 1–2-declaration
	// rule near-matches dozens of unrelated ones by coincidence (review, 2026-12-02: `.n { gap: var(--s2) }`
	// alone near-matched 85 repo rules), which buries the real finding (two components both hand-building the
	// same ~10-declaration button). An EXACT duplicate (distance 0) still counts at any size — there's no
	// coincidence in two rules sharing every declaration, however few.
	static NEAR_DUP_MIN = 3;
	// Token files: legitimately hold raw colours/sizes as the --custom-properties other rules read.
	static TOKEN_FILES = new Set([
		"public/framework/framework.css",
		"public/framework/lew42/l42.css",
		"public/framework/ext/Figma/tokens/tokens.css",
		"public/framework/styles/layers/theme/guide/paper.css",
		"public/framework/styles/layers/theme/guide/terminal.css",
	]);
	static OPAQUE_AT = /^@(font-face|page|(-\w+-)?keyframes)\b/i;   // bodies are not component rules: skip whole

	static NAMED_COLORS = new Set(["aliceblue","antiquewhite","aqua","aquamarine","azure","beige","bisque","black","blanchedalmond","blue","blueviolet","brown","burlywood","cadetblue","chartreuse","chocolate","coral","cornflowerblue","cornsilk","crimson","cyan","darkblue","darkcyan","darkgoldenrod","darkgray","darkgreen","darkgrey","darkkhaki","darkmagenta","darkolivegreen","darkorange","darkorchid","darkred","darksalmon","darkseagreen","darkslateblue","darkslategray","darkslategrey","darkturquoise","darkviolet","deeppink","deepskyblue","dimgray","dimgrey","dodgerblue","firebrick","floralwhite","forestgreen","fuchsia","gainsboro","ghostwhite","gold","goldenrod","gray","green","greenyellow","grey","honeydew","hotpink","indianred","indigo","ivory","khaki","lavender","lavenderblush","lawngreen","lemonchiffon","lightblue","lightcoral","lightcyan","lightgoldenrodyellow","lightgray","lightgreen","lightgrey","lightpink","lightsalmon","lightseagreen","lightskyblue","lightslategray","lightslategrey","lightsteelblue","lightyellow","lime","limegreen","linen","magenta","maroon","mediumaquamarine","mediumblue","mediumorchid","mediumpurple","mediumseagreen","mediumslateblue","mediumspringgreen","mediumturquoise","mediumvioletred","midnightblue","mintcream","mistyrose","moccasin","navajowhite","navy","oldlace","olive","olivedrab","orange","orangered","orchid","palegoldenrod","palegreen","paleturquoise","palevioletred","papayawhip","peachpuff","peru","pink","plum","powderblue","purple","rebeccapurple","red","rosybrown","royalblue","saddlebrown","salmon","sandybrown","seagreen","seashell","sienna","silver","skyblue","slateblue","slategray","slategrey","snow","springgreen","steelblue","tan","teal","thistle","tomato","turquoise","violet","wheat","white","whitesmoke","yellow","yellowgreen"]);

	static git(repo, ...a){ return spawnSync("git", a, { cwd: repo, encoding: "utf8", maxBuffer: 1 << 28, windowsHide: true }); }

	/* Every .css file the repo tracks, minus SKIP. */
	static all_css_files(repo){
		return this.git(repo, "ls-files", "*.css", "public/**/*.css").stdout.split(/\r?\n/)
			.filter(f => f && !this.SKIP.test(f));
	}

	/* `<file>`'s text at a git ref ("" if it did not exist there), or read live off disk when ref is null. */
	static read(repo, ref, file){
		if (ref == null) { try { return fs.readFileSync(path.join(repo, file), "utf8"); } catch { return ""; } }
		const r = spawnSync("git", ["show", `${ref}:${file}`], { cwd: repo, encoding: "utf8", maxBuffer: 1 << 26, windowsHide: true });
		return r.status === 0 ? r.stdout : "";
	}

	/* `text` → [{file, line, selector, decls: Map<prop,value>}], one per rule with ≥1 declaration.
	 * `line` is the rule's opening line (its `{`), not each declaration's own — good enough to find the rule by eye. */
	static parse(text, file){
		const stripped = text.replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, " "));   // comments → blank, keep line count
		const rules = [], stack = [];
		let buf = "", line = 1;
		for (let i = 0; i < stripped.length; i++){
			const c = stripped[i];
			if (c === "\n") line++;
			if (c === ";"){
				if (stack.length && stack[stack.length - 1].mode === "rule") stack[stack.length - 1].declText += buf + ";";
				buf = "";
			} else if (c === "{"){
				const header = buf.trim(); buf = "";
				if (this.OPAQUE_AT.test(header)){   // @font-face/@page/@keyframes: skip its whole body, no rules inside count
					let depth = 1;
					while (depth > 0 && i < stripped.length - 1){ i++; const cc = stripped[i]; if (cc === "\n") line++; else if (cc === "{") depth++; else if (cc === "}") depth--; }
					continue;
				}
				stack.push({ header, mode: header.startsWith("@") ? "at" : "rule", startLine: line, declText: "" });
			} else if (c === "}"){
				const top = stack[stack.length - 1];
				if (top && top.mode === "rule" && buf.trim()) top.declText += buf;   // the last declaration, with no trailing ;
				buf = "";
				const frame = stack.pop();
				if (frame && frame.mode === "rule"){
					const decls = this.declarations(frame.declText);
					if (decls.size) rules.push({ file, line: frame.startLine, selector: frame.header, decls });
				}
			} else buf += c;
		}
		return rules;
	}

	/* "prop: value; prop: value" → Map<lowercased prop, collapsed-whitespace value> (a repeated prop keeps its last value, same as the cascade inside one rule). */
	static declarations(text){
		const map = new Map();
		for (const seg of text.split(";")){
			const t = seg.trim();
			const ci = t.indexOf(":");
			if (ci <= 0) continue;
			const prop = t.slice(0, ci).trim().toLowerCase();
			if (prop) map.set(prop, t.slice(ci + 1).trim().replace(/\s+/g, " "));
		}
		return map;
	}

	/* Every rule in `files` (as read through `read(repo, ref, f)`), parsed. */
	static rules_of(repo, ref, files){
		return files.flatMap(f => this.parse(this.read(repo, ref, f), f));
	}

	/* How far apart two rules' declarations are: 0 = equal, 1 = "differs by one" (one added, one removed, or one changed value — never both an add and a remove at once, that is 2 separate changes). */
	static distance(a, b){
		let added = 0, removed = 0, changed = 0;
		for (const [k, v] of a) if (!b.has(k)) removed++; else if (b.get(k) !== v) changed++;
		for (const k of b.keys()) if (!a.has(k)) added++;
		return added + removed + changed;
	}

	/* Worth reporting: an exact duplicate (distance 0) at any size, a near-duplicate (distance 1) only when
	 * both rules are at least NEAR_DUP_MIN declarations (see its comment — otherwise it's mostly coincidence). */
	static worth_reporting(a, b, distance){
		return distance === 0 || (distance === 1 && a.decls.size >= this.NEAR_DUP_MIN && b.decls.size >= this.NEAR_DUP_MIN);
	}

	/* Every pair of rules at `distance` ≤1 (excluding a rule paired with itself) worth_reporting(), bucketed by
	 * declaration count to skip pairs that can't possibly match (only 0 or 1 apart matters, so buckets more than
	 * 1 size apart never compare). */
	static pairs(rules){
		const by_size = new Map();
		for (const r of rules) (by_size.get(r.decls.size) ?? by_size.set(r.decls.size, []).get(r.decls.size)).push(r);
		const out = [];
		for (const [size, group] of by_size){
			const candidates = [...group, ...(by_size.get(size + 1) ?? [])];
			for (let i = 0; i < group.length; i++){
				for (let j = 0; j < candidates.length; j++){
					const a = group[i], b = candidates[j];
					if (a === b) continue;
					if (a.file === b.file && a.line === b.line) continue;
					const d = this.distance(a.decls, b.decls);
					if (d <= 1 && this.worth_reporting(a, b, d)) out.push({ a, b, distance: d });
				}
			}
		}
		// each unordered pair was found from both sides (a∈size, b∈size+1 AND b∈size+1, a∈size's size+1 bucket not symmetric) — de-dupe by a stable key
		const seen = new Set(), unique = [];
		for (const p of out){
			const key = [`${p.a.file}:${p.a.line}`, `${p.b.file}:${p.b.line}`].sort().join(" ~ ");
			if (seen.has(key)) continue;
			seen.add(key); unique.push(p);
		}
		return unique;
	}

	/* Added rules only: rules present at `head` in `files` beyond however many identical ones (same declaration
	 * set) `base` already had in that same file — a MULTISET count, not set membership, so a rule copy-pasted
	 * onto a second one already in the file (base has 1, head has 2) still flags the second one as added
	 * (review, 2026-12-02: comparing by "signature already seen at all" let a same-file copy-paste through,
	 * the single most common kind of duplicate, silently). `opts.onDisk`: read `head` straight off disk instead
	 * of `git show head:f` — valid only when the repo's working tree actually IS `head` (merge.mjs's worktree). */
	static added_rules(repo, base, head, files, opts = {}){
		const out = [];
		for (const f of files){
			const budget = new Map();
			for (const r of this.parse(this.read(repo, base, f), f)){
				const s = this.signature(r.decls);
				budget.set(s, (budget.get(s) ?? 0) + 1);
			}
			for (const r of this.parse(this.read(repo, opts.onDisk ? null : head, f), f)){
				const s = this.signature(r.decls), left = budget.get(s) ?? 0;
				if (left > 0) budget.set(s, left - 1);
				else out.push(r);
			}
		}
		return out;
	}

	static signature(decls){ return [...decls].map(([k, v]) => `${k}:${v}`).sort().join("|"); }

	/* The merge-gate shape: {dup, raw} for a branch diff. "New" means in the diff (the readme's wording) — both
	 * checks look only at rules this diff actually added (added_rules()), never at what was already there:
	 *   dup — each added rule vs. every rule in the whole repo at `head` (so a dup introduced against a FAR-away
	 *     file is still caught, not only within the same file).
	 *   raw — each added rule under public/framework/**, through raw_values_in() (so an unrelated pre-existing
	 *     raw value elsewhere in a touched file never shows up as if this diff just added it). P1, never blocks.
	 * `opts.onDisk`: see added_rules() — merge.mjs passes it, since its worktree already has `head` checked out,
	 * so reading the whole repo's ~300 files off disk instead of one `git show head:f` each is close to free. */
	static diff(repo, base, head, files, opts = {}){
		const added = this.added_rules(repo, base, head, files, opts);
		if (!added.length) return { dup: [], raw: [] };
		const everyone = this.rules_of(repo, opts.onDisk ? null : head, this.all_css_files(repo));
		const dup = [];
		for (const a of added){
			for (const b of everyone){
				if (a.file === b.file && a.line === b.line) continue;
				const d = this.distance(a.decls, b.decls);
				if (d <= 1 && this.worth_reporting(a, b, d)) dup.push(this.finding(a, b, d));
			}
		}
		const raw = this.raw_values_in(added.filter(r => r.file.startsWith("public/framework/")));
		return { dup, raw };
	}

	/* The full-repo count + its top pairs (by declaration count, so a dropped big rule shows before a one-liner), plus every raw value in a component rule. */
	static census(repo){
		const files = this.all_css_files(repo);
		const rules = this.rules_of(repo, null, files);
		const pairs = this.pairs(rules).sort((a, b) => b.a.decls.size - a.a.decls.size);
		const raw = this.raw_values_in(this.rules_of(repo, null, this.component_files(repo)));
		return { files: files.length, rules: rules.length, pairs: pairs.map(p => this.finding(p.a, p.b, p.distance)), raw };
	}

	static finding(a, b, distance){
		return { check: "css-dup", level: "P1", kind: distance === 0 ? "duplicate" : "near-duplicate (1 declaration)",
			a: { file: a.file, line: a.line, selector: a.selector }, b: { file: b.file, line: b.line, selector: b.selector },
			declarations: a.decls.size,
			msg: `${distance === 0 ? "identical to" : "differs by one declaration from"} ${b.selector} (${b.file}:${b.line})` };
	}

	/* The raw-colour / raw-px findings in already-parsed `rules` (component rules only: strip url(...) first so a
	 * filename never matches, skip custom-property declarations — a local "--x: 12px" defines a token, it doesn't
	 * bypass one, and skip the token files themselves). */
	static raw_values_in(rules){
		const out = [];
		for (const r of rules){
			if (this.TOKEN_FILES.has(r.file)) continue;
			for (const [prop, value] of r.decls){
				if (prop.startsWith("--")) continue;
				const bare = value.replace(/\burl\([^)]*\)/gi, "");
				const matches = this.raw_tokens(bare);
				if (matches.length) out.push({ check: "raw-value", level: "P1", file: r.file, line: r.line, selector: r.selector, prop, value, matches,
					msg: `raw ${matches.join(", ")} in ${prop}: ${value} — use a var(--…) token` });
			}
		}
		return out;
	}

	static raw_tokens(value){
		const found = new Set();
		for (const m of value.matchAll(/#[0-9a-f]{3,8}\b/gi)) found.add(m[0]);
		for (const m of value.matchAll(/\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(/gi)) found.add(m[0].slice(0, -1) + "()");
		for (const w of value.match(/[a-z-]+/gi) ?? []) if (this.NAMED_COLORS.has(w.toLowerCase())) found.add(w.toLowerCase());
		for (const m of value.matchAll(/(\d*\.?\d+)px\b/g)) if (parseFloat(m[1]) !== 0) found.add(m[0]);
		return [...found];
	}

	/* Component CSS files: under public/framework/**, minus the token files (raw values only make sense there). */
	static component_files(repo){ return this.all_css_files(repo).filter(f => f.startsWith("public/framework/") && !this.TOKEN_FILES.has(f)); }
}

/* CLI */
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)){
	const args = process.argv.slice(2);
	const flag = n => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : undefined; };
	const repo = path.resolve(flag("--repo") ?? ".");
	const asJson = args.includes("--json");

	if (args.includes("--census")){
		const r = CssDupCheck.census(repo);
		const top = Number(flag("--top")) || 10;
		if (asJson) console.log(JSON.stringify(r));
		else {
			console.log(`CssDupCheck census: ${r.rules} rule(s) in ${r.files} file(s); ${r.pairs.length} duplicate/near-duplicate pair(s); ${r.raw.length} raw colour/px value(s) in component rules.`);
			console.log(`\nTop ${Math.min(top, r.pairs.length)} duplicate pair(s):`);
			for (const p of r.pairs.slice(0, top)) console.log(`  ${p.a.file}:${p.a.line} (${p.a.selector}) · ${p.b.file}:${p.b.line} (${p.b.selector}) · ${p.declarations} declaration(s) · ${p.kind}`);
		}
	} else if (args.includes("--diff")){
		const i = args.indexOf("--diff"), baseArg = args[i + 1], head = args[i + 2] ?? "HEAD";
		if (!baseArg) { console.error("usage: node CssDupCheck.mjs --diff <base> [head] [--repo dir] [--json]"); process.exit(2); }
		// the merge-base, not baseArg itself: baseArg may have moved on since the branch split, and reading
		// rules "at base" should mean the common ancestor merge.mjs diffs against, not wherever base sits now.
		const base = CssDupCheck.git(repo, "merge-base", baseArg, head).stdout.trim() || baseArg;
		const changed = CssDupCheck.git(repo, "diff", "--name-only", "--no-renames", `${base}...${head}`).stdout.split(/\r?\n/)
			.filter(f => f.endsWith(".css") && !CssDupCheck.SKIP.test(f));
		const { dup, raw } = changed.length ? CssDupCheck.diff(repo, base, head, changed) : { dup: [], raw: [] };
		if (asJson) console.log(JSON.stringify({ changed, dup, raw }));
		else {
			console.log(`CssDupCheck: ${changed.length} changed .css file(s); ${dup.length} dup/near-dup finding(s); ${raw.length} raw value finding(s).`);
			for (const f of [...dup, ...raw]) console.log(`  P1 ${f.check}: ${f.file ?? f.a.file}:${f.line ?? f.a.line} — ${f.msg}`);
		}
	} else {
		console.error("usage: node CssDupCheck.mjs --census [--top N] [--json]\n       node CssDupCheck.mjs --diff <base> [head] [--repo dir] [--json]");
		process.exit(2);
	}
}
