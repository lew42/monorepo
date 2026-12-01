# How other projects use the framework (decision doc, 2026-11-30)

**The question:** how does a repo that is not the monorepo use the framework? The first case is `lew42/design`. Two needs pull against each other: live edits on your machine, and pinned versions that work on anyone's machine, because you may share, sell or license it.

**The answer in one line:** make the framework *location-independent*, version it as **one unit**, and let each project choose with **one line**: point at the live checkout, or at a pinned copy.

Earlier research (your notes from 2025 to 2026, how serving works today): [report.md](/framework/ai/sessions/2026/11/30/spawned/mastermind-framework-shape/report.md).

---

## Three facts that decide most of it

1. **The framework is small once docs are left out.** Its code (`core`, `ext`, `ui`, `ux`, `styles`, `util`, without docs, tasks or screenshots) is **about 841 files, 1.2 MB**. The folders look huge (core 88 MB) only because docs and screenshots live beside the code. "One giant install with 1,000 unused extensions" is about 1 MB on disk. And **at runtime nothing unused loads**: the browser fetches only what a page imports. So per-extension packages buy almost nothing and cost a version matrix.
2. **Pinned versions break today's imports.** Framework files import each other as `/framework/...` (785 lines), and 72 library files import `/app.js`. A root path always means the site root, so a copy at `cdn.lew42.com/framework/1.2.0/core/App/App.js` would load its neighbours from `cdn.lew42.com/framework/core/...`, the unpinned folder. The same goes for `node_modules/@lew42/framework/`, jsDelivr (`/gh/lew42/monorepo@tag/public/framework/...`) and any version folder. **Every pinned option except a vendored copy at the site's own `/framework/` needs the framework's internal imports to be relative** (`../View/View.js`): one scripted change, one merge. A vendored copy (option 2) works today, because it sits at the root path the imports expect.
3. **Live and pinned can coexist, per project, never within one page.** Once the imports are relative, a project's page code always says `import { Page } from "/framework/core/App/App.js"`. One import-map line in its `index.html` (or one server setting) says where `/framework/` comes from:
   ```html
   <!-- project A: live, your checkout -->
   <script type="importmap">{"imports": {"/framework/": "/framework/"}}</script>
   <!-- project B: pinned -->
   <script type="importmap">{"imports": {"/framework/": "https://cdn.lew42.com/framework/1.2.0/"}}</script>
   ```
   Two versions inside one page is the thing to avoid: two `View` classes, `instanceof` fails, and nothing throws (the trap already named in [the framework readme](../readme.md)).

---

## The options

| Option | Live edits | Pinned | Offline | Complexity | Works for others | Granularity |
|---|---|---|---|---|---|---|
| **1. Consumer serves `/framework/` from the sibling checkout** (a tiny server in the consumer, or a junction) | ✅ instant | ❌ | ✅ | low; your dev server unchanged | ❌ needs the monorepo beside it | whole framework |
| **2. Vendored copy** (a script copies a version's code into the consumer's `public/framework/`, committed) | ❌ (swap to 1 to go live) | ✅ in git | ✅ | low; pure static | ✅ clone and serve | whole framework |
| **3. Own CDN** (`cdn.lew42.com/framework/<version>/`, a static Worker, immutable) | ❌ | ✅ | ❌ | low once release is scripted | ✅ zero install | whole framework |
| **4. GitHub CDN** (jsDelivr `gh/lew42/<repo>@<tag>`) | ❌ | ✅ | ❌ | lowest, no hosting | ✅ | whole repo: needs a small framework-only repo, not the 580 MB monorepo |
| **5. npm, one package** (`@lew42/framework`; or `npm install github:lew42/framework#v1.2` to skip publishing) | 🟡 via `npm link` / a `file:` dependency | ✅ | ✅ | medium: release habit | ✅ the standard way | whole framework |
| **6. npm, core plus separate extension packages** | 🟡 | ✅ per package | ✅ | **high**: version matrix, peer dependencies | ✅ | per extension, which is exactly where cross-imports break |
| **7. npm workspaces** (several packages in one repo, all linked) | ✅ | ❌ inside the workspace | ✅ | medium | ❌ local only | per package; your May 2026 note: A changes the library, B breaks |
| **8. Versioned classes side by side** (`View.js`, `View2.js`) | ✅ | 🟡 by name | ✅ | grows forever | ✅ | per class; `instanceof` between versions fails silently |
| `npm install --prefix public` + import map (your Notion note) | as 5 | ✅ | ✅ | medium | ✅ | as 5; `public/node_modules` deploys with the site and counts against the Workers file cap |

**Leave out:** 6 (it creates the breakage you are worried about), 7 (live sharing with no pins is how B broke), 8 as a strategy (fine for one deliberate API change, as `View2 extends View`), and `public/node_modules` (2 gives the same result without npm in the browser path).

---

## Recommended

### Short term: get the design repo working this week
- **Option 1, as a tiny server in the design repo:** `package.json` plus a ~40-line `server.js` that serves its own `public/`, and `/framework/*` from `../monorepo/public/framework/`. Servex starts it at `design.localhost`. The monorepo's dev server is not touched.
- **Its own `public/app.js`** (three lines, copied from [/framework/start/example/](/framework/start/)) and its own `index.html`.
- **Zero-code variant:** a directory junction `design/public/framework` pointing at the monorepo's folder, served by any static server. Not recommended for agents: a careless recursive delete could follow the junction into the monorepo.
- The framework's own imports are already relative (long-term step 1, done 2026-11-30), so the design repo needs nothing changed inside the framework; its pages keep importing `/framework/...` and `/app.js`.

### Long term: works on anyone's machine, and can be sold or licensed
1. **Make the framework location-independent: done 2026-11-30** by [tools/relative-imports.mjs](../../../tools/relative-imports.mjs) (one commit, revert it with one `git revert`; manifest `Server/moves/2026-12-01-relative-imports.json`). 680 import lines in 314 files: 505 `/framework/...` paths made relative, 169 `/app.js` imports pointed at the real module (split per name), 6 root-path stylesheets moved to `stylesheet(import.meta, "<relative>")`. `page.js` files, `*.fixture.js` files and `.mjs` scripts keep `/framework/...` and `/app.js` (pages are consumers; a `.mjs` test's `import()` runs inside a browser page). Two `/app.js` cases are left for hand-fixing (listed in [tools/readme.md](../../../tools/readme.md)); two dynamic imports built at runtime (`ext/Panel/templates.js`, `library/Library.js`) were made relative by hand. **Data fetches are relative too (2026-11-30):** about 45 loader sites that read `/framework/…` JSON or JSONL from the site root (11 files with a literal `fetch`, plus constants like `GROUPS_URL`, `ASKS_URL`, `AgentUrl.URL`) now use `new URL("<relative>", import.meta.url)`. **Pinning is proven:** a copy of the framework served at `/framework-pin-test/` loaded 21 data-fetching modules and made 332 requests, none of them to `/framework/` (the two not under the copy were a stubbed `/layouts/browse/verdicts.js` and the favicon); the copy is deleted. To re-run it: copy `public/framework` (minus `ai/sessions/20*`) to `public/framework-pin-test/`, copy [pin-proof.html](/framework/ai/sessions/2026/11/30/spawned/mastermind-root-fetch-relative/pin-proof.html) into that folder as `proof.html` (it `import()`s the modules with `./` paths), then run `PREFIX=/framework-pin-test/ node <task folder>/pin-proof.mjs http://monorepo.localhost` ([pin-proof.mjs](/framework/ai/sessions/2026/11/30/spawned/mastermind-root-fetch-relative/pin-proof.mjs), Playwright; it prints any request that starts with `/framework/`). Three things still reach out and need the next pass ([todo](../ai/todo.md)): `ext/Ask/verdict.js` imports the site module `/layouts/browse/verdicts.js` (a framework file depending on a site page); a few dynamic-import tables spell `/framework/…`; and some `href` and link constants are root paths (links, not loaders).
2. **One version number for the whole browser framework**, cut from a git tag by a release script that copies **code only** (about 1.2 MB). There are no per-extension versions.
3. **One release, three outlets:** `cdn.lew42.com/framework/<version>/` (static, immutable), the npm package `@lew42/framework@<version>`, and `node fw.mjs pull <version>` for a vendored copy (2). Each project picks live, CDN or copy with one import-map line.
4. **The node side ships separately, because its dependencies are heavy:** `@lew42/server` (the dev server) and `@lew42/servex`, plus plugins with native installs (Whisper) as their own packages, each checked at install time. A browser widget (the dictation and chat widget) is framework code; without its server plugin it shows "dictation needs @lew42/whisper" instead of failing silently.
5. **A starter repo** (`lew42/starter`): `index.html`, `app.js`, `page.js`, `package.json`, pinned to a CDN version by default, with `npm run live` switching to a local checkout. Clone, `npm install`, `npm run dev`.

---

## Open questions for you

1. **Is one version for the whole browser framework OK?** It is about 1.2 MB, nothing unused loads, and it avoids the cross-import breakage. The alternative is per-extension packages (6).
2. **For pinned projects, CDN or vendored copy by default?** The CDN keeps repos small and needs internet; a copy is fully self-hosted and offline, and adds ~1 MB to the repo per update.
3. **Should the framework get its own repo** (code only, small history)? GitHub CDN (4) and `npm install github:...` need it, and it is the "blank-state" split from 2026-10-13. The alternative is to keep the monorepo as the source and publish only from the release script.
4. **License and sale:** public npm and CDN mean anyone can read the code. Selling it needs a license file at minimum, or private packages (a paid npm org, or a token-gated CDN).
5. ~~When should step 1 (relative imports) happen?~~ Answered: done 2026-11-30, before more repos started using the framework.
