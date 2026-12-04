# Brief: one old/new pair, a real side-by-side check

Budget: $3. Load the `minion` skill first. Study only: move, delete and rename nothing outside your own files below.

## Why
The owner doubts the L42 components (`public/framework/lew42/L42*.js`) are better than the old `public/framework/ui/<name>/` ones. A first report judged the pairs from readmes. You do the real check for the pairs named in your message. Direction from the owner: the winner lives in `ui/` with no "L42" or "lew42" in its name; there is no size ladder (`--l42-s` size-0-5..size-4); pad/gap come from container queries; the goal is a minimal toolbox so new UI never needs new CSS.

## For each pair, produce
1. `cases/<pair>.js` in this folder: exports `old()` and `neu()`, each building the SAME content with View factories (same text, same variants, plus edge cases: long text that must wrap, empty, with and without icon, many items, disabled/selected states where the component has them). Copy `cases/badge.js` for the shape. Old markup comes from `ui/<name>/page.js` (the demo's markup functions) and `ui/<name>/<name>.js`; new from `new L42X({...})`.
2. Run `node shoot.mjs <pair>` (needs the dev server up at monorepo.localhost; it writes `shots/<pair>-<500|1920>-<light|dark>-<old|new>.png`). Console errors are printed. Look at the shots yourself (Read the PNGs) and fix the case until both sides render what you meant.
3. `notes/<pair>.md`, under 200 words, conclusion first:
   - `Verdict:` keep old | keep new | merge. If merge: what exactly to carry over from which side (a prop, a state, a style).
   - `Seen:` one line per width/mode combination worth mentioning, naming the shot (what is visibly better/worse/broken).
   - `Features:` options each side has that the other lacks (read both sources fully, not just comments).
   - `Edge cases:` long text, wrapping, empty, icons: who handles each, from the shots.
   - `A11y:` focus ring, accessible name/label, keyboard, semantic element (button vs div, label for input, aria-*): from the code and from tabbing in a Playwright probe if cheap.
   - `Users:` real consumers of each side (old: `C:/Users/mike/AppData/Local/Temp/ch/census2.json` and `cls.json`; new: grep for the class outside `lew42/`, the design repo's page.jsonl at `C:/Code/lew42/design`). One line with the numbers.
   - `Caveat:` anything you could not check.
4. Stay honest: if the new side is worse, say so; the owner will judge from your words and the shots.

## Fences
You write only `cases/<your pairs>.js`, `shots/<your pairs>-*.png`, `notes/<your pairs>.md`. Do not edit `harness.*`, `shoot.mjs`, or anything in `ui/` or `lew42/`. No git commands (the mastermind commits). If a case reveals a bug in the harness, say so in your final message instead of editing it. Never kill or restart the dev server, never drive the owner's tabs.

## Report back
One message, 6 lines max: per pair `pair: verdict (one phrase)`, plus anything that blocked you. Everything else is in the notes.
