/* LintGate.mjs — class LintGate: the layout-law gate on a landing. It lints the pages a change touched
 * (public/framework/lew42/lint, l42-lint) twice, once with the changed files at their BASE version and once
 * at their HEAD version, and blocks only on P0 findings the change ADDED. A legacy P0 that was already there
 * never blocks unrelated work; a new page has no base, so every P0 on it is new.
 *
 * How both versions are served: the same live server answers every request, and only the changed web
 * files are swapped in by the headless browser (`L42Lint.run(url, {overrides})`, from `git show <ref>:<file>`).
 * No checkout, no second server, and the diff seen is exactly this change's.
 *
 *   node Server/LintGate.mjs --repo <dir> --base <ref> [--head <ref>] [--origin <url>] [--files a,b] [--json]
 *   node Server/LintGate.mjs --task <task dir> [--repo <dir> --since <iso>] [--json]
 *       the commits of the task, of every task it started (child minions) and named in its evidence (--evidence "<text>"), in the main, design and
 *       starter repos: what close_task runs; --repo/--since adds that repo's commits since then when none is found
 *
 * Exit: 0 pass or skipped (no web file changed, or nothing could be linted), 1 a new P0, 2 the gate itself failed.
 * Used by Server/merge.mjs (before a worktree lands) and Servex TaskLoop.close_task (a task landing with an outcome).
 * Doc: Servex/doc/landing.md, "Lint gate". Test: Server/LintGate.test.mjs. */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));

export default class LintGate {
	static MAX_PAGES = 5;
	static SYSTEM_SHOWCASE = "http://design.localhost/system/components/";   // a design-system component change is checked here too
	static TYPES = { ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".html": "text/html", ".json": "application/json", ".jsonl": "application/x-ndjson", ".svg": "image/svg+xml" };

	/* A web file: something under public/ a browser loads to draw a page. Records, tests and fixtures are not. */
	static is_web(f){
		if (!f.startsWith("public/")) return false;
		if (/^public\/framework\/ai\/sessions\//.test(f) || /\.test\.m?js$|fixture/.test(f)) return false;
		return /\.(js|css|html)$/.test(f) || /\/page\.jsonl$/.test(f);   // not .mjs: here that is a node script or test, never page code
	}

	static web_files(changed){ return changed.filter(f => this.is_web(f)); }

	/* The site path a file under public/ is served at. */
	static url_path(f){ return "/" + f.slice("public/".length); }

	/* The pages a change touches: a page.js/page.jsonl's own folder, else the nearest folder up the tree that
	 * holds one (on disk at `root`); a change to the design system's components (public/framework/lew42/) also
	 * checks the component wall on design.localhost. At most MAX_PAGES, an even spread. */
	static pages(files, root, origin){
		const out = new Set();
		for (const f of files){
			let dir = path.posix.dirname(f);
			while (dir.startsWith("public")){
				if (["page.js", "page.jsonl"].some(n => fs.existsSync(path.join(root, dir, n)))){ out.add(origin + (dir === "public" ? "/" : "/" + dir.slice("public/".length) + "/")); break; }
				dir = path.posix.dirname(dir);
			}
			if (/^public\/framework\/lew42\/(?!lint\/)[^/]+\.(js|css)$/.test(f) && !/design\.localhost/.test(origin)) out.add(this.SYSTEM_SHOWCASE);
		}
		const all = [...out], step = Math.ceil(all.length / this.MAX_PAGES) || 1;
		this.pages_touched = all.length;   // read by check(): the sentence says "5 of 12" when the cap cut some
		return all.filter((_, i) => i % step === 0);
	}

	/* 1000 and 1920 everywhere, plus 500 for the design system's own pages (they are the phone-first kit). */
	static widths(url){ return new URL(url).pathname.startsWith("/system/") ? [500, 1000, 1920] : [1000, 1920]; }

	/* {"/path": {body, type} | null}: every changed web file at `ref` (null = it did not exist there). */
	static overrides(repo, ref, files){
		const map = {};
		for (const f of files){
			const r = spawnSync("git", ["show", `${ref}:${f}`], { cwd: repo, encoding: "buffer", maxBuffer: 64 << 20, windowsHide: true });
			map[this.url_path(f)] = r.status === 0 ? { body: r.stdout, type: this.TYPES[path.extname(f)] ?? "application/octet-stream" } : null;
		}
		return map;
	}

	/* P0 findings in `head` beyond what `base` already had, matched by width + check + selector (a count per key,
	 * so a list that grows from 2 bad rows to 3 adds one, and a finding whose pixel numbers moved is still the same one). */
	static new_p0(base, head){
		const key = (r, f) => `${r.width}|${f.check}|${f.selector}`;
		const seen = new Map();
		for (const r of base) for (const f of r.findings) if (f.level === "P0") seen.set(key(r, f), (seen.get(key(r, f)) ?? 0) + 1);
		const added = [];
		for (const r of head) for (const f of r.findings){
			if (f.level !== "P0") continue;
			const k = key(r, f), left = seen.get(k) ?? 0;
			if (left > 0) seen.set(k, left - 1); else added.push({ url: r.url, width: r.width, check: f.check, law: f.law, selector: f.selector, msg: f.msg });
		}
		return added;
	}

	/* The gate. `lint` is injected so the test can run without a browser; by default it is L42Lint.run. */
	static async check({ repo, base, head = "HEAD", origin, files, lint } = {}){
		const t0 = Date.now();
		const changed = files ?? spawnSync("git", ["diff", "--name-only", "--no-renames", `${base}...${head}`], { cwd: repo, encoding: "utf8", windowsHide: true }).stdout.split(/\r?\n/).filter(Boolean);
		const web = this.web_files(changed);
		if (!web.length) return { ran: false, why: "no web files changed", ok: true, pages: [], P0: 0, P1: 0, new_p0: [] };
		const pages = this.pages(web, repo, origin), touched = this.pages_touched;
		if (!pages.length) return { ran: false, why: `${web.length} web file(s) changed, but none sits under a page`, ok: true, pages: [], P0: 0, P1: 0, new_p0: [] };
		if (!lint){ const { default: L42Lint } = await import(pathToFileURL(path.join(HERE, "..", "public", "framework", "lew42", "lint", "L42Lint.mjs")).href); lint = (u, o) => L42Lint.run(u, o); }
		const before = this.overrides(repo, base, web), after = this.overrides(repo, head, web);
		const rows = [];
		for (const url of pages){
			const widths = this.widths(url);
			const [b, h] = await Promise.all([lint(url, { widths, modes: ["light"], overrides: before }), lint(url, { widths, modes: ["light"], overrides: after })]);
			// a page that will not load at head is the smoke test's job, not this gate's: report it, don't block on it
			const errors = h.filter(r => r.error).map(r => `${r.width}: ${r.error}`);
			const base_ok = b.some(r => !r.error);
			const sum = (rs, lvl) => rs.reduce((n, r) => n + (r.count?.[lvl] ?? 0), 0);
			rows.push({ url, widths, base: base_ok ? { P0: sum(b, "P0"), P1: sum(b, "P1") } : null, P0: sum(h, "P0"), P1: sum(h, "P1"), new_p0: this.new_p0(base_ok ? b : [], h.filter(r => !r.error)), errors });
		}
		const new_p0 = rows.flatMap(r => r.new_p0);
		return { ran: true, ok: !new_p0.length, pages: rows, touched, P0: rows.reduce((n, r) => n + r.P0, 0), P1: rows.reduce((n, r) => n + r.P1, 0), new_p0, web: web.length, ms: Date.now() - t0 };
	}

	/* One line for a log or a close record. */
	static sentence(r){
		if (!r.ran) return `lint: skipped (${r.why})`;
		const where = r.pages.map(p => `${new URL(p.url).pathname} P0 ${p.P0}${p.base ? ` (was ${p.base.P0})` : " (new)"} P1 ${p.P1}`).join("; ");
		const of = r.touched > r.pages.length ? ` of ${r.touched} touched (the rest unchecked)` : "";
		return `lint: ${r.ok ? "pass" : `${r.new_p0.length} NEW P0`} — ${r.pages.length} page(s)${of}: ${where}`;
	}

	/* The refusal text, or null. */
	static refusal(r){
		if (r.ok) return null;
		return `${r.new_p0.length} new layout-law P0 finding(s) (l42-lint, against the base):\n` + r.new_p0.slice(0, 12).map(f => `  ${new URL(f.url).pathname} @${f.width}  Law ${f.law} ${f.check}: ${f.msg} (${f.selector})`).join("\n")
			+ (r.new_p0.length > 12 ? `\n  … +${r.new_p0.length - 12} more` : "")
			+ `\nSee them outlined: node public/framework/lew42/lint/lint.mjs <url> --widths 1000,1920`;
	}

	/* The origin a repo's own site answers on: Servex proxies every project as <folder name>.localhost. */
	static origin_of(repo){ return `http://${path.basename(path.resolve(repo)).toLowerCase()}.localhost`; }

	/* The main checkout a worktree belongs to (a commit made in a worktree is in the main repo's object store too). */
	static main_of(dir){
		const r = spawnSync("git", ["rev-parse", "--path-format=absolute", "--git-common-dir"], { cwd: dir, encoding: "utf8", windowsHide: true });
		return r.status === 0 ? path.dirname(r.stdout.trim()) : dir;
	}

	static git(repo, ...a){ return spawnSync("git", a, { cwd: repo, encoding: "utf8", windowsHide: true }); }

	/* Every log of a task and of the tasks it started: the task's own session.jsonl/task.jsonl, the logs in the folders
	 * below it, and the folders its `{"task": "/framework/..."}` lines name (a child placed elsewhere). A parent that hands
	 * web work to a child minion never logs those commits itself. */
	static task_logs(task_dir, main, seen = new Set(), depth = 0){
		const dir = path.resolve(task_dir);
		if (seen.has(dir) || depth > 4 || !fs.existsSync(dir)) return [];
		seen.add(dir);
		const out = [], own = ["session.jsonl", "task.jsonl"].map(n => path.join(dir, n)).find(f => fs.existsSync(f));
		if (own){
			out.push(own);
			for (const l of fs.readFileSync(own, "utf8").split("\n")){
				if (!l.startsWith('{"task":"/')) continue;
				try { out.push(...this.task_logs(path.join(main, "public", JSON.parse(l).task), main, seen, depth + 1)); } catch {}
			}
		}
		for (const e of fs.readdirSync(dir, { withFileTypes: true })){
			if (e.isDirectory() && !/^(node_modules|\.git|shots|review)$/.test(e.name)) out.push(...this.task_logs(path.join(dir, e.name), main, seen, depth + 1));
		}
		return [...new Set(out)];
	}

	/* The commits a task claims, as {hash, files, repo?}: object lines `{"commit":{hash|sha, files, worktree}}` (the git hook), bare
	 * `{"commit":"<hex>"}` lines (append.mjs: no repo, no files), and every hash written in the `complete` evidence (a line in the
	 * logs, or `opts.evidence`, which close_task passes because its own complete line is not written yet). */
	static claimed(logs, main, evidence = ""){
		const out = [], hex = /\b[0-9a-f]{7,40}\b/g, add_text = t => { for (const h of String(t).match(hex) ?? []) if (/[a-f]/.test(h) || !/^\d+$/.test(h)) out.push({ hash: h }); };
		for (const file of logs){
			for (const l of fs.readFileSync(file, "utf8").split("\n")){
				let o; try { o = JSON.parse(l); } catch { continue; }
				const c = o?.commit;
				if (typeof c === "string") out.push({ hash: c });
				else if (c?.hash ?? c?.sha){
					// a removed worktree: its commits still sit in the main repo's object store
					const repo = c.worktree && fs.existsSync(c.worktree) ? this.main_of(c.worktree) : this.main_of(main);
					out.push({ hash: c.hash ?? c.sha, files: c.files ?? [], repo });
				}
				if (o?.complete?.evidence) add_text([].concat(o.complete.evidence).join(" "));
			}
		}
		add_text(evidence);
		return out;
	}

	/* The repos a task may have committed to: the main checkout, its sibling design and starter repos, and `extra`. */
	static repos(main, extra = []){
		const root = this.main_of(main), sibs = ["design", "starter"].map(n => path.join(path.dirname(root), n));
		const out = new Map();
		for (const r of [root, ...sibs, ...extra]){
			if (!r || !fs.existsSync(path.join(r, ".git"))) continue;
			const top = this.main_of(r);
			out.set(path.resolve(top).toLowerCase(), top);
		}
		return [...out.values()];
	}

	/* What a task changed, per repo: the files, and the base (the parent of its oldest commit there) and head (its newest).
	 * It counts the task's own commit lines, those of every task it started (child minions), and the commits named in the
	 * complete evidence, in the main repo and the design and starter repos. close_task uses this, so other agents' commits
	 * in the same window never count. `opts.evidence`: the evidence text of the close in progress. */
	static task_changes(task_dir, main = process.cwd(), opts = {}){
		const logs = this.task_logs(task_dir, main), repos = this.repos(main, opts.repos);
		const by = new Map();   // repo -> {hash -> logged files}
		for (const c of this.claimed(logs, main, opts.evidence)){
			const hit = c.repo ? [c.repo] : repos;
			for (const repo of hit){
				const r = this.git(repo, "rev-parse", "--verify", "-q", `${c.hash}^{commit}`);
				if (r.status !== 0) continue;
				const m = by.get(repo) ?? new Map();
				m.set(r.stdout.trim(), c.files ?? []);
				by.set(repo, m);
				break;
			}
		}
		const out = [];
		for (const [repo, hashes] of by){
			const sorted = this.git(repo, "rev-list", "--no-walk=sorted", ...hashes.keys()).stdout.split(/\r?\n/).filter(Boolean);   // newest first
			const files = new Set();
			for (const [h, logged] of hashes){
				for (const f of logged) files.add(f);
				for (const f of this.git(repo, "diff-tree", "--no-commit-id", "--name-only", "-r", "--no-renames", "--root", h).stdout.split(/\r?\n/).filter(Boolean)) files.add(f);
			}
			const base = this.git(repo, "rev-parse", "-q", "--verify", `${sorted.at(-1)}^`).stdout.trim();
			if (base) out.push({ repo, base, head: sorted[0], files: [...files] });
		}
		return out;
	}

	/* A repo whose commits are not logged as `commit` lines (the design and starter repos have no CommitLog hook): its
	 * commits since the task began. Coarser (another agent's commit in the same window counts too), so close_task uses
	 * it only for the closing agent's own repo. */
	static since_changes(repo, since){
		const g = (...a) => spawnSync("git", a, { cwd: repo, encoding: "utf8", windowsHide: true }).stdout.trim();
		const base = g("rev-list", "-1", `--before=${since}`, "HEAD"), head = g("rev-parse", "HEAD");
		if (!base || base === head) return null;
		return { repo: this.main_of(repo), base, head, files: [...new Set(g("diff", "--name-only", "--no-renames", base, head).split(/\r?\n/).filter(Boolean))] };
	}

	/* The gate over a whole task: one check per repo it committed to, merged into one answer. `opts.repo` + `opts.since`:
	 * the agent's own repo, checked by date when the task log has no commit line from it. */
	static async check_task(task_dir, opts = {}){
		const parts = [], changes = this.task_changes(task_dir, opts.main, { evidence: opts.evidence, repos: opts.repo ? [opts.repo] : [] });
		if (opts.repo && opts.since && fs.existsSync(opts.repo) && !changes.some(c => path.resolve(c.repo) === path.resolve(this.main_of(opts.repo)))){
			const c = this.since_changes(opts.repo, opts.since);
			if (c) changes.push(c);
		}
		for (const c of changes){
			if (!this.web_files(c.files).length) continue;
			parts.push(await this.check({ repo: c.repo, base: c.base, head: c.head, origin: opts.origin ?? this.origin_of(c.repo), files: c.files, lint: opts.lint }));
		}
		if (!parts.some(p => p.ran)) return { ran: false, why: parts[0]?.why ?? "no web files in the task's commits", ok: true, pages: [], P0: 0, P1: 0, new_p0: [] };
		const ran = parts.filter(p => p.ran);
		return { ran: true, ok: ran.every(p => p.ok), pages: ran.flatMap(p => p.pages), touched: ran.reduce((n, p) => n + (p.touched ?? p.pages.length), 0), P0: ran.reduce((n, p) => n + p.P0, 0), P1: ran.reduce((n, p) => n + p.P1, 0), new_p0: ran.flatMap(p => p.new_p0) };
	}
}

/* CLI */
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)){
	const args = process.argv.slice(2), flag = n => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : undefined; };
	let code = 0;
	try {
		const r = flag("--task") ? await LintGate.check_task(path.resolve(flag("--task")), { origin: flag("--origin"), repo: flag("--repo"), since: flag("--since"), evidence: flag("--evidence") })
			: await LintGate.check({ repo: path.resolve(flag("--repo") ?? "."), base: flag("--base") ?? "compliance/dev", head: flag("--head") ?? "HEAD",
				origin: flag("--origin") ?? LintGate.origin_of(LintGate.main_of(flag("--repo") ?? ".")), files: flag("--files")?.split(",") });
		if (args.includes("--json")) console.log(JSON.stringify({ ...r, sentence: LintGate.sentence(r), refusal: LintGate.refusal(r) }));
		else { console.log(LintGate.sentence(r)); const why = LintGate.refusal(r); if (why) console.log(why); }
		code = r.ok ? 0 : 1;
	} catch (e){ console.error(`lint gate failed: ${e.message}`); code = 2; }
	try { const { default: Browser } = await import(pathToFileURL(path.join(HERE, "Browser.mjs")).href); await Browser.close(); } catch {}
	process.exit(code);
}
