# Brief: the padding page in dark mode, and its type table

Budget: $4. Load the `minion` skill first, then `css`. UI work: look at your own shots.

The page `http://design.localhost/layout/padding/` is live (design repo `C:/Code/lew42/design`, branch `main`, file `public/layout/padding/padding.js`). It shows the framework's one padding token. Three defects, all on that page.

1. **Dark mode is unreadable.** Run `node C:/Code/lew42/monorepo/public/framework/lew42/lint/lint.mjs http://design.localhost/layout/padding/ --widths 1920 --modes dark`: 68 contrast P0s. In the dark shot, the page's own text (the answer sentence, the h3 headings, the notes, the type table) stays dark on the dark page, while the demo cards and the nested section stay light. The kit's colour tokens only exist inside a `.l42` scope (`l42.css`: `:where(.l42, .l42 [data-mode])`), and the design app's root is `div.app.theme-lew42`, not `.l42`. Look at how a working page gets its scope (e.g. `public/system/tokens/Tokens.js`, or `L42Part.js`/`L42Scope.js` in `C:/Code/lew42/monorepo/public/framework/lew42/`) and how lint sets dark mode (`lint/L42Lint.mjs`). Then give the page's root a scope the same way, so its text and its cards follow the mode. Fix it in padding.js; don't touch l42.css.
2. **The type-ramp table reads 16.00px at every width.** It should read about 14 / 14 / 14.6 / 16 / 18 / 18 at 320 / 500 / 1000 / 1920 / 2490 / 3440 (body font-size: `clamp(0.875rem, max(0.82rem + 0.15vw, 0.58rem + 0.35vw), 1.125rem)`, `framework.css:411`). Find why the measurement doesn't follow the width (an iframe that isn't really that wide, or a measure of the wrong element) and fix it. If a live measurement can't work, compute each row from the formula and say so on the page.
3. **Stale text.** The pitfalls list still says the type ramp is "Open (decision 6)", and the formula snippet says "phase 1b". Both are decided now: kit text (`--l42-s`) follows the screen ramp, only pad and gap follow `cqi`, and h1/h2 shrink in a narrow container. Copy the wording from `C:/Code/lew42/monorepo/public/framework/styles/doc/sizing.md` ("Decided (phase 1)").

## Check

- Lint `/layout/padding/` at 500,1000,1920,3440, light and dark: P0 must be 0.
- Shots at 1920×880 and 3440×1240 in dark and light (the lint run writes them to `C:/Code/lew42/monorepo/public/framework/ai/local/lint-out/`). Open them yourself, and write one line per shot in your task log on what you saw.

## Work and commit

Work directly in `C:/Code/lew42/design` on `main` (a page-only fix). Other helpers work in that tree: run `git status` first, and commit only `public/layout/padding/padding.js`, by exact path (`git commit -- public/layout/padding/padding.js`). Log the cause and the fix in this folder's task log and end with one line.

## Never

Never kill or restart the dev server. Never drive the owner's tabs. Never `git stash`. Never push. Don't edit l42.css, L42*.js, lint, or any file but padding.js.
