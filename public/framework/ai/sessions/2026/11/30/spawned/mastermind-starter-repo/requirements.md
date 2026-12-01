# Starter template repo and a "new repo" command

The owner's words, Dec 1, 2026 (voice, relayed by the voice app). Two messages; both are the acceptance test.

## 1. The first ask

1. **The `lew42/starter` GitHub repo, marked as a template repository.** Super minimal and clean: `index.html`, `app.js`, `page.js` (Page.Jsonl) plus `page.jsonl`, a tiny `server.js` that serves its `public/` and `/framework/*` from the sibling monorepo the way the design repo does, `package.json`, and `.gitignore` (bulk media stays out of git).
   - **One short readme, about a page:** what this repo is, how to run it, and a one-line-each menu of what's available (the framework, the Lew42 v3 design system and design.localhost/system/, Figma via Servex, Fal via Servex, Servex agents). Each item links to its existing docs and never copies them. The readme also says each repo documents only what's specific to it.
   - Model it on `C:\Code\lew42\design`'s working setup, stripped down.
2. **A "new repo" command:** a Servex tool `new_repo({name})`. It creates `lew42/<name>` from the template (private by default); clones it to `C:\Code\lew42\<name>`; registers and starts `<name>.localhost`, also registering the site root for the item tool; returns the URL. It refuses a name that already exists.
3. **Prove it:** create a throwaway `lew42/starter-test`, open `starter-test.localhost`, screenshot it with no console errors, then delete the test repo and its local folder. Ask before deleting anything else.
4. Note in the Servex docs how agents should act when the owner says "create a new repo".

Coordinate with mastermind-move-imports (framework import conversion) and mastermind-spawn-repo-path (agents get `repo`/`path` settings). Report in plain words with the proof screenshot.

## 2. The scope addition (Claude.ai projects are out; a new project must work from a brand-new chat)

1. **"Create a new repo <name>"** needs only a name: template → `lew42/<name>` (private), clone to `C:\Code\lew42\<name>`, serve at `<name>.localhost`, framework linked live, git hooks/guard per the repo-path agent's policy note. `new_repo` tested end to end.
2. **The starter README is the entry point for any agent**, one short page: what's here; a menu, one line each with a link (framework, Lew42 design system plus LAYOUT-LAW from the design repo's `docs/ui-kit/LAYOUT-LAW.md`, Figma, Fal, Servex, design.localhost); the base-vs-instance rule ("build in the instance, promote to the base when it's needed twice"); how a cloud chat attaches the repo (`add_repo lew42/<name>`, then read README.md).
3. **Write `docs/process/new-projects.md` in the design repo:** who makes repos (any chat, via Servex `new_repo` or the GitHub template), where they live (GitHub `lew42/*`, PC `C:\Code\lew42\*`, `*.localhost`), template vs fork, live vs pinned framework (link `framework/doc/distribution.md`).

Report back with the test proof and file paths.
