/* AgentLocation — where a Servex agent works: its `repo` and its `path` (the owner, 2026-12-01).
 *
 *   repo   the root: the agent's working directory, its git root, the source of its worktrees.
 *          C:\Code\lew42\monorepo, C:\Code\lew42\design, or a worktree of one. `cwd` is the old name for it.
 *   path   a folder INSIDE repo, the agent's focus. Its readme chain (repo root down to path, from this repo
 *          only) goes into the agent's system prompt (roles.js path_parts). null = no focus folder.
 *
 *   const loc = AgentLocation.of({ repo: "C:/Code/lew42/design", path: "docs" });
 *   loc.repo      // "C:\\Code\\lew42\\design"  (absolute, as the OS writes it)
 *   loc.path      // "docs"                     (repo-relative, forward slashes; null when none)
 *   loc.abs       // "C:\\Code\\lew42\\design\\docs"
 *   loc.is_home   // false: not the repo Servex runs from, nor a worktree of it (the worktree
 *                 //        pool and the monorepo's own rules only apply when this is true)
 *
 * `path` is read three ways: repo-relative ("public/framework/ai"), a site path with a leading
 * slash ("/framework/ai/" is served from "public/framework/ai"), or absolute (it must sit inside
 * repo). A path outside its repo, a folder that does not exist, or a `cwd` that disagrees with
 * `repo` throws one clear line. Used by Agents.spawn (Agents.js), which keeps the agent's `cwd`
 * equal to `repo` for the SDK. Test: AgentLocation.test.mjs. Doc: Servex/doc/spawn-agent.md. */
import fs from "node:fs";
import path from "node:path";
import { REPO } from "./readme-chain.js";

const is_dir = p => { try { return fs.statSync(p).isDirectory(); } catch { return false; } };
const key = p => path.resolve(p).toLowerCase();

export default class AgentLocation {

	/* The repo Servex runs from (this file's own checkout). */
	static HOME = REPO;

	static of(spec = {}, opts = {}){ return new AgentLocation(spec, opts); }

	/* Two folders are the same one (Windows paths ignore case and slash direction). */
	static same(a, b){ return key(a) === key(b); }

	constructor({ repo, path: focus, cwd } = {}, { home = AgentLocation.HOME } = {}){
		if (repo && cwd && !AgentLocation.same(repo, cwd))
			throw new Error(`repo "${repo}" and cwd "${cwd}" disagree. cwd is the old name for repo: pass only repo.`);
		this.home = path.resolve(home);
		this.repo = path.resolve(repo || cwd || home);
		if (!is_dir(this.repo)) throw new Error(`repo "${this.repo}" is not a folder on this machine.`);
		this.path = focus == null || String(focus).trim() === "" ? null : this.relative(focus);
	}

	/* A path, written any of the three ways, -> repo-relative with forward slashes ("" is the root). */
	relative(input){
		let d = String(input).trim().replace(/\\/g, "/");
		const drive = /^[a-z]:\//i.test(d);
		if (!drive && d.startsWith("/")) d = "public" + d;          // a site path
		const abs = path.resolve(this.repo, d);
		const rel = path.relative(this.repo, abs);
		if (rel.startsWith("..") || path.isAbsolute(rel))
			throw new Error(`path "${input}" is outside its repo "${this.repo}". Give a folder inside the repo, or set repo to the repo that holds it.`);
		if (!is_dir(abs)) throw new Error(`path "${input}" is not a folder in repo "${this.repo}".`);
		return rel.split(path.sep).join("/");
	}

	get abs(){ return this.path == null ? this.repo : path.join(this.repo, this.path); }

	/* Servex's own repo, or a worktree of it (either side may be the worktree). */
	get is_home(){ return AgentLocation.same(this.source, AgentLocation.source_of(this.home)); }

	/* The repo whose worktrees `repo` may be: the main checkout, or `repo` itself. */
	get source(){ return AgentLocation.source_of(this.repo); }

	/* C:/Code/lew42/worktrees/<slug> is a worktree of whichever repo its .git FILE points at; a .git folder is a main checkout. */
	static source_of(dir){
		try {
			const git = path.join(dir, ".git");
			if (fs.statSync(git).isDirectory()) return path.resolve(dir);
			const to = fs.readFileSync(git, "utf8").match(/^gitdir:\s*(.+)$/m)?.[1]?.trim();
			const m = to && path.resolve(dir, to).match(/^(.*?)[\\/]\.git[\\/]worktrees[\\/]/);
			return m ? path.resolve(m[1]) : path.resolve(dir);
		} catch { return path.resolve(dir); }
	}

	toJSON(){ return { repo: this.repo, path: this.path }; }
}
