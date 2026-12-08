# New repo: when the owner says "create a new repo"

One Servex tool makes a new Lew42 repo with a working site:

```js
call({ tool: "new_repo", args: { name: "garden" } })
// → { url: "http://garden.localhost/", dir: "C:/Code/lew42/garden", repo: "https://github.com/lew42/garden", private: true }
```

## What the agent does

1. **Pick the name** from the owner's words: lowercase letters, digits and dashes, starting with a letter (it becomes `lew42/<name>` and `<name>.localhost`). If the owner gave none, choose a short one and say which.
2. **Call `new_repo({name})`.** Private by default; pass `private: false` only when the owner says public. A name already in use (a folder in `C:/Code/lew42/`, a Servex project, or a GitHub repo) is refused with one sentence and nothing is made: pick another name.
3. **Show the owner the url** it returns, with the repo link.
4. **Work in it** with an agent rooted there: `spawn_agent({ repo: "C:/Code/lew42/garden", ... })` ([spawn-agent.md](spawn-agent.md), "Where an agent works"). That agent reads the new repo's `README.md` first.
5. **Results are pages:** add cards to its home page with the item tool, `item({ path: "garden.localhost/", call: "content.add", args: { type: "part-text", text: "…" } })`.

## What the tool does

`NewRepo.create()` in [../NewRepo.js](../NewRepo.js), the `new_repo` tool in `Servex.js` `tools()`:

1. GitHub makes `lew42/<name>` from the template repo **`lew42/starter`** (GitHub's "Use this template", through the REST API).
2. It is cloned to `C:/Code/lew42/<name>`, beside the monorepo (its `server.js` serves `/framework/*` from `../monorepo`).
3. The template's word `starter` becomes the name: `package.json`'s name and description, the page title in `index.html` and `page.jsonl`, and every `starter` in `README.md` except the line "made from the `lew42/starter` template". That is committed and pushed.
4. `servex.add(dir)` gives it a port, `<name>.localhost` and an item-tool site root; it is started and the tool waits for its home page.

**GitHub access** is the token Git Credential Manager already keeps for github.com (scopes `repo`, `gist`, `workflow`), because `gh` is not installed. That token cannot delete a repo (no `delete_repo` scope): deleting one is the owner's, on GitHub (the repo's Settings → Delete).

## Removing a repo made by mistake

1. `stop_server({name})`, then unregister it: `DELETE http://127.0.0.1:8090/api/projects/<name>`.
2. ⚠ **Remove `public/framework` on its own first.** It is a directory junction into the monorepo's framework; a recursive delete that follows it deletes the monorepo's `public/framework`. In PowerShell: `(Get-Item C:/Code/lew42/<name>/public/framework -Force).Delete()` removes only the link. Then check no reparse point is left (`Get-ChildItem -Recurse -Force -Attributes ReparsePoint`) and delete the folder.
3. The GitHub repo is the owner's to delete (the token has no `delete_repo` scope): github.com/lew42/<name> → Settings → Delete this repository.

## The template

`lew42/starter` (local clone `C:/Code/lew42/starter`, so it also runs at `starter.localhost`): `index.html`, `app.js`, `page.js` (`Page.Jsonl`) + `page.jsonl`, `server.js`, `package.json`, `.gitignore`, and one short `README.md` that links the framework, the Lew42 v3 design system, Figma, Fal and Servex docs rather than copying them. It is modeled on `C:/Code/lew42/design`, stripped down. Change the template there, push, and every later `new_repo` gets it; repos made before keep what they had.

Test: `node Servex/NewRepo.test.mjs` (fake GitHub and git).

## A worktree of another repo (its own dev server)

Servex's scan skips linked git worktrees on purpose, and `Worktrees.js` only knows the monorepo's. To give a worktree of another repo (e.g. `C:/Code/lew42/design-ui`, a worktree of `design`) its own server at `<name>.localhost`, register it once with `start: true`:

```sh
curl -s -X POST http://127.0.0.1:8090/api/projects -H 'content-type: application/json' \
  -d '{"name":"design-ui","path":"C:/Code/lew42/design-ui","start":true}'
```

Servex then starts and supervises it like a scanned project (`start_server({name: "design-ui"})`, or the proxy on first request). Without `start` the route only points the proxy at a server you already run (`external`, what `worktree-up.mjs` does). The registration lasts until the next Servex restart; post it again after one. To remove it, `stop_server({name})` first (`DELETE` alone leaves the server running on its port), then the `DELETE` above. Its `package.json` routes (extra services) are not read for a registered project.
