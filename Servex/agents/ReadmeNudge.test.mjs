// The readme-rule nudge. Plain node: `node Servex/agents/ReadmeNudge.test.mjs`
import assert from "node:assert";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { ReadmeNudge } from "./ReadmeNudge.js";

let checks = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); checks++; };

// A throwaway repo (its own `.git`, so repo_root() finds it) with four nested readmes and a
// node_modules/ and a sessions/ folder to prove the skips. Not under this repo's public/ —
// Server/health.mjs watches that tree, and a test fixture should never fire a live reload.
const root = fs.mkdtempSync(path.join(os.tmpdir(), "readme-nudge-"));
fs.mkdirSync(path.join(root, ".git"));
fs.writeFileSync(path.join(root, "readme.md"), "# root\n");
fs.mkdirSync(path.join(root, "a", "b", "c", "d"), { recursive: true });
fs.writeFileSync(path.join(root, "a", "readme.md"), "# a\n");
fs.writeFileSync(path.join(root, "a", "b", "readme.md"), "# a/b\n");
fs.writeFileSync(path.join(root, "a", "b", "c", "readme.md"), "# a/b/c\n");
fs.writeFileSync(path.join(root, "a", "b", "c", "d", "file.js"), "export {};\n");
fs.mkdirSync(path.join(root, "node_modules", "pkg"), { recursive: true });
fs.writeFileSync(path.join(root, "node_modules", "pkg", "file.js"), "export {};\n");
fs.mkdirSync(path.join(root, "public", "framework", "ai", "sessions", "2026"), { recursive: true });
fs.writeFileSync(path.join(root, "public", "framework", "ai", "sessions", "2026", "file.js"), "export {};\n");
fs.mkdirSync(path.join(root, "x"), { recursive: true });
fs.writeFileSync(path.join(root, "x", "readme.md"), "# x\n");
fs.mkdirSync(path.join(root, "x", "y"), { recursive: true });
fs.writeFileSync(path.join(root, "x", "y", "file.js"), "export {};\n");

const deep = path.join(root, "a", "b", "c", "d", "file.js");

{
	const nudge = new ReadmeNudge();
	const paths = nudge.for_tool("Edit", { file_path: deep });
	assert.deepStrictEqual(paths, ["a/b/c/readme.md", "a/b/readme.md", "a/readme.md"],
		"nearest three, nearest first; the farthest (root) readme is capped out");
	ok(nudge.nudge_text(paths).startsWith("[Readme rule:"), "the nudge text has the owner's exact wording");

	// the cap only deferred the root readme — it's still unseen, so it surfaces on the very next call...
	const again = nudge.for_tool("Edit", { file_path: deep });
	assert.deepStrictEqual(again, ["readme.md"], "the capped-out root readme nudges once it's the nearest unseen one left");
	// ...and after that, nothing in this chain is left to nudge.
	assert.deepStrictEqual(nudge.hook("Edit", { file_path: deep }), {}, "every readme in the chain is now seen: no repeat nudge");
}

{
	// Reading a readme.md directly marks it seen without ever nudging for it (it may still nudge for an
	// ancestor readme above it that is still unseen — here, the root's).
	const nudge = new ReadmeNudge();
	const read = nudge.hook("Read", { file_path: path.join(root, "x", "readme.md") });
	ok(!read.hookSpecificOutput?.additionalContext?.includes("x/readme.md"), "reading a readme does not nudge about itself");
	const sibling = nudge.hook("Edit", { file_path: path.join(root, "x", "y", "file.js") });
	ok(!sibling.hookSpecificOutput?.additionalContext?.includes("x/readme.md"), "x/readme.md was already marked seen by the direct Read");
}

{
	// seed(dir): what the system prompt's own readme chain already gave the agent — root, a/, a/b/, but not
	// a/b/c/ (one level deeper than the seeded dir), which still nudges.
	const nudge = new ReadmeNudge();
	nudge.seed(path.join(root, "a", "b"));
	const after_seed = nudge.for_tool("Edit", { file_path: path.join(root, "a", "b", "c", "file.js") });
	assert.deepStrictEqual(after_seed, ["a/b/c/readme.md"], "only the one level the system prompt didn't already carry nudges");
}

{
	// Skips: node_modules and the session store never nudge, even with unseen readmes above them.
	const nudge = new ReadmeNudge();
	ok(Object.keys(nudge.hook("Edit", { file_path: path.join(root, "node_modules", "pkg", "file.js") })).length === 0, "node_modules is skipped");
	ok(Object.keys(nudge.hook("Edit", { file_path: path.join(root, "public", "framework", "ai", "sessions", "2026", "file.js") })).length === 0, "the session store is skipped");
}

{
	// Glob/Grep take `path` as the folder itself, not a file inside it.
	const nudge = new ReadmeNudge();
	const grep = nudge.hook("Grep", { path: path.join(root, "x") });
	ok(grep.hookSpecificOutput?.additionalContext?.includes("x/readme.md"), "Grep's `path` is read as a folder");
}

{
	// A tool this class does not track (Bash) and a file-tool call with no path: never throws, never nudges.
	const nudge = new ReadmeNudge();
	assert.deepStrictEqual(nudge.hook("Bash", { command: "ls" }), {}, "an untracked tool is a no-op");
	assert.deepStrictEqual(nudge.hook("Edit", {}), {}, "a call with no file_path is a no-op");
}

fs.rmSync(root, { recursive: true, force: true });

console.log(`ReadmeNudge.test.mjs: ${checks} checks ok`);
