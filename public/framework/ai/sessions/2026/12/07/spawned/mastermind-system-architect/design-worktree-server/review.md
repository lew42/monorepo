verdict: fix
1. [fix] The new "A worktree of another repo" section isn't in the readme index: Servex/readme.md:120 still describes doc/new-repo.md only as "the `new_repo` tool and the `lew42/starter` template". An agent with the design-ui problem will never open that doc. Add the section (or a "POST /api/projects start:true" phrase) to that line.
2. [fix] Nobody can tell from the task folder whether this is done. It holds only requirements.md and review/: no task log, no outcome, and no proof that the "Done means" check ran (post `start:true`, then `start_server({name:"design-ui"})` serves http://design-ui.localhost/ after a restart). Commit da97b0adc8 sits unmerged on worktree/servex-managed-project. Log the merge, the restart and that check's result there.
3. [note] The doc's last sentence, "Remove it with the `DELETE` above" (Servex/doc/new-repo.md, new section), skips a step that now matters. With `start:true`, Servex owns a detached process, and DELETE (Servex.js `router.delete("/api/projects/:name")`) only drops it from `this.processes`. The server keeps running and keeps its port. Say "stop_server first, then DELETE", as step 1 of "Removing a repo" already does.
4. [note] The POST route never calls `this.serve(project)`, unlike `add()` (Servex.js:431-438). So a registered checkout's `package.json` `servex.routes` are ignored. That's harmless for design-ui, whose package.json has none. Write it down if another repo ever needs routes.
5. [note] The change is about as simple as it can be. `this.add(dir)` would not have worked: it names the project from `package.json`, a worktree of `design` would get the name "design", and `add()` would silently return nothing on the clash. The explicit `name` is what makes it work. After a Servex restart, the detached server is adopted again (Process.js `adopt()`) once the project is re-posted. The doc could say so, so "post it again" doesn't read as "it stopped".

## Requirements
- 1 "`POST /api/projects` takes `start: true`, registers the folder as a Servex-managed project (not `external`), so `start_server` and the proxy start it" — yes. Servex.js POST route passes `external: !start`, and it refuses a folder with no package.json. `runner()` and `autostart()` (Servex.js:470-515) then treat it like any scanned project, and Project.start_command finds design-ui's server.js.
- 2 "about 5 lines, no new concept" — yes. The diff changes 3 code lines plus a comment.
- 3 "Done means: after a Servex restart … serves http://design-ui.localhost/" — not shown. The code path is right, but there's no record that it was run (finding 2).
- 4 "Doc: Servex/doc/new-repo.md, 'A worktree of another repo'" — yes, the section exists. It isn't indexed (finding 1).
- class with live instances — n/a. No class was added; Project is unchanged.

## Words
- The new doc section — yes. It's plain, gives one runnable curl, and says how long the registration lasts and how it differs from `external`.
- The Servex.js comment — yes. It's clear and dated, and says who asked.
