// Two session ids that share their first 8 hex never share a folder: DatedFiles.session_dir and Session.locate give the second one its full uuid.
// `node Server/session-dir-clash.test.mjs`. Doc: public/framework/core/Session/doc/identity.md.
import assert from "node:assert";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import DatedFiles from "./DatedFiles.mjs";
import Session from "../public/framework/core/Session/Session.js";

let n = 0;
const ok = (c, m) => { assert.ok(c, m); n++; console.log("ok", m); };
const A = "a1c1d1e1-0001-4a19-9b01-000000000001", B = "a1c1d1e1-0002-4a19-9b01-000000000002";
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "session-clash-")), ROOT = DatedFiles.ROOT;
try {
	DatedFiles.ROOT = TMP;
	const day = DatedFiles.sessions.day_dir("2026-09-19");
	const short = path.join(day, "session-a1c1d1e1");
	ok(DatedFiles.sessions.session_dir(A, "2026-09-19") === short, "a new id gets session-<id8>");
	fs.mkdirSync(short, { recursive: true });
	fs.writeFileSync(path.join(short, "cache.jsonl"), JSON.stringify({ summary: { v: 2, id: A } }) + "\n");
	ok(DatedFiles.sessions.session_dir(A, "2026-09-19") === short, "its own folder is found again");
	ok(DatedFiles.sessions.session_dir(B, "2026-09-19") === path.join(day, B), "a second id with the same first 8 hex gets its full uuid, not the first one's folder");
	ok(DatedFiles.sessions.session_dir(B, "2026-09-22") === path.join(DatedFiles.sessions.day_dir("2026-09-22"), "session-a1c1d1e1"), "on another day the short name is free");
	fs.mkdirSync(path.join(day, B));
	ok(DatedFiles.sessions.session_dir(B, "2026-09-20") === path.join(day, B), "and is found again days later");
	const quiet = path.join(DatedFiles.sessions.day_dir("2026-09-25"), "session-bbbbbbbb");
	fs.mkdirSync(quiet, { recursive: true });
	ok(DatedFiles.sessions.session_dir("bbbbbbbb-0000-4000-8000-000000000000", "2026-09-25") === quiet, "a folder that names no id is still taken to be the caller's (old folders)");
	ok(DatedFiles.owner(short) === A && DatedFiles.owner(quiet) === null, "owner() reads the id a folder holds");
	// One session, one folder: a long-running session resumed weeks later still gets the folder of the day it began, even if a later one exists.
	const later = path.join(DatedFiles.sessions.day_dir("2026-10-24"), "session-a1c1d1e1");
	fs.mkdirSync(later, { recursive: true }); fs.writeFileSync(path.join(later, "session.jsonl"), JSON.stringify({ session: { id: A } }) + "\n");
	ok(DatedFiles.sessions.session_dir(A, "2026-10-25") === short, "36 days later, with a second folder on 10/24, the oldest folder (the day it began) wins");

	// A spawned agent's folder is nested in its parent's (claimed): task homes and session_dir find it, never a new session-<id8> beside it.
	const P = "dddddddd-0001-4a19-9b01-000000000001", K = "eeeeeeee-0001-4a19-9b01-000000000001", dday = DatedFiles.sessions.day_dir("2026-12-01");
	const parent_dir = path.join(dday, "spawned", "mastermind-p"), kid_dir = path.join(parent_dir, "mastermind-kid");
	fs.mkdirSync(parent_dir, { recursive: true }); fs.writeFileSync(path.join(parent_dir, "session.jsonl"), JSON.stringify({ session: { id: P } }) + "\n");
	DatedFiles.sessions.session_folders().create(K, { dir: kid_dir, first: { session: { id: K } } });
	ok(DatedFiles.sessions.session_dir(K, "2026-12-01") === kid_dir, "a nested spawned session's folder is its home, not a new session-<id8>");
	ok(DatedFiles.sessions.home({ slug: "phase-1", session_id: K, day: "2026-12-01" }) === path.join(kid_dir, "phase-1"), "a new task of a nested session goes inside it");

	// Session.locate: the same rule from the class side (an AISessionIndex cache write).
	// The folders on disk are the truth (SessionFolders): A holds session-a1c1d1e1 on 09/19, so a new B that day gets its full uuid.
	class S extends Session { static days = new Map(); static slugs = new Map(); static scanned = false; static root_url(){ return pathToFileURL(path.join(TMP, "public/framework/ai/sessions") + path.sep); } }
	const D2 = "a1c1d1e1-0003-4a19-9b01-000000000003", url = await S.locate(D2, "2026-09-19T18:00:00");
	ok(url.href.endsWith(`/2026/09/19/${D2}/`), "locate gives the second id its full uuid");
	const C = "cccccccc-0001-4a19-9b01-000000000001";
	ok((await S.locate(C, "2026-09-19T18:00:00")).href.endsWith("/2026/09/19/session-cccccccc/"), "an id with no clash keeps session-<id8>");
} finally { DatedFiles.ROOT = ROOT; fs.rmSync(TMP, { recursive: true, force: true }); }
console.log(`${n} passing`);
