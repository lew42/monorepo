/* README NUDGE HOOK (2026-12-07): a PreToolUse hook for Read|Edit|Write|MultiEdit|NotebookEdit|Glob|Grep
 * that brings `Servex/agents/ReadmeNudge.js` to a VS Code tab (a plain Claude Code CLI session, which never
 * runs through Agents.js). Same class, same rule as the Servex-agent wiring (Agents.js `readme_nudge()`):
 * before touching a file or folder whose readme chain has an unseen readme, say so once as additionalContext.
 *
 * STATE lives in `os.tmpdir()`, keyed by this session's own id — never the repo (agents.md: "never the repo"
 * for per-session scratch state) — one JSON file holding the readmes already seen this session. A CLI hook is
 * a fresh process per call, so the running `ReadmeNudge` instance from the SDK wiring can't be reused here;
 * this persists just the one Set it needs and rebuilds a throwaway instance from it each time.
 *
 * Never throws, never blocks: any error exits 0 with no output, same promise as every other hook in this
 * folder (server-guard.mjs, step-prompt.mjs). */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));

async function main(){
	// A Servex agent loads these project hooks too, but already has the nudge in its SDK hooks (Agents.js readme_nudge()): skip, or it hears each readme twice.
	if (process.env.SERVEX_MCP) return;
	const input = JSON.parse(fs.readFileSync(0, "utf8") || "{}");
	const tool_name = input.tool_name;
	if (!["Read", "Edit", "Write", "MultiEdit", "NotebookEdit", "Glob", "Grep"].includes(tool_name)) return;
	const session_id = input.session_id;
	if (!session_id) return;

	const { ReadmeNudge } = await import(pathToFileURL(path.join(HERE, "..", "..", "Servex", "agents", "ReadmeNudge.js")));
	const stamp = path.join(os.tmpdir(), `readme-nudge-${session_id}.json`);
	let seen = [];
	try { seen = JSON.parse(fs.readFileSync(stamp, "utf8")); } catch {}

	const nudge = new ReadmeNudge();
	nudge.seen = new Set(seen);
	const out = nudge.hook(tool_name, input.tool_input ?? {});

	fs.writeFileSync(stamp, JSON.stringify([...nudge.seen]));
	if (out.hookSpecificOutput) process.stdout.write(JSON.stringify(out));
}

try { await main(); } catch {}
process.exit(0);
