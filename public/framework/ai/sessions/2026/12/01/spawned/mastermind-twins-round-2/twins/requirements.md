# Twins round 2: bring the web twins on /system/twins/ closer to their Figma sections

Budget: $30. Load the `minion` skill first, then `css` and `layout`. Your parent is `mastermind-twins-round-2`; its log is `../session.jsonl`. Log progress as `log` lines in your own task's `session.jsonl` every ~10 minutes. The card: `public/framework/ai/sessions/2026/12/01/cards/figma-twins-round-2/`.

**The owner's words (Dec 1):** "Once I see a page in Figma and then in the browser and they're identical, it's like, oh okay, this works." Full authority overnight, non-destructive.

## Where things are

Same setup as the last round: read "Where things are" in `public/framework/ai/sessions/2026/11/30/spawned/mastermind-system-polish/web/requirements.md`; it all still holds. In short:

- Components and tokens: monorepo `public/framework/lew42/` (`L42*.js`, `l42.css`, [readme](/framework/lew42/readme.md)). **Edit them in the monorepo MAIN tree** (`C:/Code/lew42/monorepo`, branch `compliance/dev`): `design.localhost` serves that tree's `/framework/` through a junction. Commit by exact path after each working step. **Never push the monorepo, never rewrite history.** The landing gate (`Server/LintGate.mjs`) refuses a landing that adds a P0.
- Pages, tools, data: design repo `C:/Code/lew42/design` (branch `main`): `tools/index1-page.mjs`, `index2-page.mjs`, `index3-page.mjs` build the pages; `tools/twin-check.mjs [page] [section]` shoots and scores; `tools/twins-page.mjs` builds [/system/twins/](http://design.localhost/system/twins/) from `twins.json` + `notes.json`; `tools/system-lint.mjs after` + `tools/lint-page.mjs` lint all nine /system/ pages; `tools/system-shots.mjs` shoots. Commit by exact path and **push** the design repo when a step works (never force).
- Figma shots are cached in `public/system/figma/<node>.png` (+ `.tree.txt`, the node tree with sizes). **Spend no Figma calls** unless a cache is missing; at most 10 in total, each logged.
- The law: design repo `docs/ui-kit/LAYOUT-LAW.md`.
- A sibling agent (`../p1/`) works on `public/framework/lew42/lint/` at the same time. **Do not edit anything under `lew42/lint/`.** It will not touch `l42.css` or `L42*.js`.

## The job, in order

Scores now (`score` = % of pixels differing; close < 5, off > 15):

- **Off:** Index 3 `lists` 38.7 (keep, see below) · Index 3 `app` 33.6 · Index 3 `hero` 30.4 · Index 2 `layout` 27.5 · Index 2 `media` 20.0 · Index 1 `1920-preview` 18.1 · Index 1 `500-preview` 17.6 · Index 3 `meet-sofia` 16.0.
- **In between:** Index 2 `1920-layouts` 13.3 · Index 3 `cards` 13.2 · Index 2 `color` 12.7 · Index 1 `1000-preview` 11.8 · Index 2 `double-wide` 10.8 · Index 3 `recent-trips` 9.5 · Index 2 `text` 6.2 · Index 2 `lists` 5.9.

1. First copy `public/system/twins/twins.json` to `public/system/twins/before-round-2.json` (the before numbers; commit it).
2. Off ones first, then in-between. For each: open the Figma, web and diff pngs and look; read the row's `differences`; decide what differs and which side is wrong. Separate "different photo / different words" (log it, not worth chasing) from layout differences (sizes, pads, gaps, type, colour, alignment): those are the job.
   - **Web wrong:** fix at the cause, in an L42 component, `l42.css`, or the page data (the `tools/index*-page.mjs` builders). **Never page-only CSS.** New behaviour is an opt-in prop or option, off by default.
   - **Figma wrong** (breaks the Layout Law): don't copy it and don't edit Figma. Add a row to `notes.json` `figma_look` (section, node, what is wrong, which law).
   - **Different on purpose:** one line in `notes.json` `explained`.
3. Known leftovers:
   - Index 2 `layout` is ~6% short: Figma has 80px darken gaps between its bands. Add a **gap-only section option** (space between bands with no fill and no pad, so law 2 is not broken; e.g. a `gap` value on L42Section or a spacer part; your call, log why) and use it in `index2-page.mjs`.
   - Index 2 `double-wide`: the hero's two buttons wrap (404px in a 396px column). Figma gives each a fixed 190. Find a fix that keeps law 11 (buttons hug their words) as the default: e.g. an opt-in equal-width / fill option on `L42Buttons`, or a tighter button pad if Figma's pad really is smaller (measure it in the `.tree.txt`).
   - Index 3 `lists` is +39%: **keep Index 3's approved look.** `notes.json` explains it; check that explanation against the shots and fix only what is plainly not part of the look.
   - Index 3 (`/system/`) as a whole is approved: a change that visibly alters it must move it closer to Figma, checked on the Index 3 shot at 1920.
4. After each fix: `node tools/twin-check.mjs <page> <section>` and log `section before → after`. A fix that raises another section's score is undone or fixed.

## Done means

- `node tools/twin-check.mjs` (all), then `node tools/twins-page.mjs`. Log every section before → after, and the close / in-between / off counts before and after.
- `node tools/system-lint.mjs after` + `node tools/lint-page.mjs`: **P0 stays 0** on all nine pages, raw-color stays 0.
- `node public/framework/lew42/L42.test.mjs` green (29 now) plus one test per new option (off by default, on when set).
- Screenshot every page you changed at 500, 1000, 1920 and 3440, light and dark, **open the images and look**. A score going down while the page looks worse is a failure.
- Update `public/framework/lew42/readme.md` (new options) in the same commit as the code.
- Close with an outcome in your task log: per-section before → after, counts, every commit hash (monorepo local, design pushed), what is left and why. Then stop.

Never kill or restart the dev server or Servex. Never drive the owner's browser tabs. Never stash (diff, don't stash). Don't write the owner's name anywhere (say "the owner").
