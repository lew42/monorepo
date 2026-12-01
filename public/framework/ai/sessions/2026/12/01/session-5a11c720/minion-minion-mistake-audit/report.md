# Mistake audit: "fixed" on design.localhost when it wasn't (2026-12-01)

## 1. What happened

- 16:08 the mastermind spawned five UI helpers as `claude-sonnet-5` at **effort low** (its own log; it passed a model but no effort, so `Servex/agents/roles.js:42`, `minion … effort: "low"`, applied). They ran in the design repo's main tree, which the owner's browser live-reloads, with no worktree, no hold and no hooks: the design repo has no `.claude/settings.json`, so none of the monorepo's guards fire there.
- Each helper reported "lint P0=0" plus full-page PNGs. `tools/shot-tmp.mjs:12` shoots with `fullPage: true` at a 1200 px viewport. The models page's whole figure fits in the full-page shot, but `models/fold-brazil-ana-1920x880.png` shows the knees cut off and the right 60% empty.
- masonry-components wrote "landed … no voids" at 16:21 while the live page still drew the old grid (a nested item `set`). It fixed that at 16:25, and the mastermind still sent it back at 16:26 because column 3 was short.
- home-page (`0048e42`, `55b9971`) and models-parity (its uncommitted edits, in the git status at audit time) both edited `public/app.js`, `public/styles.css` and `public/page.jsonl`. `mastermind.md:126`, "no two agents in one file", was not enforced.
- The new close gate (shot-law, `7342773e14`) was not live during this wave: the mastermind deferred the Servex restart at 16:17. The mastermind passed "fixed" on without opening viewport or scrolled shots itself (its 16:33 log).

## 2. What each agent had, and why it wasn't enough

- **Helpers:** lint, plus their own full-page shots. Lint has no check for voids, the fold or a pinned header (`LintChecks.js:27-40` lists every check), so "P0=0" says nothing about the four visible bugs. A full-page shot cannot show the fold, and a single shot cannot show scrolling. Effort low meant they took the first green signal as proof.
- **Close gate** (`TaskLoop.js:553-559`): it only checks that some `.png` path containing "1920" and "3440" exists. A before shot or a full-page shot passes. It resolves paths against the monorepo root, so a design-repo-relative path fails. And it wasn't running.
- **Reviewer:** "REQUIRED for a page or layout change" (`mastermind.md:103`) is a sentence. `merge.mjs` enforces a review only for worktree merges, and design work never goes through `merge.mjs`, so no reviewer ran.
- **Mastermind:** it relayed the helpers' outcomes. Nothing in its path asks "which shot did you open?". A PNG existing is not someone having looked at it.
- **Shared files:** the hold and the auto-hold only exist in the monorepo, and no tool records which agent is editing which file.

## 3. Five changes, ranked by mistakes prevented per line

1. **Three lint checks at viewport size (would have caught the header, the home and Cards voids, and the knees: 4 of 5).** In `public/framework/lew42/lint/LintChecks.js:27-40`, add `this.fold(); this.pinned(); this.voids();`:
   - `fold`: at 1920×880 and 3440×1240, the largest image or the first heading block must end inside the viewport, and the first screen must be at least 50% painted.
   - `pinned`: scroll the page's real scroller (for this page that is `.pages`, not `window`) by 600 px. Any element taller than 40 px that stays put is P0 unless it is marked `data-pinned`.
   - `voids`: in any grid, flex-wrap or columns container, sibling column bottoms differing by more than 25% of the tallest column, or an empty grid cell, is P0.

   `lint.mjs` already shoots at each width. Add `-top`/`-scrolled` viewport shots beside the existing ones. That retires `shot-tmp.mjs` and pages.md's manual-shot sentence.
2. **Effort floor for UI spawns, so "Sonnet low" can't happen silently (all 5).** Where defaults are filled (`Servex/agents/Agents.js:242`, `spec.effort ?? role_defaults(...)`), add: when the role is `minion` and (`skills` includes `page`, or the prompt matches `/design\.localhost|LAYOUT-LAW|page skill|\.css\b|page\.jsonl/i`), use `effort = max(spec.effort ?? "low", "high")`. Log one `decision` line when the floor raises it.
3. **Close gate: shots from lint plus a fresh reviewer's `seen:` lines, and the gate loads without a restart (header, knees, the mastermind's relay).** In `TaskLoop.js:537-542`, replace `shots_evidence` with: the task dir holds a `review.md` from `Server/review.mjs` that is newer than the last commit touching the page, with one `seen: <png> — <what it shows>` line for each `-top`/`-scrolled` viewport shot that lint wrote at 1920 and 3440. Resolve paths against the page's own repo. Import the gate with `import(url + "?t=" + mtime)` so a gate edit applies at the next close, not the next restart. This merges three candidates (viewport shots in the gate, the reviewer as a gate step, the `seen:` line) into one check, so `mastermind.md:103/115/259` can shrink to one line pointing at it.
4. **File claims for shared live files (the concurrent edits).** Add `files: [...]` to `spawn_agent`. Servex refuses a spawn whose files overlap a live agent's, and a design-repo `.claude/settings.json` wires a `claim-guard` PreToolUse hook on `Write|Edit` that refuses a write to a file another live agent has claimed. Copy the shape from `hold.mjs`'s `paths` holders. Default claim set: `public/app.js`, `public/styles.css`, `public/page.jsonl`. With this in place, `mastermind.md:126`'s "no two agents in one file" becomes the hook's error text.
5. **The mastermind's owner-facing "fixed" line carries a `seen:`.** In `mastermind.md:182`, the "a claim without a clickable link, screenshot or measurement is not a result" sentence becomes: "A page reported fixed names the viewport shot you opened: `seen: <png at 1920x880 or 3440x1240>`." It is a sentence, so it ranks last. Item 3 makes it nearly free, because the reviewer's `seen:` lines are already in the task dir.

No fail-safe edits applied: the only bad path found (`shots_evidence` resolving design paths against the monorepo root) is code, folded into item 3.
