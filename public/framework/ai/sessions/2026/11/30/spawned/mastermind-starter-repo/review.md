verdict: fix
1. [fix] The task folder has no `requirements.md` (the brief this review was told to read); the owner's ask survives only as the truncated `title` in `session.jsonl` line 1, so a fresh agent cannot check the work against the owner's words or continue from this folder alone. Write the brief (the owner's Dec 1 voice ask, verbatim) into `requirements.md`.
2. [note] The diff itself is correct: `Servex/NewRepo.js:109` adds the pair `add_repo lew42/<t>` → `add_repo lew42/<name>`, which matches the live template line in `C:/Code/lew42/starter/README.md` ("attach this repo with `add_repo lew42/starter`"), leaves "made from the `lew42/starter` template" alone, and `node Servex/NewRepo.test.mjs` passes (22 checks) with the new assertion at `Servex/NewRepo.test.mjs:62`.
3. [note] The rename is a list of literal string pairs, so it silently breaks whenever the template README's wording changes (this diff exists because one line was added there). A simpler, sturdier rule is to replace every `lew42/starter`, `lew42\starter` and `starter.localhost` except the one "made from" line, or to keep a placeholder token in the template; worth it only if the README keeps changing.
4. [note] `Servex/doc/new-repo.md:24` says the word `starter` is renamed in `README.md` without saying which lines; with the `add_repo` line now renamed too, one clause ("its heading, start line, local path, `add_repo` line and host") would save the next agent reading `rename()`.
5. [note] The E2E proof left lew42/starter-test on GitHub (the token has no `delete_repo`); it is filed as a card (`sessions/2026/11/30/cards/delete-the-test-repo-lew42-starter-test/`), so it is tracked, not dropped.

## Requirements
- 1 "Build a minimal starter template repo and a new repo command" — yes — lew42/starter exists (README.md, package.json, server.js, public/), `new_repo` tool in `Servex/NewRepo.js`, E2E proof logged in session.jsonl with proof-starter-test.png
- 2 this diff: new repos rename the README's `add_repo` line — yes — `Servex/NewRepo.js:109`, test 22 pass
- 3 brief present in the task folder — no — no requirements.md (finding 1)
- class shows its live instances — n/a — the diff changes no class shape, only one rename pair
## Words
- the template README is plain, full sentences, links instead of copies — yes — `C:/Code/lew42/starter/README.md`
- the commit message says what changed in plain words — yes — 0249b4fff2 "new_repo also names the README's add_repo line (how a cloud chat attaches the repo)"
