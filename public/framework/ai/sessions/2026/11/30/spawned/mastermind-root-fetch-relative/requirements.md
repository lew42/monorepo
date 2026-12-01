# Requirements: make the framework's data fetches relative, fix three dead imports

Brief (owner's follow-up to mastermind-move-imports, merged 79adad9e5), in order:

1. Framework files that `fetch("/framework/…")` from the site root resolve relative to their own module (`new URL("../x.json", import.meta.url)`), so the framework can be served from a version folder (goal: [distribution.md](/framework/doc/distribution.md)).
2. Three live broken imports: `dev/DevBar/says.js` (composer), and the `/imagine/design/navigation/` and `/imagine/design/color/sections/` pages (each imports a helper). Fix or drop cleanly; never invent the missing files; if the feature never existed, drop the import and leave a one-line note.
3. Prove pinning: copy `public/framework` to a temp folder served at `/framework-pin-test/`, load modules from it, confirm no request escapes to `/framework/`, delete the copy.

Also: core tests add no failures; page-load check; update distribution.md.

## Result

- 1: done, about 30 loader sites in 23 files (commit b7e1ef709c).
- 2: `says.js` loads `ai/v/3/Composer.js` (renamed from `compose.js` 2026-10-12; the review checked `Composer.box`). The two `/imagine/design/` pages import their study from where the files now live (`/web/nav/doc/study/lab.js` + `navigation.css`; `/framework/styles/system/studies/color/sections/` `sections.js`, `sections.css`, `decisions.md`); an earlier draft dropped them as "never committed" after checking only the old path, and review caught it.
- 3: 332 requests, 330 under the copy, 0 to `/framework/` (the other two: the stubbed `/layouts/browse/verdicts.js` and the favicon; with the stub removed the chain escapes, because `ext/Ask/verdict.js` imports that site module — listed in [todo](/framework/ai/todo.md)).
- Count: about 45 loader sites in total (the brief's "about 30 in 23 files" was its estimate before the constants like `GROUPS_URL` and `AgentUrl.URL` were counted).
- Root-bound on purpose or left for the next pass: `page.js` files keep root fetches (pages are consumers: `audit/browsable`, `ext/DesignTool/audit`, `ai/v/2`, `ai/v/3`, `ai/sessions/2026/09/22/session-36e558ed/record`); the `static AI` link constants in `ai/cards/CardDir.js`, `ai/rail/DashRow.js`, `ai/rail/DashChips.js` and `core/Page/ext/Inbox/{Timeline,WaitingOnYou,timeline/TimelineTalk}.js` are page links, not loaders. To list any remaining loader hit, run the straggler grep in [tools/readme.md](/tools/readme.md) (the loaders were converted in the worktree branch `worktree/qf-1`, so run it there or after the merge).
- Core tests: 58 passed, 0 failed.

## Files in this folder

- `pin-proof.html`: the page placed beside the copy; imports 21 data-fetching modules with `./` paths and runs the classes that use them.
- `pin-proof.mjs`: the Playwright script that loads it and logs every request; prints any starting with `/framework/`. It stubs `/layouts/browse/verdicts.js` (the one remaining framework-to-site import, see [todo](/framework/ai/todo.md)); without the stub the proof fails on exactly that file.
- `past-work.md`, `review/`, `review.jsonl`, `shots/`: the past-work search and the review's own records.
- `task.jsonl`, `session.jsonl`, `inbox.jsonl`: the task log, session log and inbox.
