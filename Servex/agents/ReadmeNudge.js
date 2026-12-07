/* README NUDGE — "when you work in a folder, always read its readme" (the owner, 2026-12-07;
 * public/framework/ai/agents.md "Read, in this order", item 3). A PreToolUse hook that fires once per unseen
 * readme: before an agent touches a file (or Globs/Greps a folder) it has never been told to read, this
 * returns the readmes in that file's chain — repo root down to its folder — that it hasn't seen yet, nearest
 * first, at most 3, or nothing.
 *
 * "Seen": a readme already in the agent's system prompt (readme-chain.js's own walk; seeded once with
 * `seed(dir)`) counts as read; so does any `Read` tool call on a readme.md itself. Once a readme has been
 * NUDGED (returned from `for_tool`/`hook`) it also counts as seen — one nudge per readme per session, never
 * a repeat.
 *
 * The repo root is found fresh per path — the nearest ancestor holding a `.git` entry (a plain folder for the
 * main checkout, a FILE for a worktree) — not assumed, so the same instance works for a worktree, the design
 * repo, or any sibling repo an agent reaches into. Skips `node_modules`, `.git`, and the session store
 * (`public/framework/ai/sessions/`: records, not modules).
 *
 * Plain class, no throw: every lookup is wrapped by `readme_chain()` itself or guarded here; a path that
 * can't be read or resolved just yields no nudge, the same as a folder with nothing new to say. */
import fs from "node:fs";
import path from "node:path";
import { readme_chain } from "./readme-chain.js";

const FILE_TOOLS = new Set(["Read", "Edit", "Write", "MultiEdit", "NotebookEdit"]);
const DIR_TOOLS = new Set(["Glob", "Grep"]);
const SKIP_DIR_NAMES = new Set(["node_modules", ".git"]);
const SKIP_PREFIX = "public/framework/ai/sessions/";
const MAX_NUDGE = 3;

export class ReadmeNudge {
	constructor(){
		this.seen = new Set();     // repo-relative readme paths already read or nudged
		this._roots = new Map();   // absolute dir -> its repo root (or null), cached
	}

	/* The nearest ancestor of `start` holding a `.git` entry; null when `start` is outside any repo. */
	repo_root(start){
		if (this._roots.has(start)) return this._roots.get(start);
		let dir = start, root = null;
		for (;;){
			try { if (fs.existsSync(path.join(dir, ".git"))) { root = dir; break; } } catch {}
			const up = path.dirname(dir);
			if (up === dir) break;
			dir = up;
		}
		this._roots.set(start, root);
		return root;
	}

	rel(repo, abs){ return path.relative(repo, abs).split(path.sep).join("/"); }

	/* Mark every readme in `dir`'s own chain as already seen — what a Servex agent's system prompt already
	 * carries (the `path` chain: `Servex/agents/roles.js` `role_system`). Call once, at spawn. */
	seed(dir){
		if (!dir) return;
		const abs = path.resolve(dir);
		const repo = this.repo_root(abs);
		if (!repo) return;
		for (const r of readme_chain(abs, { repo })) this.seen.add(r.path);
	}

	skip(rel_dir){
		if (rel_dir.startsWith(SKIP_PREFIX)) return true;
		return rel_dir.split("/").some(seg => SKIP_DIR_NAMES.has(seg));
	}

	/* The folder a tool call is "working in": a file tool's own folder, a Glob/Grep's `path` as given (already
	 * a folder). Any other tool, or a call with no path, has nothing to check. */
	target_dir(tool_name, input = {}){
		if (FILE_TOOLS.has(tool_name)){
			const fp = input.file_path ?? input.notebook_path;
			return fp ? path.dirname(path.resolve(fp)) : null;
		}
		if (DIR_TOOLS.has(tool_name)) return input.path ? path.resolve(input.path) : null;
		return null;
	}

	/* The readmes to nudge for one tool call: unseen, nearest first, at most 3; [] when there is nothing new.
	 * Marks what it returns as seen, so the same readme is never nudged twice. */
	for_tool(tool_name, input = {}){
		if (tool_name === "Read" && input.file_path && /readme\.md$/i.test(path.basename(input.file_path))){
			const abs = path.resolve(input.file_path);
			const repo = this.repo_root(abs);
			if (repo) this.seen.add(this.rel(repo, abs));
		}
		const dir = this.target_dir(tool_name, input);
		if (!dir) return [];
		const repo = this.repo_root(dir);
		if (!repo) return [];
		if (this.skip(this.rel(repo, dir))) return [];
		const chain = readme_chain(dir, { repo });
		const unseen = chain.filter(r => !this.seen.has(r.path)).reverse().slice(0, MAX_NUDGE);
		for (const r of unseen) this.seen.add(r.path);
		return unseen.map(r => r.path);
	}

	nudge_text(paths){
		return paths.length ? `[Readme rule: this folder has a readme you have not read: ${paths.join(", ")}. Read it before you work here.]` : null;
	}

	/* The PreToolUse hook shape (never denies, never blocks): `{}` when there is nothing to say. */
	hook(tool_name, input = {}){
		const text = this.nudge_text(this.for_tool(tool_name, input));
		return text ? { hookSpecificOutput: { hookEventName: "PreToolUse", additionalContext: text } } : {};
	}
}

export default ReadmeNudge;
