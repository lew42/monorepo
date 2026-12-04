# Sofia's character page fills 3440

Budget: $6. Load the `minion` skill first. Parent: `mastermind-design`.

## The ask
The owner's standing rule: pages fill 3440, everything above the fold at 1920x880 and 3440x1240, images large.
`http://design.localhost/three/character.html` (file `three/character.html` in C:/Code/lew42/design) at 3440x1240 shows a
narrow control panel (#panel, `clamp(35em, 28vw, 36em)` at line 23; the short-screen rule at line 60-61) on the right
and a lot of empty grey canvas: the figure sits small in the middle. Make 3440 use its width: the figure larger and
framed (camera/fit), the panel wider or in more columns so it needs less height. 1920x880 must not get worse; under 760px
stays as is.

## How
- Read C:/Code/lew42/design/README.md, docs/process/pages.md and docs/ui-kit/LAYOUT-LAW.md first.
- Work in a worktree: `git -C C:/Code/lew42/design worktree add C:/Code/lew42/worktrees-design/character-3440 -b task/character-3440 main`.
  Its pages are served from the main tree only, so test with a static server you start yourself on a free port inside the
  worktree (stop it when done), or Playwright `file:///` if the page loads that way; say which in the log.
- Shots: 1920x880 and 3440x1240 before and after, into this folder. Read each one yourself.
- Lint: `node C:/Code/lew42/monorepo/public/framework/lew42/lint/lint.mjs <url> --widths 1920,3440` (run in the monorepo); P0 must be 0.
- Commit on the branch by exact path; update any doc the change makes stale (the CSS comments in the file count).
- Report to `mastermind-design` in one screen: what changed, the four shot paths, lint numbers. Do not merge.

## Never
git stash; kill or restart the main dev server; drive the owner's tabs; push; edit CLAUDE.md; write the owner's name anywhere.
