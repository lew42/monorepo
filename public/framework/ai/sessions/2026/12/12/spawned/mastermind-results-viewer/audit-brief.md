Budget: $8. Load the `minion` skill first.

# Layout audit of the design site (design.localhost, repo C:/Code/lew42/design)

You are one half of a two-part task; your parent (`mastermind-results-viewer`) is rebuilding the image viewer
(`public/parts/Generation.js`) at the same time. **Never edit `public/parts/Generation.js`** (that file is fenced to the parent).
Everything else in `C:/Code/lew42/design/public/`, `tools/` and `docs/` is yours to read; edit only what the fixes below need.

## The ask (relayed from the owner, verbatim)

> A layout audit across the design site: list the templates and layouts in use (what they're called and which layout
> mechanism each uses: flex, grid, masonry, fixed), padding token usage (wrong or missing tokens, magic numbers,
> --l42-* vs framework tokens; TokenSync is now disabled), and places where the layout choice doesn't fit the content
> (variable-height content in grids, holey layouts, a little overflow scroll). Apply the rules of thumb from
> grid-notes.md (no background means no padding; consistent height means grid, variable height means masonry). Fix the
> clear, low-risk issues. For bigger changes, write a recommendation doc in the design repo's docs and don't apply them.
> Don't make anything worse: take before/after screenshots at 400, 1920 and 3440 and run lint.

## Read first (in this order)

1. `C:/Code/lew42/design/readme.md`, `CLAUDE.md`, `docs/ui-kit/LAYOUT-LAW.md`, `docs/process/pages.md`.
2. The monorepo's layout docs: `C:/Code/lew42/monorepo/public/framework/styles/doc/grid-notes.md`, `layout-system.md`,
   `sizing.md`, and `styles/layouts/masonry/doc/masonry-and-bento.md`. The Masonry class is
   `C:/Code/lew42/monorepo/public/framework/ux/Masonry/` (readme first).
3. Note: another agent (`mastermind-gap-pad-unify`) is unifying --gap/--pad in the monorepo framework right now. Use the
   token names the docs name today; if a doc and the CSS disagree, say so in the recommendation doc, don't guess.

## Deliverables

1. **`docs/ui-kit/layout-audit.md`** (in the design repo) — the audit, a screen or two, tables not prose:
   - Templates/layouts in use: name (class or part, e.g. `Artboard`, `LinkCards`, a recipe id, `.app-mode`), the file,
     the mechanism (flex / grid / masonry / fixed / columns), and which pages use it.
   - Padding/token findings: file:line, what's there (magic number, `--l42-*` where a framework token exists, missing pad
     on a panel with a background, pad on something with no background), the fix, and whether you applied it.
   - Layout-vs-content misfits: page URL, width, what's wrong (holes in a grid of variable-height cards, a few-pixel
     overflow scroll, ...), measured (px numbers from the browser, not eyeballed), and the fix.
   - Recommendations: the bigger changes you did NOT apply (e.g. moving a card wall to ux/Masonry), each with why, the
     cost, and the risk. Rank them; best first. Link this doc from `docs/README.md`.
2. **Low-risk fixes applied**: things like a magic number → an existing token with the same value, a padding removed from
   an element with no background, an overflow of a few px fixed. Each fix must leave lint P0 no worse and the page
   looking the same or better. Never restructure a page's layout mechanism yourself — that's a recommendation.
3. **Proof**: before/after screenshots at 400, 1920 and 3440 of every page you changed (save under
   `C:/Code/lew42/monorepo/public/framework/ai/sessions/2026/12/12/spawned/mastermind-results-viewer/audit-shots/`,
   named `<page>-<width>-before.png` / `-after.png`), and lint before and after:
   `node C:/Code/lew42/monorepo/public/framework/lew42/lint/lint.mjs http://design.localhost/<page>/ --widths 400,1920,3440`.
   P0 must not rise on any page. Open your own after-shots and say in one line each what you saw.

## How

- Use scripts (Playwright, `getComputedStyle`, `scrollHeight - clientHeight`) to measure; a Haiku-style guess is not a
  finding. "Prove it's wrong before you say so."
- Commit in the design repo main tree (`C:/Code/lew42/design`, branch `main`) by exact path, one fix per commit, message
  prefixed `layout audit:`. The parent commits there too: if `index.lock` exists, wait a few seconds and retry. Never
  `git add -A`, never `git stash`, never commit files you did not change (the tree has unrelated untracked assets).
- Never kill or restart the dev server, never drive the owner's browser tabs. Screenshots are headless.
- Log findings as `log` lines in your own task.jsonl, not a findings.md.
- When done, reply to your parent with: the doc path, the list of commits, the P0 before/after per page, and the top
  three recommendations in one line each.
