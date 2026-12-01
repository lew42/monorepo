# Inventory B: the new lew42 kit and the design repo

Budget: $4. Load the `minion` skill first. READ-ONLY on both repos: change no CSS, no JS. Write only inside this folder.
Card: /framework/ai/2026/12/01/css-and-theme-one-simple-system/ · parent: mastermind-css-theme.

## Why
The owner wants one very simple design system, fewest lines, no duplicated CSS. Since Nov 30 agents built a new kit
(public/framework/lew42/: L42*.js, l42.css, `l42-*` classes) used by the design repo (C:/Code/lew42/design, served at design.localhost).
A twin minion inventories the OLD side (framework.css, styles/layers, the old lew42 theme); you do the NEW side.

## Read (and nothing far beyond)
- public/framework/lew42/readme.md, doc/*, l42.css, L42.js, L42Scope.js, L42View.js, L42Section.js, L42Screen.js, L42Shell.js, L42Card.js, L42Panel*.js (skim the rest for which classes/tokens they emit)
- public/framework/lew42/lint/ (only the rules about colour, surfaces, padding, nesting)
- C:/Code/lew42/design/public/styles.css, public/app.js, readme.md, CLAUDE.md, docs/ui-kit/ (LAYOUT-LAW.md and any token / mode / surface doc)
- one or two pages under design/public/system/ that show modes or surfaces

## Deliverable (two files, here)
1. `tokens.json` made by a node script you write in the session scratchpad (not by hand): every CSS custom property DEFINED in l42.css and design styles.css (and any CSS the L42 classes inject), `[{name, value, file, line, selector}]`, plus `@layer` names per file. Report the count.
2. `inventory.md`, one screen per section, tables not prose:
   - **Sources**: file · bytes · layer(s) · token families by prefix · class families · importers (`git grep -l`, both repos, excluding ai/sessions) · verdict LIVE / DEAD / OVERLAP.
   - **Colour modes**: how the kit does light/dark and any third mode (Figma's Color modes: which ones exist?), class vs attribute vs light-dark(), how a child escapes a parent's mode. Quote file:line.
   - **Scale modes**: the Figma Scale mode equivalent, how it is applied.
   - **Surfaces**: every fill token (section fill #F5F5F5 or similar, card, any darken/overlay), how nesting is handled, what the lint checks about it.
   - **Page root**: what padding and background the design site's root/page/sections get today; where sections set their own padding.
   - **Does the kit depend on framework.css or the old lew42 theme?** Every place it reads an old token or class (file:line), or "none" with the grep that proves it.
Also look for an "Isle of Skye" page or demo (git grep -i "skye" in both repos, Figma notes in design/figma or design/docs) and say where it is, if anywhere.

Log progress as `log` lines in your task.jsonl. Never kill or restart the dev server, never drive the owner's tabs, never stash (diff, don't stash). Stop when the two files exist; reply to your parent in 3 lines naming them.
