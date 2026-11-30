# How other repos should use the framework (2026-11-30)

**Recommendation:** the design repo gets its own tiny dev server. Servex starts it at `design.localhost`, like any project with a `package.json`. That server serves the design repo's own pages, and it serves `/framework/...` straight from the monorepo checkout beside it (`../monorepo/public/framework/`). Every page in the design repo imports the framework the same way the monorepo's pages do (`/framework/core/App/App.js`, via its own `/app.js`). An edit to the framework shows up in both repos at once: no publishing, no npm link, no copying. Where the framework comes from is one setting in that server. Later it can point at an npm package or at lew42.com without any page changing. **Don't publish to npm yet.** Do that when someone outside this PC needs it, and only after the framework is separated from the AI log.

Research only: no code was changed. The commands and file paths behind every claim are below.

---

## 1. What your old notes say

There are three places, and none of them reached a decision.

| When | Where | What you said |
|---|---|---|
| **2025-11-19**, livestream "losing my mind day" ([timeline](/youtube/michaellewis_813/videos/2025-11-19_oUOhqKOn2Jc/timeline.jsonl), ~22:00–29:00 and ~1:50:00) | your own voice | The whole stream circles "how to package and share the framework": git submodules, an npm module, a CDN, import maps, or copying it into a StackBlitz starter. **Leaning:** "a quick solution to my whole embedding the framework problem is to just use a GitHub CDN and import the app from the CDN" for starters; then npm only as "literally just one package, one import statement… an `@lew42/framework` scoped package". **Rejected:** writing an import-map generator ("several days… a Hail Mary that barely works… I got to stick to what's simple"), "not doing node modules in the public directory", and linking ("good locally but not good for anywhere else"). **The pain you named:** with several repos using the framework, every framework edit has to be pushed up and pulled down, or published and then updated everywhere. |
| **2026-09-06** | your notes, item 039 ([notes-pages-3](/framework/ai/sessions/2026/09/06/notes-pages-3/requirements.md)) | Versioned files: `/1/Thing1.js`, with `/1/0/…` published as 1.0.x. An idea, never built. |
| **2026-10-13** | dictation (transcript `730e8a7b`), written up in [ai/doc/repo-size.md, "Open: the framework's future shape"](/framework/ai/doc/repo-size.md) | "We got to get back to an actual blank-state framework, where if you wanted to create a new website of your own, you could clone the monorepo… Now, having said that, I do recall that's not actually the strategy I was going for… using NPM, publishing some sort of package that maybe allows Servex to… set up servers… how the framework becomes a useful base for a new site is still a big question mark." It is recorded as **open, two shapes: clone a blank-state monorepo, or an npm package that Servex sets up**. It is also listed as an open question in [asks-outcomes.md:105](/framework/ai/doc/asks-outcomes.md). |

**Also relevant:**
- **Submodules have already hurt once.** The old Servex repo held a stale git submodule of the server (2026-09-19/22, [servex-port](/framework/ai/sessions/2026/09/22/session-7e28aa8d/servex-port/requirements.md)).
- **There is a rule for downstream code.** "Rename freely inside `framework/`, alias on the way out." The sandboxes' `lib/` folders (`alex/`, `arya/`, `castin/`) are downstream packages that happen to share the repo, and a rename once broke all three ([core/App/doc/aliases.md](/framework/core/App/doc/aliases.md)).
- **The starter already exists in miniature.** [/framework/start/](/framework/start/) teaches "three files, no build step, a working site" (`example/index.html`, `app.js`, `page.js`). Its `app.js` is three lines and assumes the framework sits at `/framework/` on the same site.

---

## 2. How the framework is built and served today

- **It is just files, served from the site root.** `Server/Server.js:43` is `express.static("public")`, so the framework is whatever sits at `/framework/` on the same origin. In production, Cloudflare serves the same `public/` folder as static assets, and lew42.com serves `main` ([doc/git.md](/framework/doc/git.md)).
- **Imports are root-absolute.** Framework files import each other as `/framework/...`; 785 import lines in `core/`, `ext/` and `ui/` do this. 72 library files (not pages) also import `/app.js`, so **a consumer must provide its own `/app.js`** that re-exports the framework. `start/example/app.js` is exactly that file. Stylesheets mostly resolve against `import.meta` (211 calls); only 6 use a root path.
- **What one page pulls in.** `core/App/App.js` loads 65 files (58 from core, plus 1 from `ai/` and 2 from `dev/`). The monorepo's own `/app.js` loads 307 files, 40 of them from `ai/`, because it adds the dev bar, dictation and the lew42 theme. A consumer's `app.js` should be the small one.
- **Size on disk is mostly not code.** `core/` is 88 MB and `ext/` is 97 MB, because docs, task folders and screenshots live next to the code. A fresh clone of the monorepo is about 580 MB ([repo-size.md](/framework/ai/doc/repo-size.md)).
- **The dev server has extras, and the framework survives without them.** `Server/run.js` adds about 25 plugins: live reload (`DevSocket`), `/dev/folder-names` and `/dev/page-index` (`core/Router/listing.js`, `core/Page/Index.js`), and many AI ones. Off the dev server these fall back the same way they do on the static production site.
- **Package files.** The root `package.json` has no name and no version; its dependencies are `express`, `ws` and `chokidar`, all for the dev server. `Servex/package.json` is separate. No package wraps `public/framework/`.
- **Servex hosts any project.** It scans `C:/Code` for folders with a `package.json` and gives each a fixed port and `<name>.localhost`. It starts the project's `server.js` on the first request (`Servex/Project.js`), and `servex.routes` can send one path prefix to a second process ([prefix-routes.md](/Servex/doc/prefix-routes.md)).
- **The design repo today** has no `package.json`. It is served with `npx serve .`, and its three.js viewer is plain HTML.

---

## 3. The options

Each option is graded on four things: **daily work** (editing the framework while working in a consumer repo), **a stranger** installing it, **offline or another machine**, and **effort**.

### A. The consumer's own small server, reading the framework from the checkout beside it ⭐ (recommended now)
The design repo gets a `package.json` and a ~40-line `server.js`. It serves its own `public/`, plus `/framework/*` from `../monorepo/public/framework/` (one setting). It also has its own `index.html` and `app.js`, copied from `start/example/`.
- **Daily work:** best. One copy of the framework, edited in place, seen in both repos immediately. The page code is identical to the monorepo's.
- **Stranger:** no, they need the monorepo cloned beside it. (The setting can fall back to option B or C later.)
- **Offline:** yes. **Another machine:** clone both repos side by side.
- **Effort:** about an hour. To check while building: whether live reload can reuse `Server/plugins/DevSocket` with a second watched folder, or needs a small reload of its own.
- *A cheaper variant:* the monorepo's dev server mounts the design repo at `monorepo.localhost/design/`. It takes one line and works today, dev bar included, but then the design repo cannot run on its own and the dependency points the wrong way. Not recommended.

### B. An npm package (`@lew42/framework`), linked for local work
Publish `core`, `ext`, `ui`, `ux` and `styles` (code only, through a `files` list) as one scoped package. The consumer's server maps `/framework/` to `node_modules/@lew42/framework/`, so there is no `public/node_modules` and no copy step. For live work, `npm link`, or a `"file:../monorepo/public/framework"` dependency (npm makes it a symlink), points at your checkout.
- **Daily work:** good once linked. But the link is setup each machine repeats, and a stale install looks like a bug.
- **Stranger:** best. `npm install`, and versions too.
- **Offline:** yes, once installed.
- **Effort:** high, and it keeps costing. First the framework needs a boundary: a `package.json`, a `files` list that leaves out docs and screenshots, and cutting `App.js`'s imports from `ai/` and `dev/`. Then a version-and-publish habit on every change you want consumers to get, which is the pain you named in 2025.

### C. Serve it from Cloudflare (lew42.com, or a `framework.lew42.com` domain)
It is already deployed: lew42.com serves `main`'s `public/`. A consumer imports `https://lew42.com/framework/core/App/App.js`. Root-absolute imports inside the framework resolve against lew42.com, so they keep working. One import-map line in the consumer's `index.html` (`"/framework/": "https://lew42.com/framework/"`) keeps the page code identical to option A.
- **Daily work:** poor. You see an edit only after it is pushed and deployed. Fine for a repo that only uses the framework.
- **Stranger:** very easy. No install at all, works on StackBlitz and CodePen: your 2025 lean.
- **Offline:** no.
- **Effort:** small. Add a `public/_headers` rule allowing cross-origin module loads (`Access-Control-Allow-Origin` for `/framework/*`), and fix the 6 root-path stylesheets to use `import.meta`. Versioning: a branch preview address (`<branch>-monorepo.lew42.workers.dev`) can serve as a pinned version.

### D. Git submodule or subtree
Put the monorepo, or a split-out framework repo, inside the consumer.
- **Daily work:** a submodule can be edited in place, but every change is two commits in two repos, and a forgotten pull leaves it stale. That is how the old Servex submodule went stale.
- **Stranger:** `git clone --recursive`. Workable, but the monorepo today drags about 580 MB and the whole AI log with it.
- **Offline:** yes.
- **Effort:** low to set up and high to live with. Only reasonable after the framework has its own small repo (the blank-state split from 2026-10-13).

### E. A starter repo (`lew42/starter`, the create-react-app shape)
This one sits on top of A, B or C: `index.html`, `app.js`, `page.js`, `server.js`, `package.json`. Clone it, `npm install`, `npm run dev`. Its `server.js` resolves the framework in order: a local checkout if one is configured, else `node_modules`, else lew42.com.
- **Daily work:** same as whichever source it resolves to.
- **Stranger:** the best first experience.
- **Offline:** depends on the source.
- **Effort:** small once A exists, because the starter is the design repo's skeleton without the design content. `/framework/start/example/` already holds the three page files.

| | Daily work | Stranger | Offline | Effort |
|---|---|---|---|---|
| **A. own server, sibling checkout** | ✅ best | ❌ | ✅ | ✅ ~1 h |
| B. npm + link | 🟡 setup per machine | ✅ best | ✅ | ❌ boundary + publish habit |
| C. Cloudflare CDN | ❌ push to see | ✅ no install | ❌ | ✅ small |
| D. submodule / subtree | 🟡 two commits | 🟡 heavy | ✅ | 🟡 then ❌ |
| E. starter repo | as its source | ✅ | as its source | ✅ after A |

---

## 4. Recommendation and the smallest first step

**Now: A for the design repo.** It matches your rule of sticking to what is simple, keeps one copy of the framework, and needs no publishing. It is also the same shape as the starter (E), so nothing is thrown away. Next comes **C** as the fallback for any machine without the monorepo: one headers file. **B (npm) comes last**, once a real outside user exists and the framework has been separated from the AI log (the open item in repo-size.md). At that point it is one more value for the same setting.

**Smallest first step** (a build task in the design repo; nothing in the monorepo changes):
1. Add `design/package.json` (name `design`, `"type": "module"`).
2. Add `design/server.js`: express (or plain `http`) serving `public/`, plus `/framework/*` from `process.env.FRAMEWORK_DIR ?? "../monorepo/public/framework"`, and an SPA fallback to `public/index.html`.
3. Add `design/public/index.html` and `design/public/app.js`, copied from `/framework/start/example/`, plus one `page.js` that links the existing three.js viewer.
4. Open `http://design.localhost/`. Servex should start it on that first request; check that the page renders and that `/framework/core/App/App.js` returns 200.
5. Then try live reload. If reusing `DevSocket` is awkward, take a plain reload-on-change first.

**Alternatives a reader would ask about:** for this repo, mounting it in the monorepo server (A's cheaper variant) is quicker by an hour but ties design to the monorepo. npm-first would win if strangers were the goal this month; they are not.

---

*Sources and checks:* the owner's words came from the transcripts in `~/.claude/projects/C--Code-lew42-monorepo/` (a script extracted the user lines matching npm, starter or blank-state; 24 hits, most of them agents' summaries). The 2025 stream is in `public/youtube/michaellewis_813/videos/2025-11-19_oUOhqKOn2Jc/timeline.jsonl`. Import counts came from `git grep` over `public/framework/{core,ext,ui}`. The 65 and 307 file graphs came from a static import crawl of `App.js` and `/app.js`.
