# Brief: l42.css against framework.css and Page.css, class by class

Budget: $4. Load the `minion` skill first. **Investigate only. Change no CSS anywhere.**

Why: the owner asks why the kit (`public/framework/lew42/l42.css`, about 545 lines, about 49 `.l42-*` classes) carries hundreds of lines when `public/framework/framework.css` and `public/framework/core/Page/Page.css` may already provide the same thing (`.card .pad .bleed .surface .cols .measure`, the gap and size scale, the utilities). The proposal this feeds is `design.localhost/results/css-theme/`. Its context is in `../review/review.md` and `../inv-*` beside this file. Read those only if you need to.

## Do

1. **Script the split.** Write a node script in the session scratchpad, not the repo. It splits l42.css into rules (selector list, first and last line, declaration count) and lists every class selector in framework.css and Page.css with path:line. Use the script for the raw reading. Read the CSS yourself only to judge a match.
2. **Judge each l42 rule or class group** against the framework. Give each a verdict:
   - `dup`: an existing framework class gives the same result. Name it with path:line.
   - `variant`: the same as an existing class plus one or two declarations. Name the class and say what differs.
   - `new`: nothing like it exists.
   - `token`: a custom-property block, such as `--l42-*` declarations or mode blocks. These are judged in the proposal already; just count them.
   Prove a `new` verdict before you write it: search framework.css, Page.css and `public/framework/styles/` for the property pattern, not just the name.
3. **Count the savings.** For each `dup` or `variant`, give the l42 lines that could go:
   - if l42 elements used the framework class, or
   - if the kit's version moved into framework.css and the old framework rule were deleted. Say which direction is better, per row, in a few words.
4. **@layer census.** framework.css:11 declares `@layer base, theme, site, util;`, and l42.css:1 repeats it. Report:
   - how many CSS files under `public/` use each layer name;
   - how many rules sit outside any layer, in which files;
   - whether any file declares a layer name not in that list;
   - whether `site` is used at all;
   - whether l42.css:1's repeat changes anything (the load order is in `app.js`).
   Use `git grep -c`. Never run an unscoped `find`.

## Deliverable

Write two files in this folder:

- **`xref.json`**: one row per l42 rule or group, with these fields:
  `{lines:"a-b", n_lines, selectors, verdict, framework:"path:line"|null, differs, save_lines, direction}`
- **`report.md`**: one screen.
  - The totals. Lines per verdict must add up to the l42 line count, so state both numbers.
  - The 10 biggest savings.
  - The @layer census.
  - Anything surprising.

Log progress as `log` lines in your own `task.jsonl`, not in a findings file. Never kill or restart the dev server. Never drive the owner's tabs. Never `git stash`. Commit your two files and your task folder by exact path. Then end your turn with one line naming `report.md`.
