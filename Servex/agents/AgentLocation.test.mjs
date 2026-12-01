/* node Servex/agents/AgentLocation.test.mjs — an agent's `repo` and `path` (the owner, 2026-12-01; AgentLocation.js).
 * Two throwaway repos in the temp dir: the location resolves and refuses the way spawn_agent needs, and the system-prompt
 * block (roles.js path_parts) holds the other repo's readmes and none of Servex's own. No process, no SDK call. */
import assert from "node:assert";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import AgentLocation from "./AgentLocation.js";
import { path_parts, role_system } from "./roles.js";
import Registry from "./Registry.js";

let n = 0;
const t = (ok, what) => { assert.ok(ok, what); n++; };
const throws = (fn, re, what) => { assert.throws(fn, re, what); n++; };

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "agent-location-"));
const design = path.join(tmp, "design");
fs.mkdirSync(path.join(design, ".git"), { recursive: true });
fs.mkdirSync(path.join(design, "docs", "blender"), { recursive: true });
fs.mkdirSync(path.join(design, "public", "join"), { recursive: true });
fs.writeFileSync(path.join(design, "README.md"), "# design\nDESIGN-ROOT-README\n");
fs.writeFileSync(path.join(design, "docs", "README.md"), "# docs\nDESIGN-DOCS-README\n");
const wt = path.join(tmp, "worktrees", "design-x");
fs.mkdirSync(wt, { recursive: true });
fs.writeFileSync(path.join(wt, ".git"), `gitdir: ${path.join(design, ".git", "worktrees", "design-x")}\n`);

// 1. repo + path, the three ways to write a path
const loc = AgentLocation.of({ repo: design, path: "docs/blender" });
t(loc.repo === path.resolve(design) && loc.path === "docs/blender", "repo is absolute, path is repo-relative with forward slashes");
t(loc.abs === path.join(design, "docs", "blender"), "abs joins the two");
t(AgentLocation.of({ repo: design, path: path.join(design, "docs") }).path === "docs", "an absolute path inside the repo becomes relative");
t(AgentLocation.of({ repo: design, path: "/join/" }).path === "public/join", "a /site/ path is served from public/");
t(AgentLocation.of({ repo: design }).path === null && AgentLocation.of({ repo: design, path: "" }).path === null, "no path: null");
t(AgentLocation.of({ repo: design, path: "." }).path === "", "'.' is the repo root");

// 2. cwd is the old name of repo
t(AgentLocation.of({ cwd: design }).repo === path.resolve(design), "cwd alone sets repo");
t(AgentLocation.of({ cwd: design.toUpperCase(), repo: design }).repo === path.resolve(design), "cwd and repo naming the same folder agree");
throws(() => AgentLocation.of({ cwd: tmp, repo: design }), /disagree/, "cwd and repo that differ are refused");

// 3. the refusals: a path outside its repo, a missing folder, a missing repo
throws(() => AgentLocation.of({ repo: design, path: "../worktrees" }), /outside its repo/, "a path outside its repo is refused, clearly");
throws(() => AgentLocation.of({ repo: design, path: tmp }), /outside its repo/, "an absolute path outside its repo is refused");
throws(() => AgentLocation.of({ repo: design, path: "nope" }), /not a folder in repo/, "a path that does not exist is refused");
throws(() => AgentLocation.of({ repo: path.join(tmp, "missing") }), /not a folder on this machine/, "a repo that does not exist is refused");

// 4. home: Servex's own repo or a worktree of it; the pool and the monorepo's rules key off this
t(AgentLocation.of({}).is_home && AgentLocation.of({}).repo === path.resolve(AgentLocation.HOME), "no repo given: Servex's own, which is home");
t(AgentLocation.of({ repo: AgentLocation.source_of(AgentLocation.HOME) }).is_home, "Servex run from a worktree still counts its main checkout as home");
t(!loc.is_home, "the design repo is not home");
const wloc = AgentLocation.of({ repo: wt }, { home: design });
t(AgentLocation.same(wloc.source, design) && wloc.is_home, "a worktree's source is the repo its .git file points at");

// 5. the system prompt block reads ONLY the agent's own repo
const pp = path_parts("docs", { repo: design });
t(pp.files.map(f => f.file).join().toLowerCase() === "readme.md,docs/readme.md", "the chain is the design repo's root and docs readmes");
t(pp.block.includes("DESIGN-DOCS-README") && pp.block.includes(`repo="${path.resolve(design).split(path.sep).join("/")}"`), "the block carries them and names the repo");
const sys = role_system("mastermind", { path: "docs", repo: design });
t(sys.includes("DESIGN-ROOT-README") && !sys.includes("=== readme.md ===\n# Lew42.com"), "the system prompt holds the design readmes, not the monorepo's root readme");

// 6. the registry row carries both (list_agents reads these rows)
const row = new Registry({ dir: tmp }).row({ id: "x", cwd: design, repo: design, path: "docs", state: "idle" });
t(row.repo === design && row.path === "docs", "the registry row has repo and path");
t(new Registry({ dir: tmp }).row({ id: "y", cwd: design }).repo === design, "an old agent with only cwd shows it as repo");

fs.rmSync(tmp, { recursive: true, force: true });
console.log(`AgentLocation: ${n} checks passed`);
