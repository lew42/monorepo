# Inventory A: the monorepo framework CSS and the old lew42 theme

Budget: $4. Load the `minion` skill first. READ-ONLY on the repo: change no CSS, no JS. Write only inside this folder.
Card: /framework/ai/2026/12/01/css-and-theme-one-simple-system/ · parent: mastermind-css-theme.

## Why
The owner wants one very simple design system, fewest lines, no duplicated CSS. We are growing parallel systems.
This is the inventory half for the OLD side; a twin minion does the new kit (public/framework/lew42/) and the design repo.

## Read (and nothing far beyond)
- public/framework/framework.css (the utility vocabulary, layer order)
- public/framework/styles/readme.md, styles/layers/readme.md, every file in styles/layers/ (base, site, util, theme, theme/lew42/*, theme/guide)
- public/framework/styles/system/ (themes.css studies), public/framework/ext/Figma/tokens/tokens.css
- public/framework/core/App/mode.js (+ any CSS it relies on), core/App/App.js only for `font()`/theme hooks
- public/framework/doc/theme-behaviour.md, styles/doc/*.md (skim)

## Deliverable (two files, here)
1. `tokens.json` made by a node script you write in the session scratchpad (not by hand): every CSS custom property DEFINED in the files above, `[{name, value, file, line, selector}]`, plus `@layer` names per file. Report the count.
2. `inventory.md`, one screen per section, tables not prose:
   - **Sources**: file · bytes · layer(s) · what it defines (token families by prefix, class families) · importers (count of files that import/link it, from `git grep -l`, excluding ai/sessions) · verdict LIVE / DEAD (0 importers, prove it) / OVERLAP (name the twin).
   - **Colour modes today**: how light/dark (or any mode) is switched (class? attribute? prefers-color-scheme? light-dark()?), on which element, and whether a child can re-set it. Quote file:line.
   - **Surfaces today**: every background/fill token (e.g. a section fill like #F5F5F5, card white, any darken/overlay token), file:line, and where it is used.
   - **How the lew42 theme is applied**: lew42.js, `.theme-lew42`, `app.font()`; every app that calls `lew42(`; what breaks if the theme is removed.
   - **Dead or duplicate**: a list, each with its proof (the grep that returned 0, or the two file:line that define the same thing).
Two numbers that must agree: token count in tokens.json, and a separate grep count of `--name:` definitions in the same files (explain any gap).

Log progress as `log` lines in your task.jsonl. Never kill or restart the dev server, never drive the owner's tabs, never stash (diff, don't stash). Stop when the two files exist; reply to your parent in 3 lines naming them.
