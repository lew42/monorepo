# Design DX audit: how sites use the framework, and the delta to distribution.md (2026-12-01)

**The recommendation in 5 lines.** Keep [distribution.md](/framework/doc/distribution.md) (2026-11-30): one framework, one version, per-site import-map pin. Change four things:
1. **Use npm as the only outlet.** A release script publishes the code only (no `ai/`, docs or png). jsDelivr then serves `cdn.jsdelivr.net/npm/@lew42/framework@X/` with no setup, so there's no `cdn.lew42.com` Worker and no separate framework repo for the CDN.
2. **Let a site be just `public/` plus a `package.json` line** (`"lew42": {"framework": "live" | "1.2.0"}`). Servex serves it directly, so the starter has no `server.js`. Today each site carries a 40-line copy of the server.
3. **Finish the relative-imports step.** 19 library files still use root paths, and that breaks a pinned copy.
4. **Make Servex installable.** Today it is tied to `C:/Code`, the owner's GitHub org, port 80 and Windows (numbers below).
**This week's first step:** fix the 19 imports and add a guard, then move the `server.js` copies into one shared monorepo module. Neither changes how any site behaves.

## A1. How design uses the framework today (live, not pinned)
- `design/server.js:22-24` makes `public/framework` a **directory junction** to `../monorepo/public/framework` (`.gitignore` excludes it). Edits show up at once, and a break shows up at once too.
- `server.js:26-32` also **imports the monorepo's node code**: `Server/Server.js`, DevSocket with Tail/Append/Tab, FolderNames and PageIndex. So a site depends on the monorepo's server code as well as its browser files. `LEW42_MONOREPO` can override the path (`:13`).
- `public/index.html` loads `/app.js` and an import map that is only for three.js (jsDelivr `three@0.170.0`). `public/app.js:4-9` imports `/framework/...` by root path, and 31 design pages import `/app.js`.
- `design/tools/*.mjs` (system-lint, twin-check, tokens-diff/gen, system-shots) reach `../../monorepo` for the lint tool, Browser.mjs and l42.css.
- **The starter (`lew42/starter`) works the same way.** Its `server.js` is a near-copy of design's, and it has the same junction. Servex `new_repo` (`Servex/NewRepo.js`) creates a repo from that template at `C:/Code/lew42/<name>`.
- **distribution.md describes this wrongly in two places.** It calls the junction "not recommended for agents" (a recursive delete follows it into the monorepo, the same trap as the `node_modules` link incidents), but the junction is what was built. The 11-30 report says design "has no package.json"; it has one now.

## A2. What lives where, and where it should
| Thing | Today | Should be |
|---|---|---|
| View / App / Page / Router (`core/`, ~1.2 MB of code) | `monorepo/public/framework/` | **framework**, `@lew42/framework` |
| Lew42 theme, `l42.css`, l42-lint, tokens | `framework/lew42/`, `styles/layers/theme/lew42/` | **design system**, its own folder in the same release (or a second package `@lew42/l42`) |
| Recipes, LAYOUT-LAW, /system/ pages, Figma token sync | `design/` | **design system's docs and site**, which can stay in design |
| Site server (static, socket, Tail, PageIndex) | copied into each `server.js` | **Servex built-in**, or `@lew42/server` |
| `index.html`, `app.js`, `page.jsonl`, README | starter | **starter** (only these, plus `package.json`) |
| Sofia, GLBs, Blender, Fal | design | **project** |
| Task logs and AI sessions (`framework/ai/`) | **inside the framework folder** | outside the framework, in a Servex data dir or its own repo |

## A3. Monorepo bloat (counted, nothing run)
- **Repo:** 28,946 tracked files, and `.git` is **1.3 GB**. On disk, `public/` is 3.5 GB and `public/framework/` is 2.8 GB; `Servex/` is 275 MB, `Server/` 3.7 MB and root `node_modules/` 3.7 MB. `public/framework` alone has 25,609 tracked files: **17,356 are `ai/` logs** and 660 are images. Servex writes its logs there (35 files reference `public/framework/ai`, this report included). This, not the code, is why the framework looks heavy.
- **Code:** framework 2,287 js files / 164k LOC (excluding `ai/`); Server 314 files / 41k LOC; Servex 303 files / 52k LOC. Servex deps are `claude-agent-sdk@latest` (unpinned) and `http-proxy`.
- **Whisper:** small in the repo (`Server/plugins/Whisper.js` 211 LOC; about 110 tracked files mention it, 6.8k lines, mostly UI and docs). On disk it is **2.7 GB** in `%LOCALAPPDATA%/lew42/whisper` (exe plus models). Servex starts it on port 8178 (`Servex.js:540`). Nothing reads it from git, so it is an opt-in install.
- **Tests:** there are 357 `*.test.*` files (Servex 131, public 111, Server 79, worker 8, tools 3, .claude 5) and 295 more under `proof/` or `test/` folders. **There is no `test` script and no runner.** Only 3 files use `node:test`; the rest are scripts run by hand, so nothing tells you which ones pass. Per the brief, I ran none. `check.mjs:1` imports Playwright from `C:/Users/mike/...`.
- **What blocks another user from running Servex:** `this.root ??= "C:/Code"` (`Servex.js:134`); `C:/Code` appears in 16 files and `C:\\Code` in 3. `lew42/monorepo` is hard-coded in 7 files. `new_repo` assumes the `lew42` GitHub org and `C:/Code/lew42` (`Servex.js:1076`). The proxy takes **port 80** (`:137`) and the dashboard 8090. Windows-only code: PowerShell in 28 files, taskkill/wmic/CIM in 31, plus `hidden-launch.vbs`. The keeper is `Servex/sustain.mjs` (spawn, wait, respawn); nothing starts it at logon.

## B. The delta to distribution.md, against your options
- **(a) A starter plus opt-in npm: yes,** but only the **node** side should be npm installs (`@lew42/servex` global; Whisper as an optional add-on). Browser code needs no `npm install`, because an import map points `/framework/` at jsDelivr's npm mirror.
- **(b) npm link: no.** The junction already does the same thing with one fewer step per machine. A guard should refuse a recursive delete that crosses it.
- **(c) Versioned CDN URLs: yes,** through npm and jsDelivr rather than GitHub tags. A `gh/...@tag` URL would ship the 1.3 GB history and the `ai/` logs; an npm tarball ships the 1.2 MB of code. Watch the license (open question 4): a public npm package is public code.
- **(d) Workspaces: no.** distribution.md already argues this, and I agree.
- **Per-site pinning:** one field in `package.json`, and Servex writes the import-map line into the served `index.html`. `"live"` maps `/framework/` to the local checkout; `"1.2.0"` maps it to `cdn.jsdelivr.net/npm/@lew42/framework@1.2.0/`. You edit the framework locally by flipping that site to `live`; nothing else changes.
- **Servex installed globally:** `npm i -g @lew42/servex`, then `servex install`, which registers a logon task that runs `sustain.mjs`. A config file holds the root folders, GitHub org and ports, replacing the hard-coded values above. It already reverse-proxies `*.localhost`.

**What a new site looks like:** `package.json` (`{"name","lew42":{"framework":"1.2.0"}}`), `public/index.html`, `public/app.js` (3 lines), `public/page.jsonl`, `README.md`. There is no `server.js` and no `node_modules`.

## Migration, smallest first
1. **This week:** fix the 13 `/framework/` and 6 `/app.js` root imports in library files (e.g. `ux/Rename/Rename.js`, `ext/Doc/Doc.js`), and add a check that fails on new ones. Then move `server.js` into one shared monorepo module, `Server/site.mjs`, so design's and starter's copies become a single import line. Behaviour stays the same; the near-duplicates go.
2. Read `"lew42".framework` in Servex, inject the import map, and serve sites that have no `server.js`. Remove `server.js` from the starter.
3. A release script copies code only (excluding `ai/`, docs, images and tests), publishes `@lew42/framework@X`, and pins design to it once as a proof.
4. Move Servex's log writing out of `public/framework/ai/`.
5. Give Servex a config file (root, org, ports), add `servex install` with a logon task, make Whisper opt-in, and add a single test runner.

**Alternatives and when they win:** (1) **Vendored copy** (`fw pull 1.2.0` into `public/framework/`, committed) wins for a site that must work offline or be sold self-hosted. (2) **A separate small framework repo with GitHub tags** wins if you would rather not publish to npm at all (private code), but it needs the `ai/` split first.
